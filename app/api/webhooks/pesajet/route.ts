import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pesajet } from '@/lib/pesajet';

export const dynamic = 'force-dynamic';

type ReferralUserRow = { id: string; referred_by: string | null };
type ReferralBalanceRow = { id: string; balance: number | null };

async function distributeReferralCommissions(
  depositorId: string,
  depositorName: string,
  depositAmount: number,
  depositId: string,
  reference: string
) {
  const { count: existingRefs } = await supabaseAdmin
    .from('referrals')
    .select('id', { count: 'exact', head: true })
    .eq('referee_id', depositorId);

  if (existingRefs && existingRefs > 0) return;

  const levels = [
    { level: 1, rate: 0.2 },
    { level: 2, rate: 0.03 },
    { level: 3, rate: 0.02 },
  ];

  let currentUserId: string | null = depositorId;

  for (const lvl of levels) {
    const uid: string | null = currentUserId;
    if (!uid) break;

    const { data } = await supabaseAdmin
      .from('users')
      .select('id, referred_by')
      .eq('id', uid)
      .maybeSingle();

    const currentUser = data as ReferralUserRow | null;
    const uplineId = currentUser?.referred_by ?? null;
    if (!uplineId) break;

    const commission = Math.round(depositAmount * lvl.rate);

    if (commission > 0) {
      const { data: uplineData } = await supabaseAdmin
        .from('users')
        .select('id, balance')
        .eq('id', uplineId)
        .maybeSingle();

      const upline = uplineData as ReferralBalanceRow | null;

      if (upline) {
        await supabaseAdmin
          .from('users')
          .update({ balance: Number(upline.balance || 0) + commission })
          .eq('id', upline.id);

        await supabaseAdmin.from('transactions').insert({
          user_id: upline.id,
          amount: commission,
          type: 'referral_commission',
          status: 'completed',
          meta: {
            referee_id: depositorId,
            referee_name: depositorName,
            level: lvl.level,
            deposit_id: depositId,
            reference,
            rate_percent: lvl.rate * 100,
          },
        });

        await supabaseAdmin.from('referrals').insert({
          referrer_id: upline.id,
          referee_id: depositorId,
          level: lvl.level,
          commission_earned: commission,
        });
      }
    }

    currentUserId = uplineId;
  }
}

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-webhook-signature') || '';
    const rawBody = await req.text();

    let body: any;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const isValid = pesajet.webhooks.verify(rawBody, signature);
    if (!isValid) {
      console.error('❌ Invalid PesaJet webhook signature');
      return NextResponse.json({ error: 'Signature mismatch' }, { status: 401 });
    }

    const { event, status, reference } = body;
    console.log('🔔 PesaJet webhook FULL BODY:', JSON.stringify(body));

    const isSuccess =
      event === 'payment.completed' ||
      event === 'payment.success' ||
      status === 'COMPLETED' ||
      status === 'SUCCESS' ||
      status === 'SUCCESSFUL';

    const isFailure =
      event === 'payment.failed' ||
      status === 'FAILED' ||
      status === 'EXPIRED' ||
      status === 'CANCELLED';

    if (!isSuccess && !isFailure) {
      return NextResponse.json({ received: true });
    }

    const { data: deposit } = await supabaseAdmin
      .from('deposits')
      .select('id, user_id, status, amount')
      .eq('reference', reference)
      .maybeSingle();

    if (deposit && deposit.status === 'pending') {
      if (isSuccess) {
        await supabaseAdmin.from('deposits').update({ status: 'completed' }).eq('id', deposit.id);

        const { data: user } = await supabaseAdmin
          .from('users')
          .select('id, name, balance, total_deposited')
          .eq('id', deposit.user_id)
          .single();

        if (user) {
          const newBalance = Number(user.balance || 0) + Number(deposit.amount);
          const newTotal = Number(user.total_deposited || 0) + Number(deposit.amount);

          await supabaseAdmin
            .from('users')
            .update({ balance: newBalance, total_deposited: newTotal })
            .eq('id', deposit.user_id);

          await distributeReferralCommissions(
            user.id,
            user.name || 'User',
            Number(deposit.amount),
            deposit.id,
            reference
          );
        }

        await supabaseAdmin
          .from('transactions')
          .update({ status: 'completed' })
          .eq('meta->>reference', reference)
          .eq('type', 'deposit');
      } else {
        await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', deposit.id);
        await supabaseAdmin
          .from('transactions')
          .update({ status: 'failed' })
          .eq('meta->>reference', reference)
          .eq('type', 'deposit');
      }

      return NextResponse.json({ received: true });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('PesaJet Webhook Error:', error);
    return NextResponse.json({ received: true });
  }
}