export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifySession, SESSION_COOKIE } from '@/lib/auth';

// Weighted small prize pools by deposit tier
function pickSmallPrize(depositAmount: number): number {
  let pool: [number, number][]; // [prize, weight]

  if (depositAmount >= 30000) {
    pool = [[0, 60], [200, 20], [500, 10], [1500, 5], [2000, 3], [5000, 2]];
  } else if (depositAmount >= 10000) {
    pool = [[0, 62], [200, 20], [500, 10], [1500, 4.5], [2000, 2.5], [5000, 1]];
  } else if (depositAmount >= 5000) {
    pool = [[0, 65], [200, 22], [500, 9], [1500, 3], [2000, 1]];
  } else if (depositAmount >= 1000) {
    pool = [[0, 68], [200, 25], [500, 6], [1500, 1]];
  } else {
    pool = [[0, 70], [200, 25], [500, 5]];
  }

  const totalWeight = pool.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * totalWeight;
  for (const [prize, weight] of pool) {
    r -= weight;
    if (r <= 0) return prize;
  }
  return 0;
}

// GET /api/spin — return user's spin tokens
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { data: tokens, error } = await supabaseAdmin
      .from('spin_tokens')
      .select('*')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    const enriched = (tokens ?? []).map((t) => ({
      ...t,
      spins_left: Math.max(0, Number(t.spins_total) - Number(t.spins_done)),
    }));

    const totalSpinsLeft = enriched.reduce((sum, t) => sum + t.spins_left, 0);

    return NextResponse.json(
      { tokens: enriched, total_spins_left: totalSpinsLeft },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// POST /api/spin — perform one spin
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { tokenId } = await req.json();
    if (!tokenId) return NextResponse.json({ error: 'Spin token required' }, { status: 400 });

    // Atomic claim
    const { data: claimed, error: claimErr } = await supabaseAdmin.rpc('claim_spin', {
      p_token_id: tokenId,
      p_user_id: session.userId,
    });

    if (claimErr || !claimed) {
      const msg = claimErr?.message || 'NO_SPINS_LEFT';
      if (msg.includes('NO_SPINS_LEFT')) {
        return NextResponse.json({ error: 'No spins left on this deposit. Deposit again to get more spins.' }, { status: 400 });
      }
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    const tok = Array.isArray(claimed) ? claimed[0] : claimed;
    const spinNumber = Number(tok.spins_done);

    // Determine prize
    let prize = 0;
    let wonBig = false;

    if (
      Number(tok.big_prize) > 0 &&
      !tok.big_prize_won &&
      tok.big_prize_spin_index != null &&
      spinNumber === Number(tok.big_prize_spin_index)
    ) {
      prize = Number(tok.big_prize);
      wonBig = true;
    } else {
      prize = pickSmallPrize(Number(tok.deposit_amount));
    }

    if (wonBig) {
      await supabaseAdmin
        .from('spin_tokens')
        .update({ big_prize_won: true })
        .eq('id', tok.id);
    }

    // Log win
    await supabaseAdmin.from('spin_wins').insert({
      user_id: session.userId,
      spin_token_id: tok.id,
      deposit_id: tok.deposit_id,
      prize,
      spin_number: spinNumber,
    });

    // Credit prize
    if (prize > 0) {
      const { data: user } = await supabaseAdmin
        .from('users')
        .select('balance')
        .eq('id', session.userId)
        .single();

      if (user) {
        await supabaseAdmin
          .from('users')
          .update({ balance: Number(user.balance || 0) + prize })
          .eq('id', session.userId);
      }

      await supabaseAdmin.from('transactions').insert({
        user_id: session.userId,
        amount: prize,
        type: 'spin_win',
        status: 'completed',
        meta: { spin_token_id: tok.id, deposit_amount: tok.deposit_amount, spin_number: spinNumber },
      });
    }

    const spinsLeft = Math.max(0, Number(tok.spins_total) - spinNumber);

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