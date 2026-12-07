export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { convertFromUGX } from '@/lib/currency';

const BASE_MIN_WITHDRAW_UGX = 3000; 

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { amount } = await req.json();
    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount)) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    // 1. Get User Details
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('id, balance, currency, bound_phone, bound_name')
      .eq('id', session.userId)
      .maybeSingle();

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 👈 NEW RULE: Check if user has an active investment
    const { count: activeInvestments } = await supabaseAdmin
      .from('user_modules')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', session.userId)
      .eq('status', 'active');

    if (!activeInvestments || activeInvestments === 0) {
      return NextResponse.json({ 
        error: 'You must have at least one active routine (investment) to make a withdrawal.' 
      }, { status: 400 });
    }

    // 2. Check if they have a bound account
    if (!user.bound_phone || !user.bound_name) {
      return NextResponse.json({ error: 'Please bind your mobile money account before withdrawing.' }, { status: 400 });
    }

    // 3. Check minimum withdrawal limits
    const userCurrency = user.currency || 'UGX';
    const minWithdraw = convertFromUGX(BASE_MIN_WITHDRAW_UGX, userCurrency);

    if (numAmount < minWithdraw) {
      return NextResponse.json({ error: `Minimum withdrawal is ${userCurrency} ${minWithdraw.toLocaleString()}` }, { status: 400 });
    }

    // 4. Check if they have enough balance
    if (Number(user.balance) < numAmount) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    // 5. Deduct the balance immediately to prevent double-spending
    const newBalance = Number(user.balance) - numAmount;
    await supabaseAdmin
      .from('users')
      .update({ balance: newBalance })
      .eq('id', session.userId);

    // 6. Create the withdrawal record
    const reference = 'WD' + Date.now().toString().slice(-8);
    
    const { data: withdrawal, error: wdError } = await supabaseAdmin
      .from('withdrawals')
      .insert({
        user_id: user.id,
        amount: numAmount,
        currency: userCurrency,
        status: 'pending',
        gateway: 'pesajet', // Default to PesaJet
        recipient_phone: user.bound_phone,
        recipient_name: user.bound_name,
        meta: { reference },
      })
      .select('id')
      .single();

    if (wdError) throw wdError;

    // 7. Log the transaction
    await supabaseAdmin.from('transactions').insert({
      user_id: user.id,
      amount: numAmount,
      type: 'withdrawal',
      status: 'pending',
      meta: { withdrawal_id: withdrawal.id, reference: reference },
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Withdrawal submitted successfully. Admin will process it shortly.' 
    });

  } catch (err: any) {
    console.error('Withdrawal error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}