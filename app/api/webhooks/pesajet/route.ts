import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pesajet } from '@/lib/pesajet';

export const dynamic = 'force-dynamic';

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

    // 👈 LOG FULL WEBHOOK BODY TO SEE MTN FAILURE REASON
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

    // Deposits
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
          .select('balance, total_deposited')
          .eq('id', deposit.user_id)
          .single();

        if (user) {
          const newBalance = Number(user.balance || 0) + Number(deposit.amount);
          const newTotal = Number(user.total_deposited || 0) + Number(deposit.amount);

          await supabaseAdmin
            .from('users')
            .update({ balance: newBalance, total_deposited: newTotal })
            .eq('id', deposit.user_id);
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