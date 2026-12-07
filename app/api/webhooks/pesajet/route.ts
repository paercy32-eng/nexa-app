import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pesajet } from '@/lib/pesajet';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-webhook-signature') || '';
    const rawBody = await req.text(); 
    
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (e) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const isValid = pesajet.webhooks.verify(rawBody, signature);
    if (!isValid) {
      console.error('❌ Invalid PesaJet webhook signature');
      return NextResponse.json({ error: 'Signature mismatch' }, { status: 401 });
    }

    const { event, status, reference, amount } = body;
    console.log(`🔔 Received PesaJet webhook: Event: ${event}, Status: ${status}, Ref: ${reference}`);

    const isSuccess = 
      event === 'payment.completed' || event === 'payment.success' ||
      status === 'COMPLETED' || status === 'SUCCESS' || status === 'SUCCESSFUL';

    const isFailure = 
      event === 'payment.failed' || status === 'FAILED' || status === 'EXPIRED' || status === 'CANCELLED';

    if (!isSuccess && !isFailure) {
      console.log(`⚠️ Unhandled status/event: ${event} / ${status}`);
      return NextResponse.json({ received: true }); 
    }

    // ==========================================
    // A. HANDLE DEPOSITS (COLLECTION)
    // ==========================================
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
          const newTotalDeposited = Number(user.total_deposited || 0) + Number(deposit.amount);
          
          await supabaseAdmin.from('users').update({ 
            balance: newBalance,
            total_deposited: newTotalDeposited 
          }).eq('id', deposit.user_id);
        }

        // 👈 FIXED: Look inside meta for the reference
        await supabaseAdmin
          .from('transactions')
          .update({ status: 'completed' })
          .eq('meta->>reference', reference)
          .eq('type', 'deposit');

      } else {
        await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('id', deposit.id);
        await supabaseAdmin.from('transactions').update({ status: 'failed' }).eq('meta->>reference', reference).eq('type', 'deposit');
      }
      return NextResponse.json({ received: true });
    }

    // ==========================================
    // B. HANDLE WITHDRAWALS (DISBURSEMENT)
    // ==========================================
    // 👈 FIXED: Looking in meta->>payout_reference 
    const { data: withdrawal } = await supabaseAdmin
      .from('withdrawals')
      .select('id, user_id, amount, status')
      .filter('meta->>payout_reference', 'eq', reference)
      .maybeSingle();

    if (withdrawal && (withdrawal.status === 'approved' || withdrawal.status === 'processing')) {
      if (isSuccess) {
        await supabaseAdmin.from('withdrawals').update({ status: 'completed' }).eq('id', withdrawal.id);
        await supabaseAdmin.from('transactions').update({ status: 'completed' }).eq('meta->>withdrawal_id', withdrawal.id);
        console.log(`✅ Withdrawal ${withdrawal.id} successfully paid out.`);
      } else {
        await supabaseAdmin.from('withdrawals').update({ status: 'failed' }).eq('id', withdrawal.id);

        const { data: user } = await supabaseAdmin
          .from('users')
          .select('balance')
          .eq('id', withdrawal.user_id)
          .single();

        if (user) {
          await supabaseAdmin
            .from('users')
            .update({ balance: Number(user.balance || 0) + Number(withdrawal.amount) })
            .eq('id', withdrawal.user_id);
        }

        await supabaseAdmin
          .from('transactions')
          .update({ status: 'failed', type: 'withdrawal_failed' })
          .eq('meta->>withdrawal_id', withdrawal.id);

        console.log(`❌ Withdrawal failed: Refunded ${withdrawal.amount} to user ${withdrawal.user_id}`);
      }
      return NextResponse.json({ received: true });
    }

    console.log(`Webhook reference ${reference} not found or already processed.`);
    return NextResponse.json({ received: true });

  } catch (error) {
    console.error('PesaJet Webhook Error:', error);
    return NextResponse.json({ received: true });
  }
}