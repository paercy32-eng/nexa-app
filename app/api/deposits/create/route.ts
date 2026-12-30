export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { convertFromUGX } from '@/lib/currency';
import { pesajet } from '@/lib/pesajet';

const BASE_MIN_DEPOSIT_UGX = 15000;

// Fallback formatter: Uganda numbers → +256XXXXXXXXX
function formatUgandaPhone(input: string): string | null {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('256')) digits = digits.slice(3);
  digits = digits.replace(/^0+/, '');
  if (digits.length !== 9) return null;
  return `+256${digits}`;
}

function fallbackProvider(formattedPhone: string): 'airtel' | 'mtn' {
  const local = formattedPhone.replace('+256', '');
  const prefix = local.slice(0, 2);
  // Airtel Uganda: 70, 74, 75 | MTN Uganda: 76, 77, 78, 79, 39
  return ['70', '74', '75'].includes(prefix) ? 'airtel' : 'mtn';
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
    const userCountry = user.country || 'UG';
    const minDeposit = convertFromUGX(BASE_MIN_DEPOSIT_UGX, userCurrency);

    if (numAmount < minDeposit) {
      return NextResponse.json(
        { error: `Minimum deposit is ${userCurrency} ${minDeposit.toLocaleString()}` },
        { status: 400 }
      );
    }

    const reference = 'TX' + Date.now().toString().slice(-8);

    // Route A: manual deposits (non-UG)
    if ((method === 'manual' && userCountry !== 'UG') || userCountry === 'ZM' || userCountry === 'RW') {
      if (!transactionId) {
        return NextResponse.json(
          { error: 'Transaction ID is required for manual deposits.' },
          { status: 400 }
        );
      }

      let gatewayName = 'manual';
      if (userCountry === 'ZM') gatewayName = 'manual_zm';
      else if (userCountry === 'RW') gatewayName = 'manual_rw';

      const { data: deposit, error: insErr } = await supabaseAdmin
        .from('deposits')
        .insert({
          user_id: user.id,
          amount: numAmount,
          currency: userCurrency,
          gateway: gatewayName,
          status: 'pending',
          reference: transactionId,
        })
        .select('id')
        .single();

      if (insErr) throw insErr;

      await supabaseAdmin.from('transactions').insert({
        user_id: user.id,
        amount: numAmount,
        type: 'deposit',
        status: 'pending',
        meta: { reference: transactionId, deposit_id: deposit.id, type: gatewayName },
      });

      return NextResponse.json({
        success: true,
        message: `Deposit submitted! Admin will verify TX ID: ${transactionId} shortly.`,
      });
    }

    // Route B: PesaJet automated (UGX)
    if (userCountry === 'UG') {
      // Use PesaJet's own formatter/detector first, with local fallbacks.
      let formattedPhone = '';
      try {
        const formatted = pesajet.utils.formatPhoneNumber(phone);
        formattedPhone = formatted || '';
      } catch {
        formattedPhone = '';
      }
      if (!formattedPhone) {
        formattedPhone = formatUgandaPhone(phone) || '';
      }
      if (!formattedPhone) {
        return NextResponse.json(
          { error: 'Enter a valid Uganda number (e.g. 0768521710 or 768521710).' },
          { status: 400 }
        );
      }

      let provider: 'mtn' | 'airtel' | '' = '';
      try {
        const detected = pesajet.utils.detectProvider(phone);
        if (detected === 'mtn' || detected === 'airtel') {
          provider = detected;
        }
      } catch {
        provider = '';
      }

      const finalProvider: 'mtn' | 'airtel' = provider || fallbackProvider(formattedPhone);
      const amountToPrompt = numAmount;

      const { data: deposit, error: insErr } = await supabaseAdmin
        .from('deposits')
        .insert({
          user_id: user.id,
          amount: numAmount,
          currency: 'UGX',
          gateway: 'pesajet',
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
        meta: { reference, deposit_id: deposit.id, fee_charged: 0 },
      });

      console.log('PESA CREATING:', {
        formattedPhone,
        finalProvider,
        amountToPrompt,
        reference,
      });

      try {
        const payment: any = await pesajet.payments.create({
          type: 'COLLECTION',
          amount: amountToPrompt,
          currency: 'UGX',
          phoneNumber: formattedPhone,
          provider: finalProvider,
          reference,
          description: 'NUVITA Deposit',
        });

        console.log('PESA RESPONSE:', JSON.stringify(payment));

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
          message: `A PIN prompt for ${amountToPrompt.toLocaleString()} UGX was sent to ${formattedPhone} (${finalProvider.toUpperCase()}).`,
        });
      } catch (apiError: any) {
        console.error('PESA ERROR:', JSON.stringify(apiError?.message || apiError));
        await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', deposit.id);
        return NextResponse.json(
          { error: apiError?.message || 'Payment gateway rejected the request' },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({ error: 'Unsupported method or country' }, { status: 400 });
  } catch (err: any) {
    console.error('Deposit Error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}