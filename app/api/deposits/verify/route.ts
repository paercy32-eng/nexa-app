import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';
import { pesajet } from '@/lib/pesajet';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { reference, transactionId } = await req.json();

    // 1. Check if the webhook already processed it and marked it as completed or failed
    const { data: deposit } = await supabaseAdmin
      .from('deposits')
      .select('status, user_id, amount, currency')
      .eq('reference', reference)
      .maybeSingle();

    if (!deposit) {
      return NextResponse.json({ error: 'Deposit record not found' }, { status: 404 });
    }

    if (deposit.status === 'completed') {
      return NextResponse.json({ status: 'completed' });
    }

    if (deposit.status === 'failed') {
      return NextResponse.json({ status: 'failed' });
    }

    // 2. If still pending, ask PesaJet directly using the actual transactionId
    try {
      // 👈 CRITICAL FIX: Use transactionId (from PesaJet) instead of reference
      const queryId = transactionId || reference;
      const pesajetStatus = await pesajet.payments.get(queryId); 
      
      const pStatus = String(pesajetStatus.status).toUpperCase();
      
      if (pStatus === 'COMPLETED' || pStatus === 'SUCCESS' || pStatus === 'SUCCESSFUL') {
        
        // Mark deposit as completed
        await supabaseAdmin
          .from('deposits')
          .update({ status: 'completed' })
          .eq('reference', reference);

        // Credit user balance
        const { data: user } = await supabaseAdmin
          .from('users')
          .select('balance, total_deposited')
          .eq('id', session.userId)
          .single();

        if (user) {
          const newBalance = Number(user.balance) + Number(deposit.amount);
          const newTotal = Number(user.total_deposited || 0) + Number(deposit.amount);
          await supabaseAdmin
            .from('users')
            .update({ balance: newBalance, total_deposited: newTotal })
            .eq('id', session.userId);
        }

        await supabaseAdmin.from('transactions').insert({
          user_id: session.userId,
          amount: Number(deposit.amount),
          type: 'deposit',
          status: 'completed',
          meta: { reference, method: 'pesajet_verify_route' },
        });

        return NextResponse.json({ status: 'completed' });
      } 
      
      if (pStatus === 'FAILED' || pStatus === 'CANCELLED') {
        await supabaseAdmin.from('deposits').update({ status: 'failed' }).eq('reference', reference);
        return NextResponse.json({ status: 'failed' });
      }

      // Still pending on PesaJet's side
      return NextResponse.json({ status: 'pending' });

    } catch (apiError: any) {
      // If it's a 404 (Transaction not found), it usually means the prompt is still processing
      // or the user hasn't entered their PIN yet. We keep returning pending.
      console.log('Verify route polling:', apiError.message);
      return NextResponse.json({ status: 'pending' });
    }

  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}