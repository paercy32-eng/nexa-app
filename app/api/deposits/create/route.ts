export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { convertFromUGX } from '@/lib/currency';
import { pesajet } from '@/lib/pesajet';

const BASE_MIN_DEPOSIT_UGX = 15000;

function formatUgandaPhone(input: string): string | null {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('256')) digits = digits.slice(3);
  digits = digits.replace(/^0+/, '');
  if (digits.length !== 9) return null;
  return `+256${digits}`;
}

function cleanPhoneForPesa(phone: string): string {
  try {
    const f = pesajet.utils.formatPhoneNumber(phone);
    if (f) return f;
  } catch {}
  const fallback = formatUgandaPhone(phone);
  return fallback || phone;
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { amount, phone, transactionId, method } = await req.json();
    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount)) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    const { data: user } = await supabaseAdmin
      .from('users')
      .select('id, name, phone, country, currency')
      .eq('id', session.userId)
      .maybeSingle();

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const userCurrency = user.currency || 'UGX';
    const minDeposit = convertFromUGX(BASE_MIN_DEPOSIT_UGX, userCurrency);

    if (numAmount < minDeposit) {
      return NextResponse.json(
        { error: `Minimum deposit is ${userCurrency} ${minDeposit.toLocaleString()}` },
        { status: 400 }
      );
    }

    const formattedPhone = cleanPhoneForPesa(phone);

    // ==========================================
    // MTN MANUAL DEPOSIT (*165*3# merchant 44867602)
    // ==========================================
    if (method === 'mtn') {
      const txId = String(transactionId || '').trim();
      if (!txId) {
        return NextResponse.json(
          { error: 'Transaction ID is required for MTN deposits.' },
          { status: 400 }
        );
      }

      // Transaction ID can only be submitted once
      const { data: existingDep } = await supabaseAdmin
        .from('deposits')
        .select('id')
        .eq('reference', txId)
        .maybeSingle();

      if (existingDep) {
        return NextResponse.json(
          { error: 'This Transaction ID has already been submitted.' },
          { status: 409 }
        );
      }

      const { data: deposit, error: insErr } = await supabaseAdmin
        .from('deposits')
        .insert({
          user_id: user.id,
          amount: numAmount,
          currency: 'UGX',
          gateway: 'mtn_manual',
          status: 'pending',
          reference: txId,
        })
        .select('id, reference')
        .single();

      if (insErr) throw insErr;

      await supabaseAdmin.from('transactions').insert({
        user_id: user.id,
        amount: numAmount,
        type: 'deposit',
        status: 'pending',
        meta: {
          reference: txId,
          deposit_id: deposit.id,
          phone_used: formattedPhone,
          gateway: 'mtn_manual',
          merchant: '44867602',
          merchant_name: 'Nabirye Flavia',
        },
      });

      return NextResponse.json({
        success: true,
        depositId: deposit.id,
        reference: txId,
        amount: numAmount,
        message: 'Deposit submitted! Admin will approve within 5–10 minutes.',
      });
    }

    // ==========================================
    // AIRTEL AUTOMATIC DEPOSIT (PesaJet COLLECTION)
    // ==========================================
    const reference = 'TX' + Date.now().toString().slice(-8);

    const { data: deposit, error: insErr } = await supabaseAdmin
      .from('deposits')
      .insert({
        user_id: user.id,
        amount: numAmount,
        currency: 'UGX',
        gateway: 'airtel',
        status: 'pending',
        reference,
      })
      .select('id, reference')
      .single();

    if (insErr) throw insErr;

    await supabaseAdmin.from('transactions').insert({
      user_id: user.id,
      amount: numAmount,
      type: 'deposit',
      status: 'pending',
      meta: { reference, deposit_id: deposit.id, gateway: 'airtel', phone_used: formattedPhone },
    });

    try {
      const payment: any = await pesajet.payments.create({
        type: 'COLLECTION',
        amount: numAmount,
        currency: 'UGX',
        phoneNumber: formattedPhone,
        provider: 'airtel',
        reference,
        description: 'NUVITA Deposit',
      });

      const pjTxId =
        payment?.transactionId ||
        payment?.id ||
        payment?.transaction?.id ||
        payment?.data?.id ||
        null;

      return NextResponse.json({
        success: true,
        depositId: deposit.id,
        reference,
        amount: numAmount,
        transactionId: pjTxId,
        message: `A PIN prompt for ${numAmount.toLocaleString()} UGX was sent to ${formattedPhone} (AIRTEL).`,
      });
    } catch (apiError: any) {
      console.error('PesaJet Airtel Error:', apiError?.message || apiError);
      await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', deposit.id);
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed' })
        .eq('meta->>deposit_id', deposit.id);
      return NextResponse.json(
        { error: apiError?.message || 'Payment gateway rejected the request' },
        { status: 400 }
      );
    }
  } catch (err: any) {
    console.error('Deposit Error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}