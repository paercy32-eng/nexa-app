export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { convertFromUGX } from '@/lib/currency';

const BASE_MIN_WITHDRAW_UGX = 5000;
const WITHDRAW_FEE_RATE = 0.20; // 20% fee

export async function POST(req: NextRequest) {
  try {
    // 1. CHECK WITHDRAWAL HOURS (9 AM to 5 PM EAT)
    const now = new Date();
    const eatTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const eatHour = eatTime.getUTCHours();

    if (eatHour < 9 || eatHour >= 17) {
      return NextResponse.json({
        error: 'Withdrawals are only processed between 9:00 AM and 5:00 PM EAT.',
      }, { status: 400 });
    }

    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { amount } = await req.json();
    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    // 2. Get User Details
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('id, balance, currency, bound_phone, bound_name')
      .eq('id', session.userId)
      .maybeSingle();

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 3. Check if user has an active investment
    const { count: activeInvestments } = await supabaseAdmin
      .from('user_modules')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', session.userId)
      .eq('status', 'active');

    if (!activeInvestments || activeInvestments === 0) {
      return NextResponse.json({
        error: 'You must have at least one active routine (investment) to make a withdrawal.',
      }, { status: 400 });
    }

    // 4. Check if they have a bound account
    if (!user.bound_phone || !user.bound_name) {
      return NextResponse.json({ error: 'Please bind your mobile money account before withdrawing.' }, { status: 400 });
    }

    // 5. Check minimum withdrawal limits
    const userCurrency = user.currency || 'UGX';
    const minWithdraw = convertFromUGX(BASE_MIN_WITHDRAW_UGX, userCurrency);

    if (numAmount < minWithdraw) {
      return NextResponse.json({ error: `Minimum withdrawal is ${userCurrency} ${minWithdraw.toLocaleString()}` }, { status: 400 });
    }

    // 6. Check if they have enough balance
    if (Number(user.balance) < numAmount) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    // Calculate 20% fee — full amount debited, net 80% is paid out
    const feeAmount = Math.round(numAmount * WITHDRAW_FEE_RATE);
    const netAmount = numAmount - feeAmount;

    const reference = 'WD' + Date.now().toString().slice(-8);

    // 7. CREATE WITHDRAWAL RECORD FIRST
    const { data: withdrawal, error: wdError } = await supabaseAdmin
      .from('withdrawals')
      .insert({
        user_id: user.id,
        amount: netAmount,               // net payout (80%) for admin to send
        currency: userCurrency,
        status: 'pending',
        gateway: 'pesajet',
        recipient_phone: user.bound_phone,
        recipient_name: user.bound_name,
        meta: {
          reference,
          requested_amount: numAmount,   // full amount user requested
          fee_amount: feeAmount,         // 20% fee
          fee_percent: 20,
          net_amount: netAmount,         // amount to actually pay out
        },
      })
      .select('id')
      .single();

    if (wdError) throw wdError;

    // 8. Deduct the full requested amount from balance
    const newBalance = Number(user.balance) - numAmount;
    const { error: deductError } = await supabaseAdmin
      .from('users')
      .update({ balance: newBalance })
      .eq('id', session.userId);

    if (deductError) {
      await supabaseAdmin.from('withdrawals').delete().eq('id', withdrawal.id);
      throw deductError;
    }

    // 9. Log the transaction
    const { error: txError } = await supabaseAdmin.from('transactions').insert({
      user_id: user.id,
      amount: numAmount,
      type: 'withdrawal',
      status: 'pending',
      meta: {
        withdrawal_id: withdrawal.id,
        reference,
        fee_amount: feeAmount,
        fee_percent: 20,
        net_amount: netAmount,
      },
    });

    if (txError) {
      await supabaseAdmin.from('users').update({ balance: user.balance }).eq('id', session.userId);
      await supabaseAdmin.from('withdrawals').delete().eq('id', withdrawal.id);
      throw txError;
    }

    return NextResponse.json({
      success: true,
      message: 'Withdrawal submitted successfully. Admin will process it shortly.',
      requested_amount: numAmount,
      fee_amount: feeAmount,
      net_amount: netAmount,
    });

  } catch (err: any) {
    console.error('Withdrawal error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}