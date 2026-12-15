export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cookies } from 'next/headers';
import { verifyAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = params.id;

    // 1. Get user
    const { data: user, error } = await supabaseAdmin.from('users').select('*').eq('id', userId).single();
    if (error || !user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // 2. Active products
    const { data: modules } = await supabaseAdmin
      .from('user_modules')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active');

    // 3. Level 1 referrals who have deposited
    const { data: referrals } = await supabaseAdmin
      .from('users')
      .select('id, name, phone, created_at, total_deposited')
      .eq('referred_by', userId)
      .gt('total_deposited', 0);

    // 4. Total deposited
    const { data: deposits } = await supabaseAdmin
      .from('deposits')
      .select('amount')
      .eq('user_id', userId)
      .eq('status', 'completed');
    const totalDeposited = (deposits || []).reduce((sum, d) => sum + Number(d.amount), 0);

    // 5. 👈 Spin stats
    const { data: spinSessions } = await supabaseAdmin
      .from('spin_sessions')
      .select('credit_amount')
      .eq('user_id', userId);
    const totalUsedToSpin = (spinSessions || []).reduce(
      (sum, s) => sum + Number(s.credit_amount || 0),
      0
    );

    const { data: spinWins } = await supabaseAdmin
      .from('spin_wins')
      .select('prize')
      .eq('user_id', userId);
    const totalEarnedFromSpins = (spinWins || []).reduce(
      (sum, w) => sum + Number(w.prize || 0),
      0
    );

    return NextResponse.json({
      user: {
        ...user,
        total_deposited: totalDeposited,
        total_used_to_spin: totalUsedToSpin,
        total_earned_from_spins: totalEarnedFromSpins,
      },
      activeModules: modules || [],
      referrals: referrals || [],
    });
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}