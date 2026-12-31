'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

type Rental = {
  id: string;
  product_name: string;
  price_paid: number;
  daily_profit: number;
  duration_days: number;
  days_remaining: number;
  total_earned: number;
  start_at: string;
  last_credit_at: string;
  status: string;
};

function getNextPayout(lastCreditAt: string | null | undefined, startAt: string): Date {
  const base = new Date(lastCreditAt || startAt).getTime();
  return new Date(base + 24 * 60 * 60 * 1000);
}

function formatNextPayout(d: Date): string {
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const isTomorrow = d.toDateString() === tomorrow.toDateString();

  const time = d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isToday) return `Today · ${time}`;
  if (isTomorrow) return `Tomorrow · ${time}`;

  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MyChocoPage() {
  const router = useRouter();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/rentals/mine?t=' + Date.now(), { cache: 'no-store' });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        const data = await res.json();
        setRentals(data.rentals ?? []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeRentals = rentals.filter((r) => r.status === 'active');
  const completedCount = rentals.filter((r) => r.status !== 'active').length;

  const totalDailyYield = activeRentals.reduce(
    (sum, r) => sum + Number(r.daily_profit || 0),
    0
  );
  const totalEarned = rentals.reduce((sum, r) => sum + Number(r.total_earned || 0), 0);
  const totalInvested = rentals.reduce((sum, r) => sum + Number(r.price_paid || 0), 0);

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#0a0705] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
          Loading your choco vault…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 pb-28 bg-[#0a0705] text-zinc-100 selection:bg-amber-400/30">

      {/* Header */}
      <div className="flex items-end justify-between px-1 mb-5">
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-400 mb-1">
            Nuvita Portfolio
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight leading-none">
            My Choco
          </h1>
          <p className="text-zinc-500 text-[10px] mt-1.5 font-bold uppercase tracking-widest">
            {activeRentals.length === 0
              ? 'Your active choco packs will appear here.'
              : `${activeRentals.length} active pack${activeRentals.length > 1 ? 's' : ''} earning daily`}
          </p>
        </div>

        <div className="bg-[#161210] border border-amber-400/25 rounded-2xl px-3 py-2 text-right">
          <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
            Active
          </div>
          <div className="text-lg font-black text-amber-400 leading-none">
            {activeRentals.length}
          </div>
        </div>
      </div>

      {/* Vault Summary Banner */}
      {rentals.length > 0 && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#241908] via-[#161210] to-[#0a0705] border border-amber-400/25 p-5 mb-6">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.16),transparent_55%)]" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300">
                  Portfolio Vault
                </span>
              </div>
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                24h auto payout
              </span>
            </div>

            <div className="mb-4">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                Total Daily Yield
              </div>
              <div className="text-3xl font-black text-white leading-none">
                <span className="text-base text-amber-400 mr-1">UGX</span>
                {totalDailyYield.toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-black/45 border border-amber-400/15 rounded-2xl px-3 py-2.5">
                <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider mb-1">
                  Total Earned
                </div>
                <div className="text-sm font-black text-amber-400 leading-none">
                  UGX {totalEarned.toLocaleString()}
                </div>
              </div>
              <div className="bg-black/45 border border-white/10 rounded-2xl px-3 py-2.5">
                <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider mb-1">
                  Total Invested
                </div>
                <div className="text-sm font-black text-zinc-200 leading-none">
                  UGX {totalInvested.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {rentals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-[#161210] border border-amber-400/15 rounded-3xl">
          <div className="w-20 h-20 rounded-3xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400 mb-5">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
          <div className="text-white font-black text-lg uppercase tracking-wider mb-1">
            No active choco yet
          </div>
          <p className="text-xs text-zinc-500 mb-6 max-w-xs">
            Pick a Nuvita biscuit pack from the home page to start earning daily returns.
          </p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-black text-xs font-black uppercase tracking-widest shadow-[0_0_20px_rgba(251,191,36,0.3)] active:scale-95 transition flex items-center gap-2"
          >
            Browse Choco
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-black text-zinc-300 uppercase tracking-[0.2em]">
              Active Passes
            </h2>
            {completedCount > 0 && (
              <span className="text-[9px] text-zinc-500 font-bold">
                {completedCount} completed
              </span>
            )}
          </div>

          {rentals.map((r) => {
            const duration = Number(r.duration_days) || 1;
            const daysLeft = Math.max(0, Number(r.days_remaining) || 0);
            const progress = Math.min(
              100,
              Math.max(0, ((duration - daysLeft) / duration) * 100)
            );
            const isActive = r.status === 'active';

            const nextPayout = getNextPayout(r.last_credit_at, r.start_at);
            const nextPayoutText = formatNextPayout(nextPayout);

            // Circular progress ring math
            const radius = 34;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (progress / 100) * circumference;

            return (
              <div
                key={r.id}
                className={`relative overflow-hidden rounded-3xl border transition-all ${
                  isActive
                    ? 'bg-gradient-to-br from-[#1f1609] via-[#161210] to-[#0c0906] border-amber-400/35'
                    : 'bg-[#14110d] border-white/10 opacity-80'
                }`}
              >
                {/* Golden vertical accent bar */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                    isActive
                      ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600'
                      : 'bg-zinc-700'
                  }`}
                />

                {/* Ambient corner highlight */}
                <div className="absolute -top-12 -right-12 w-40 h-40 bg-amber-400/10 blur-2xl rounded-full pointer-events-none" />

                <div className="relative z-10 pl-5 pr-4 pt-4 pb-5">

                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <div className="text-[8px] font-black uppercase tracking-[0.22em] text-amber-400/90 mb-1">
                        Nuvita Biscuit Pass
                      </div>
                      <h3 className="font-black text-white text-lg leading-tight">
                        {r.product_name}
                      </h3>
                      <div className="text-[10px] text-zinc-500 font-medium mt-1 flex items-center gap-1.5">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        Started {new Date(r.start_at).toLocaleDateString()}
                      </div>
                    </div>

                    <div
                      className={`shrink-0 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${
                        isActive
                          ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                          : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {r.status}
                    </div>
                  </div>

                  {/* Bento metrics + circular ring */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="flex flex-col gap-2.5">
                      <div className="bg-black/50 border border-amber-400/20 rounded-2xl p-3">
                        <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                          Daily Yield
                        </div>
                        <div className="text-lg font-black text-amber-400 leading-none">
                          UGX {Number(r.daily_profit || 0).toLocaleString()}
                        </div>
                        <div className="text-[8px] text-zinc-500 font-bold mt-1 uppercase tracking-wider">
                          Every 24 hours
                        </div>
                      </div>

                      <div className="bg-black/50 border border-white/10 rounded-2xl p-3">
                        <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                          Total Earned
                        </div>
                        <div className="text-base font-black text-white leading-none">
                          UGX {Number(r.total_earned || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/50 border border-amber-400/20 rounded-2xl p-3 flex flex-col items-center justify-center">
                      <div className="relative w-[88px] h-[88px] flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
                          <circle
                            cx="44"
                            cy="44"
                            r={radius}
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="7"
                          />
                          <circle
                            cx="44"
                            cy="44"
                            r={radius}
                            fill="none"
                            stroke={isActive ? '#fbbf24' : '#52525b'}
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <div className="text-lg font-black text-white leading-none">
                            {Math.round(progress)}%
                          </div>
                          <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                            Done
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 text-center">
                        <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest">
                          Days Left
                        </div>
                        <div className="text-sm font-black text-amber-400 leading-none">
                          {daysLeft} / {duration}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Payout strip */}
                  <div className="flex items-center justify-between bg-black/45 border border-amber-400/15 rounded-2xl px-3.5 py-2.5 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-amber-400/15 border border-amber-400/25 flex items-center justify-center text-amber-400">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
                          Next Payout
                        </div>
                        <div className="text-[11px] font-black text-amber-300 leading-none mt-0.5">
                          {isActive ? nextPayoutText : 'Completed'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
                        Invested
                      </div>
                      <div className="text-[11px] font-black text-zinc-200 leading-none mt-0.5">
                        UGX {Number(r.price_paid || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Bottom progress bar */}
                  <div>
                    <div className="w-full h-2 rounded-full bg-black/60 overflow-hidden border border-white/5">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          isActive
                            ? 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                            : 'bg-zinc-600'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BottomNav />
    </main>
  );
}