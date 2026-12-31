export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from '@/lib/auth';
import { cookies } from 'next/headers';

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

export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? 'pending';

    let query = supabaseAdmin.from('deposits').select('*');
    if (status !== 'all') query = query.eq('status', status);

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: 'Failed to load deposits' }, { status: 500 });

    const userIds = Array.from(new Set((data ?? []).map((d) => d.user_id)));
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

    const depositIds = (data ?? []).map((d) => d.id);
    const phoneUsedMap: Record<string, string> = {};

    if (depositIds.length > 0) {
      const { data: txs } = await supabaseAdmin
        .from('transactions')
        .select('meta')
        .eq('type', 'deposit');

      (txs ?? []).forEach((tx: any) => {
        const depId = tx?.meta?.deposit_id;
        if (depId && depositIds.includes(depId) && tx?.meta?.phone_used) {
          phoneUsedMap[depId] = tx.meta.phone_used;
        }
      });
    }

    const enriched = (data ?? []).map((d) => ({
      ...d,
      user: userMap[d.user_id] ?? null,
      phone_used: phoneUsedMap[d.id] || null,
    }));

    return NextResponse.json(
      { deposits: enriched },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Admin deposits GET error:', err);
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

    const { depositId, action } = await req.json();
    if (!depositId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const { data: deposit } = await supabaseAdmin
      .from('deposits')
      .select('*')
      .eq('id', depositId)
      .maybeSingle();

    if (!deposit) return NextResponse.json({ error: 'Deposit not found' }, { status: 404 });
    if (deposit.status !== 'pending') {
      return NextResponse.json({ error: `Already ${deposit.status}` }, { status: 400 });
    }

    if (action === 'approve') {
      const { data: user } = await supabaseAdmin
        .from('users')
        .select('id, name, balance, total_deposited')
        .eq('id', deposit.user_id)
        .maybeSingle();

      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

      await supabaseAdmin
        .from('deposits')
        .update({ status: 'completed' })
        .eq('id', depositId);

      const newBalance = Number(user.balance || 0) + Number(deposit.amount);
      const newTotal = Number(user.total_deposited || 0) + Number(deposit.amount);

      await supabaseAdmin
        .from('users')
        .update({ balance: newBalance, total_deposited: newTotal })
        .eq('id', user.id);

      await supabaseAdmin
        .from('transactions')
        .update({ status: 'completed' })
        .eq('meta->>deposit_id', depositId)
        .eq('type', 'deposit');

      await distributeReferralCommissions(
        user.id,
        user.name || 'User',
        Number(deposit.amount),
        deposit.id,
        deposit.reference
      );

      return NextResponse.json({ success: true, status: 'completed' });
    }

    if (action === 'reject') {
      await supabaseAdmin
        .from('deposits')
        .update({ status: 'failed' })
        .eq('id', depositId);

      await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed' })
        .eq('meta->>deposit_id', depositId)
        .eq('type', 'deposit');

      return NextResponse.json({ success: true, status: 'failed' });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('Admin deposits POST error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}