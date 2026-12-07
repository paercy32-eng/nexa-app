import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// 👈 UPDATED TO MATCH THE 6 FRONTEND MILESTONES
const REWARD_TIERS = [
  { target: 300000, reward: 10000 },
  { target: 1000000, reward: 35000 },
  { target: 3000000, reward: 120000 },
  { target: 5000000, reward: 250000 },
  { target: 10000000, reward: 600000 },
  { target: 20000000, reward: 1500000 },
];

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const userId = session.userId;

    // 1. Call the database function
    const { data: rawData, error: teamError } = await supabaseAdmin.rpc('get_team_details', { root_id: userId });

    if (teamError) throw teamError;

    // Parse data safely
    const teamData = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;

    // 2. Extract counts
    const l1Count = teamData.l1_count || 0;
    const l2Count = teamData.l2_count || 0;
    const l3Count = teamData.l3_count || 0;
    const teamSize = teamData.team_size || 0;
    const allIds = teamData.all_ids || [];

    // 3. Calculate Team Investment
    let teamInvestment = 0;
    if (allIds.length > 0) {
      // 👈 CHANGED TO 'rentals' TABLE (Based on your database setup)
      // Assuming your rentals table has a price_paid column. If it uses product_id, we'd need a join.
      const { data: rentals } = await supabaseAdmin
        .from('rentals')
        .select('price_paid')
        .in('user_id', allIds);

      if (rentals) {
        teamInvestment = rentals.reduce((sum, r) => sum + Number(r.price_paid || 0), 0);
      }
    }

    // 4. Check claimed tiers
    const { data: existingRewards } = await supabaseAdmin
      .from('transactions')
      .select('meta')
      .eq('user_id', userId)
      .eq('type', 'team_reward');

    const claimedTargets = new Set((existingRewards ?? []).map(r => Number(r.meta?.tier_target)));

    const tiers = REWARD_TIERS.map((tier) => ({
      target: tier.target,
      reward: tier.reward,
      isTargetHit: teamInvestment >= tier.target,
      isClaimed: claimedTargets.has(tier.target),
    }));

    return NextResponse.json(
      { 
        teamInvestment, 
        teamSize, 
        l1Count, 
        l2Count, 
        l3Count, 
        tiers
      },
      { headers: { 
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0' 
      } }
    );
  } catch (err: any) {
    console.error('Rewards API error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// 👈 NEW POST ROUTE: Handles claiming the reward when the user clicks the button
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const userId = session.userId;
    const { tier_target } = await req.json();

    const tier = REWARD_TIERS.find(t => t.target === tier_target);
    if (!tier) return NextResponse.json({ error: 'Invalid tier' }, { status: 400 });

    // 1. Recalculate team investment to prevent cheating
    const { data: rawData } = await supabaseAdmin.rpc('get_team_details', { root_id: userId });
    const teamData = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
    const allIds = teamData?.all_ids || [];
    
    let teamInvestment = 0;
    if (allIds.length > 0) {
      const { data: rentals } = await supabaseAdmin.from('rentals').select('price_paid').in('user_id', allIds);
      if (rentals) teamInvestment = rentals.reduce((sum, r) => sum + Number(r.price_paid || 0), 0);
    }

    if (teamInvestment < tier.target) {
      return NextResponse.json({ error: 'Team investment target not met.' }, { status: 400 });
    }

    // 2. Check if already claimed
    const { data: existing } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('user_id', userId)
      .eq('type', 'team_reward')
      .eq('meta->>tier_target', tier.target.toString())
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: 'Reward already claimed.' }, { status: 400 });
    }

    // 3. Give the reward
    // Add transaction record
    await supabaseAdmin.from('transactions').insert({
      user_id: userId,
      type: 'team_reward',
      amount: tier.reward,
      status: 'completed',
      meta: { tier_target: tier.target, reason: `Team Milestone: ${tier.target}` },
    });

    // Update user balance
    const { data: user } = await supabaseAdmin.from('users').select('balance').eq('id', userId).single();
    const newBalance = Number(user?.balance || 0) + tier.reward;
    await supabaseAdmin.from('users').update({ balance: newBalance }).eq('id', userId);

    return NextResponse.json({ success: true, reward: tier.reward });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}