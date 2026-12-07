import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pesajet } from '@/lib/pesajet';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { reference, transactionId } = await req.json();

    // 1. Check if the webhook already processed it and marked it as completed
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

    // 2. If still pending, ask PesaJet directly
    try {
      // Note: Adjust the method name if PesaJet SDK uses a different one (e.g., pesajet.transactions.get)
      const pesajetStatus = await pesajet.payments.get(reference); 
      
      if (pesajetStatus.status === 'SUCCESSFUL' || pesajetStatus.status === 'COMPLETED') {
        
        // 🚨 CRITICAL: Mark deposit as completed
        await supabaseAdmin
          .from('deposits')
          .update({ status: 'completed' })
          .eq('reference', reference);

        // 🚨 CRITICAL: Credit the user's balance
        const { data: user } = await supabaseAdmin
          .from('users')
          .select('balance')
          .eq('id', session.userId)
          .single();

        if (user) {
          await supabaseAdmin
            .from('users')
            .update({ balance: Number(user.balance) + Number(deposit.amount) })
            .eq('id', session.userId);
        }

        // 🚨 CRITICAL: Log the transaction
        await supabaseAdmin.from('transactions').insert({
          user_id: session.userId,
          amount: Number(deposit.amount),
          type: 'deposit',
          status: 'completed',
          meta: { reference, method: 'pesajet_verify_route' },
        });

        return NextResponse.json({ status: 'completed' });
      } 
      
      if (pesajetStatus.status === 'FAILED') {
        await supabaseAdmin
          .from('deposits')
          .update({ status: 'failed' })
          .eq('reference', reference);
        return NextResponse.json({ status: 'failed' });
      }

      // If still pending on PesaJet's side, tell the frontend to keep polling
      return NextResponse.json({ status: 'pending' });

    } catch (apiError) {
      console.error('PesaJet verification failed:', apiError);
      // If API fails, we just return pending so the frontend keeps trying
      return NextResponse.json({ status: 'pending' });
    }

  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}