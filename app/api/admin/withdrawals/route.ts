export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from '@/lib/auth';
import { cookies } from 'next/headers';
import { pesajet } from '@/lib/pesajet';

const WITHDRAW_FEE_RATE = 0.20;

export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? 'pending';

    let query = supabaseAdmin.from('withdrawals').select('*');
    if (status !== 'all') query = query.eq('status', status);

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: 'Failed to load' }, { status: 500 });

    const userIds = Array.from(new Set((data ?? []).map((w) => w.user_id)));
    const userMap: Record<string, { name: string; phone: string; country: string }> = {};

    if (userIds.length > 0) {
      const { data: users } = await supabaseAdmin
        .from('users')
        .select('id, name, phone, country')
        .in('id', userIds);
      (users ?? []).forEach((u) => {
        userMap[u.id] = { name: u.name, phone: u.phone, country: u.country };
      });
    }

    const enriched = (data ?? []).map((w) => ({
      ...w,
      user: userMap[w.user_id] ?? null,
    }));

    return NextResponse.json(
      { withdrawals: enriched },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { withdrawalId, action } = await req.json();

    if (!withdrawalId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const { data: wd } = await supabaseAdmin
      .from('withdrawals')
      .select('*, users(country)')
      .eq('id', withdrawalId)
      .maybeSingle();

    if (!wd) return NextResponse.json({ error: 'Withdrawal not found' }, { status: 404 });
    if (wd.status !== 'pending') {
      return NextResponse.json({ error: `Already ${wd.status}` }, { status: 400 });
    }

    const userCountry = wd.users?.country || 'UG';

    // Determine full amount debited from user and the net payout amount
    const meta = wd.meta || {};
    const requestedAmount =
      meta.requested_amount !== undefined ? Number(meta.requested_amount) : Number(wd.amount);
    const payoutAmount =
      meta.net_amount !== undefined
        ? Number(meta.net_amount)
        : meta.requested_amount !== undefined
        ? Number(wd.amount) // new record: wd.amount is already net
        : Math.round(requestedAmount * (1 - WITHDRAW_FEE_RATE)); // legacy record fallback

    if (action === 'approve') {
      const reference = crypto.randomUUID();

      try {
        const formattedPhone = pesajet.utils.formatPhoneNumber(wd.recipient_phone);
        let provider = pesajet.utils.detectProvider(wd.recipient_phone);
        if (!provider) provider = 'mtn';

        await pesajet.payments.create({
          type: 'DISBURSEMENT',
          amount: payoutAmount,
          currency: wd.currency,
          phoneNumber: formattedPhone,
          provider: provider as 'mtn' | 'airtel',
          reference: reference,
          description: `NUVITA Withdrawal for ${wd.recipient_name}`,
        });

        await supabaseAdmin
          .from('withdrawals')
          .update({
            status: 'processing',
            meta: {
              ...meta,
              payout_reference: reference,
              payout_amount: payoutAmount,
              requested_amount: requestedAmount,
            },
          })
          .eq('id', withdrawalId);

        return NextResponse.json({
          success: true,
          status: 'processing',
          payout_amount: payoutAmount,
        });
      } catch (apiError: any) {
        console.error('Payout error:', apiError);

        await supabaseAdmin
          .from('withdrawals')
          .update({ status: 'failed' })
          .eq('id', withdrawalId);

        // Refund FULL requested amount (what was deducted from user)
        const { data: user } = await supabaseAdmin
          .from('users')
          .select('balance')
          .eq('id', wd.user_id)
          .maybeSingle();

        await supabaseAdmin
          .from('users')
          .update({ balance: Number(user?.balance ?? 0) + requestedAmount })
          .eq('id', wd.user_id);

        await supabaseAdmin
          .from('transactions')
          .update({ status: 'failed', type: 'withdrawal_failed' })
          .eq('meta->>withdrawal_id', withdrawalId);

        return NextResponse.json(
          { error: apiError.message || 'Payout failed. User refunded.' },
          { status: 400 }
        );
      }
    }

    if (action === 'reject') {
      await supabaseAdmin
        .from('withdrawals')
        .update({ status: 'rejected' })
        .eq('id', withdrawalId);

      // Refund FULL requested amount
      const { data: user } = await supabaseAdmin
        .from('users')
        .select('balance')
        .eq('id', wd.user_id)
        .maybeSingle();

      await supabaseAdmin
        .from('users')
        .update({ balance: Number(user?.balance ?? 0) + requestedAmount })
        .eq('id', wd.user_id);

      await supabaseAdmin
        .from('transactions')
        .update({ status: 'rejected' })
        .eq('meta->>withdrawal_id', withdrawalId);

      return NextResponse.json({ success: true, status: 'rejected' });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('Admin withdrawal action error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}