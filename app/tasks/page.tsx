'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

type Tier = {
  target: number;
  reward: number;
  isTargetHit: boolean;
  isClaimed: boolean;
};

type SpinToken = {
  id: string;
  deposit_id: string;
  deposit_amount: number;
  spins_total: number;
  spins_done: number;
  spins_left: number;
  big_prize: number;
  big_prize_won: boolean;
};

export default function TasksPage() {
  const router = useRouter();

  // Team Rewards state
  const [loading, setLoading] = useState(true);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [teamStats, setTeamStats] = useState({ teamSize: 0, teamInvestment: 0 });
  const [claimingTarget, setClaimingTarget] = useState<number | null>(null);

  // Spin state
  const [spinTokens, setSpinTokens] = useState<SpinToken[]>([]);
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [spinLoading, setSpinLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [displayPrize, setDisplayPrize] = useState<string>('SPIN');
  const [lastResult, setLastResult] = useState<{ prize: number; wonBig: boolean } | null>(null);
  const [spinError, setSpinError] = useState('');
  const intervalRef = useRef<any>(null);

  async function loadSpinTokens() {
    try {
      const res = await fetch('/api/spin?t=' + Date.now(), { cache: 'no-store' });
      if (res.status === 401) { router.replace('/login'); return; }
      if (res.ok) {
        const data = await res.json();
        const tokens: SpinToken[] = (data.tokens ?? []).filter((t: SpinToken) => t.spins_left > 0);
        setSpinTokens(tokens);
        if (tokens.length > 0) {
          setSelectedToken((prev) =>
            prev && tokens.some((t) => t.id === prev) ? prev : tokens[0].id
          );
        } else {
          setSelectedToken(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadData() {
    try {
      const [rewardsRes] = await Promise.all([
        fetch('/api/rewards?t=' + Date.now(), { cache: 'no-store' }),
        loadSpinTokens(),
      ]);

      if (rewardsRes.status === 401) { router.replace('/login'); return; }

      if (rewardsRes.ok) {
        const data = await rewardsRes.json();
        setTeamStats({
          teamSize: data.teamSize || 0,
          teamInvestment: data.teamInvestment || 0,
        });
        setTiers(data.tiers || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [router]);

  async function handleClaim(target: number) {
    if (claimingTarget) return;
    setClaimingTarget(target);
    try {
      const res = await fetch('/api/rewards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier_target: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to claim reward.');
      } else {
        alert(`🎉 Success! You claimed UGX ${data.reward.toLocaleString()}`);
        await loadData();
      }
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setClaimingTarget(null);
    }
  }

  async function handleSpin() {
    if (!selectedToken || spinLoading || spinning) return;
    setSpinLoading(true);
    setSpinError('');
    setLastResult(null);

    const prizes = ['0', '200', '500', '1,500', '2,000', '5,000', '10,000', '40,000'];

    try {
      // Quick shuffle animation while request is sent
      setSpinning(true);
      let i = 0;
      intervalRef.current = setInterval(() => {
        setDisplayPrize(prizes[i % prizes.length]);
        i++;
      }, 80);

      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenId: selectedToken }),
      });

      const data = await res.json();

      // Let the wheel spin for at least 1.8s for drama
      await new Promise((r) => setTimeout(r, 1800));

      if (intervalRef.current) clearInterval(intervalRef.current);
      setSpinning(false);

      if (!res.ok) {
        setSpinError(data.error || 'Spin failed.');
        setDisplayPrize('SPIN');
        setSpinLoading(false);
        await loadSpinTokens();
        return;
      }

      const prize = Number(data.prize || 0);
      setDisplayPrize(prize > 0 ? `+${prize.toLocaleString()}` : '0');
      setLastResult({ prize, wonBig: !!data.won_big });
      await loadSpinTokens();
    } catch (err: any) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setSpinning(false);
      setSpinError(err.message || 'Network error.');
      setDisplayPrize('SPIN');
    } finally {
      setSpinLoading(false);
    }
  }

  const activeToken = spinTokens.find((t) => t.id === selectedToken) || null;

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#050505]">
        <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 bg-[#050505] text-zinc-100 animate-fade-in pb-24 selection:bg-lime-400/30">
      
      {/* Header */}
      <div className="px-1 mb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Tasks &amp; Spin</h1>
        <p className="text-lime-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">
          Deposit, Spin &amp; Earn
        </p>
      </div>

      {/* ⚡ SPIN & WIN SECTION */}
      <div className="bg-[#111411] border border-lime-400/20 rounded-3xl p-5 mb-8 shadow-[0_0_25px_rgba(163,230,53,0.08)] relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-lime-400/10 blur-3xl rounded-full" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-lime-400">
                Spin &amp; Win
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                Spins earned from deposits only
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Spins Left</div>
              <div className="text-lg font-black text-lime-400">
                {spinTokens.reduce((s, t) => s + t.spins_left, 0)}
              </div>
            </div>
          </div>

          {/* Prize table hint */}
          <div className="grid grid-cols-4 gap-1.5 mb-4">
            {['0', '200', '500', '1,500', '2,000', '5,000', '10,000', '40,000'].map((p, idx) => (
              <div
                key={p}
                className={`text-center text-[9px] font-black py-1 rounded-md border ${
                  idx >= 6
                    ? 'bg-lime-400/20 border-lime-400/40 text-lime-300'
                    : 'bg-black/40 border-white/5 text-zinc-400'
                }`}
              >
                {p}
              </div>
            ))}
          </div>

          {spinTokens.length === 0 ? (
            <div className="text-center py-6 border border-dashed border-lime-400/20 rounded-2xl">
              <div className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-2">
                No spins available
              </div>
              <div className="text-[11px] text-zinc-500 mb-4 leading-relaxed">
                Deposit <span className="text-lime-400 font-bold">500</span> for 1 spin,{' '}
                <span className="text-lime-400 font-bold">1,000</span> for 2,{' '}
                <span className="text-lime-400 font-bold">5,000</span> for 3,{' '}
                <span className="text-lime-400 font-bold">10,000</span> for 5,{' '}
                <span className="text-lime-400 font-bold">30,000</span> for 7 (big prize 10,000), or{' '}
                <span className="text-lime-400 font-bold">50,000</span> for 7 (big prize 40,000).
              </div>
              <button
                onClick={() => router.push('/profile')}
                className="bg-gradient-to-r from-lime-400 to-lime-500 text-black font-black text-[11px] px-5 py-2.5 rounded-full uppercase tracking-wider shadow-[0_0_15px_rgba(163,230,53,0.3)] active:scale-95 transition"
              >
                Deposit Now
              </button>
            </div>
          ) : (
            <>
              {/* Token selector */}
              <div className="space-y-2 mb-4">
                {spinTokens.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedToken(t.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition ${
                      selectedToken === t.id
                        ? 'bg-lime-400/15 border-lime-400/50'
                        : 'bg-black/40 border-white/5 hover:border-lime-400/30'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-bold text-white">
                        Deposit: UGX {Number(t.deposit_amount).toLocaleString()}
                      </div>
                      <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                        {t.spins_left} of {t.spins_total} spins left
                        {t.big_prize > 0 && !t.big_prize_won && (
                          <span className="text-lime-400"> • Big prize {Number(t.big_prize).toLocaleString()} possible</span>
                        )}
                      </div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedToken === t.id ? 'border-lime-400 bg-lime-400' : 'border-zinc-600'
                    }`} />
                  </button>
                ))}
              </div>

              {/* Spin Wheel */}
              <div className="flex flex-col items-center py-4">
                <div
                  className={`relative w-40 h-40 rounded-full border-4 border-lime-400/50 flex items-center justify-center mb-4 bg-gradient-to-br from-[#0a1409] to-black shadow-[0_0_40px_rgba(163,230,53,0.2)] ${
                    spinning ? 'animate-spin' : ''
                  }`}
                >
                  <div className="absolute inset-2 rounded-full border border-lime-400/20" />
                  <div className="absolute inset-0 rounded-full border-t-4 border-lime-400/60" />
                  <div className="text-center px-2">
                    <div className="text-[9px] font-bold text-lime-400 uppercase tracking-widest mb-1">
                      {spinning ? 'Spinning...' : 'Prize'}
                    </div>
                    <div className={`font-black text-white ${displayPrize.length > 6 ? 'text-lg' : 'text-2xl'}`}>
                      {displayPrize}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleSpin}
                  disabled={spinLoading || spinning || !activeToken}
                  className="w-full bg-gradient-to-r from-lime-400 to-lime-500 text-black font-black py-3.5 rounded-full uppercase tracking-widest text-sm shadow-[0_0_25px_rgba(163,230,53,0.35)] active:scale-[0.98] transition disabled:opacity-60"
                >
                  {spinning || spinLoading ? 'Spinning…' : 'Spin Now'}
                </button>

                {spinError && (
                  <div className="mt-3 w-full text-center text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                    {spinError}
                  </div>
                )}

                {lastResult && !spinning && (
                  <div className={`mt-4 w-full text-center rounded-2xl border px-4 py-3 ${
                    lastResult.prize > 0
                      ? 'bg-lime-400/10 border-lime-400/40 text-lime-300'
                      : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}>
                    {lastResult.wonBig && (
                      <div className="text-[10px] font-black uppercase tracking-widest text-lime-400 mb-1">
                        🎉 BIG WIN!
                      </div>
                    )}
                    <div className="text-sm font-black">
                      {lastResult.prize > 0
                        ? `You won UGX ${lastResult.prize.toLocaleString()}!`
                        : 'No prize this time. Try again!'}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ================= TEAM REWARDS ================= */}
      <div className="px-1 mb-6">
        <h2 className="text-2xl font-black text-white tracking-tight">Team Rewards</h2>
        <p className="text-lime-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">Earn Milestone Prizes</p>
      </div>

      {/* Stats Bar */}
      <div className="flex bg-[#111411] border border-lime-400/20 rounded-2xl p-4 mb-8 shadow-lg">
        <div className="flex-1 text-center border-r border-lime-400/20">
          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Team Investment</div>
          <div className="text-lg font-black text-lime-400">UGX {Number(teamStats.teamInvestment).toLocaleString()}</div>
        </div>
        <div className="flex-1 text-center">
          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Team Size</div>
          <div className="text-lg font-black text-white">{teamStats.teamSize} <span className="text-sm font-medium text-zinc-500">Users</span></div>
        </div>
      </div>

      {/* Milestone Tasks List */}
      <div className="space-y-4">
        {tiers.map((tier, index) => {
          const progress = Math.min((teamStats.teamInvestment / tier.target) * 100, 100);
          const isClaiming = claimingTarget === tier.target;

          return (
            <div key={tier.target} className={`relative overflow-hidden bg-[#111411] border rounded-2xl p-5 transition-all ${tier.isClaimed ? 'border-zinc-700' : tier.isTargetHit ? 'border-lime-400/50 shadow-[0_0_15px_rgba(163,230,53,0.15)]' : 'border-lime-400/20'}`}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-white font-bold text-sm">Milestone {index + 1}</h3>
                  <p className="text-[10px] text-zinc-400 mt-1">Target: UGX {tier.target.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Reward</div>
                  <div className="text-sm font-black text-lime-400">UGX {tier.reward.toLocaleString()}</div>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-[10px] font-bold mb-1.5">
                  <span className={tier.isTargetHit ? 'text-lime-400' : 'text-zinc-500'}>
                    {Math.round(progress)}% Complete
                  </span>
                  {tier.isTargetHit && !tier.isClaimed && <span className="text-lime-400">Ready to Claim!</span>}
                  {tier.isClaimed && <span className="text-zinc-500">Claimed ✓</span>}
                </div>
                <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden border border-white/5">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${tier.isClaimed ? 'bg-zinc-600' : tier.isTargetHit ? 'bg-gradient-to-r from-lime-400 to-lime-300' : 'bg-gradient-to-r from-lime-600 to-lime-400'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => handleClaim(tier.target)}
                disabled={!tier.isTargetHit || tier.isClaimed || isClaiming}
                className={`w-full py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  tier.isClaimed
                    ? 'bg-black/30 text-zinc-500 border border-white/5 cursor-default'
                    : tier.isTargetHit
                      ? 'bg-gradient-to-r from-lime-400 to-lime-500 text-black shadow-lg active:scale-95'
                      : 'bg-black/30 text-zinc-500 cursor-not-allowed border border-white/5'
                }`}
              >
                {isClaiming ? (
                  <span className="w-3 h-3 rounded-full border-2 border-black/40 border-t-black animate-spin" />
                ) : tier.isClaimed ? (
                  'Claimed'
                ) : tier.isTargetHit ? (
                  'Claim Reward'
                ) : (
                  'Locked'
                )}
              </button>
            </div>
          );
        })}
      </div>

      <BottomNav />
    </main>
  );
}