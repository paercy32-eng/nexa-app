export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // 👈 VERIFY ADMIN SESSION
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? 'all';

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

    const enriched = (data ?? []).map((d) => ({
      ...d,
      user: userMap[d.user_id] ?? null,
    }));

    return NextResponse.json(
      { deposits: enriched },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // 👈 VERIFY ADMIN SESSION
    const session = await verifySession(token);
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

    // APPROVE
    if (action === 'approve') {
      // 1. Mark deposit completed
      await supabaseAdmin
        .from('deposits')
        .update({ status: 'completed' })
        .eq('id', depositId);

      // 2. Credit user balance + total_deposited
      const { data: user } = await supabaseAdmin
        .from('users')
        .select('balance, total_deposited')
        .eq('id', deposit.user_id)
        .single();

      const newBalance = Number(user?.balance || 0) + Number(deposit.amount);
      const newTotal = Number(user?.total_deposited || 0) + Number(deposit.amount);

      await supabaseAdmin
        .from('users')
        .update({ balance: newBalance, total_deposited: newTotal })
        .eq('id', deposit.user_id);

      // 3. Update transaction log
      await supabaseAdmin
        .from('transactions')
        .update({ status: 'completed' })
        .eq('meta->>deposit_id', deposit.id)
        .eq('type', 'deposit');

      return NextResponse.json({ success: true, status: 'completed' });
    }

    // REJECT
    if (action === 'reject') {
      await supabaseAdmin
        .from('deposits')
        .update({ status: 'failed' })
        .eq('id', depositId);

      await supabaseAdmin
        .from('transactions')
        .update({ status: 'failed' })
        .eq('meta->>deposit_id', deposit.id)
        .eq('type', 'deposit');

      return NextResponse.json({ success: true, status: 'failed' });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}