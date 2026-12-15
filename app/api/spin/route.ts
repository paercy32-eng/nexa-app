export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';

const MIN_SPIN_DEPOSIT = 500;

function getSpinTier(credit: number): { spins: number; bigPrize: number } {
  if (credit >= 50000) return { spins: 7, bigPrize: 40000 };
  if (credit >= 30000) return { spins: 7, bigPrize: 10000 };
  if (credit >= 10000) return { spins: 5, bigPrize: 0 };
  if (credit >= 5000) return { spins: 3, bigPrize: 0 };
  if (credit >= 1000) return { spins: 2, bigPrize: 0 };
  if (credit >= 500) return { spins: 1, bigPrize: 0 };
  return { spins: 0, bigPrize: 0 };
}

function pickSmallPrize(credit: number): number {
  let pool: [number, number][];

  if (credit >= 30000) {
    pool = [[0, 60], [200, 20], [500, 10], [1500, 5], [2000, 3], [5000, 2]];
  } else if (credit >= 10000) {
    pool = [[0, 62], [200, 20], [500, 10], [1500, 4.5], [2000, 2.5], [5000, 1]];
  } else if (credit >= 5000) {
    pool = [[0, 65], [200, 22], [500, 9], [1500, 3], [2000, 1]];
  } else if (credit >= 1000) {
    pool = [[0, 68], [200, 25], [500, 6], [1500, 1]];
  } else {
    pool = [[0, 70], [200, 25], [500, 5]];
  }

  const totalWeight = pool.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * totalWeight;
  for (const [prize, weight] of pool) {
    r -= weight;
    if (r <= 0) return prize;
  }
  return 0;
}

async function getSpinState(userId: string) {
  // user deposit + spin credit used
  const { data: user } = await supabaseAdmin
    .from('users')
    .select('total_deposited, spin_credit_used')
    .eq('id', userId)
    .single();

  // money spent on products (admin-granted products have price_paid = 0)
  const { data: modules } = await supabaseAdmin
    .from('user_modules')
    .select('price_paid')
    .eq('user_id', userId);

  const productSpend = (modules ?? []).reduce((sum, m) => sum + Number(m.price_paid || 0), 0);

  const totalDeposited = Number(user?.total_deposited || 0);
  const spinCreditUsed = Number(user?.spin_credit_used || 0);

  const eligibleCredit = Math.max(0, totalDeposited - productSpend - spinCreditUsed);

  // Active session = session with spins_done < spins_total
  const { data: sessions } = await supabaseAdmin
    .from('spin_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);

  const activeSession =
    (sessions ?? []).find((s) => Number(s.spins_done) < Number(s.spins_total)) || null;

  return { eligibleCredit, activeSession, totalDeposited, productSpend, spinCreditUsed };
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const state = await getSpinState(session.userId);

    const spinsLeft = state.activeSession
      ? Math.max(0, Number(state.activeSession.spins_total) - Number(state.activeSession.spins_done))
      : 0;

    const canSpin = spinsLeft > 0 || state.eligibleCredit >= MIN_SPIN_DEPOSIT;

    return NextResponse.json(
      {
        active_session: state.activeSession,
        eligible_credit: state.eligibleCredit,
        spins_left: spinsLeft,
        can_spin: canSpin,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const state = await getSpinState(session.userId);
    let active = state.activeSession;

    // If no active session with spins left, start a new session from eligible deposited credit
    if (!active) {
      if (state.eligibleCredit < MIN_SPIN_DEPOSIT) {
        return NextResponse.json(
          { error: 'Deposit at least 500 UGX to unlock spins. Bonuses and commissions do not count.' },
          { status: 400 }
        );
      }

      const tier = getSpinTier(state.eligibleCredit);
      if (tier.spins <= 0) {
        return NextResponse.json({ error: 'No spins available for this amount.' }, { status: 400 });
      }

      let bigIndex: number | null = null;
      if (tier.bigPrize > 0 && tier.spins >= 2) {
        // Big prize never lands on the first spin
        bigIndex = 2 + Math.floor(Math.random() * (tier.spins - 1));
      }

      const { data: created, error: createErr } = await supabaseAdmin
        .from('spin_sessions')
        .insert({
          user_id: session.userId,
          credit_amount: state.eligibleCredit,
          spins_total: tier.spins,
          spins_done: 0,
          big_prize: tier.bigPrize,
          big_prize_spin_index: bigIndex,
        })
        .select('*')
        .single();

      if (createErr || !created) {
        console.error('Create spin session error:', createErr);
        return NextResponse.json({ error: 'Failed to create spin session' }, { status: 500 });
      }

      // Consume all remaining eligible deposit credit so they must deposit again after this session
      await supabaseAdmin
        .from('users')
        .update({
          spin_credit_used: Number(state.spinCreditUsed || 0) + Number(state.eligibleCredit),
        })
        .eq('id', session.userId);

      active = created;
    }

    // Atomically claim one spin
    const { data: claimedRaw, error: claimErr } = await supabaseAdmin.rpc('claim_spin_session', {
      p_session_id: active.id,
      p_user_id: session.userId,
    });

    if (claimErr || !claimedRaw) {
      const msg = claimErr?.message || '';
      if (msg.includes('NO_SPINS_LEFT')) {
        return NextResponse.json(
          { error: 'No spins left. Deposit again to unlock more spins.' },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: msg || 'Spin failed' }, { status: 500 });
    }

    const claimed = Array.isArray(claimedRaw) ? claimedRaw[0] : claimedRaw;
    const spinNumber = Number(claimed.spins_done);

    let prize = 0;
    let wonBig = false;

    if (
      Number(claimed.big_prize) > 0 &&
      !claimed.big_prize_won &&
      claimed.big_prize_spin_index != null &&
      spinNumber === Number(claimed.big_prize_spin_index)
    ) {
      prize = Number(claimed.big_prize);
      wonBig = true;

      await supabaseAdmin
        .from('spin_sessions')
        .update({ big_prize_won: true })
        .eq('id', claimed.id);
    } else {
      prize = pickSmallPrize(Number(claimed.credit_amount));
    }

    // Log the spin result
    await supabaseAdmin.from('spin_wins').insert({
      user_id: session.userId,
      spin_session_id: claimed.id,
      deposit_id: null,
      prize,
      spin_number: spinNumber,
    });

    // Credit prize to balance
    if (prize > 0) {
      const { data: userRow } = await supabaseAdmin
        .from('users')
        .select('balance')
        .eq('id', session.userId)
        .single();

      if (userRow) {
        await supabaseAdmin
          .from('users')
          .update({ balance: Number(userRow.balance || 0) + prize })
          .eq('id', session.userId);
      }

      await supabaseAdmin.from('transactions').insert({
        user_id: session.userId,
        amount: prize,
        type: 'spin_win',
        status: 'completed',
        meta: {
          spin_session_id: claimed.id,
          credit_amount: claimed.credit_amount,
          spin_number: spinNumber,
          won_big: wonBig,
        },
      });
    }

    const spinsLeft = Math.max(0, Number(claimed.spins_total) - spinNumber);

    return NextResponse.json({
      success: true,
      prize,
      won_big: wonBig,
      spin_number: spinNumber,
      spins_left: spinsLeft,
    });
  } catch (err: any) {
    console.error('Spin error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}