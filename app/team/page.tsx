'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

export default function TeamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [teamStats, setTeamStats] = useState({
    teamSize: 0,
    l1Count: 0,
    l2Count: 0,
    l3Count: 0,
    totalCommission: 0,
  });
  const [activeTab, setActiveTab] = useState(1);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    async function load() {
      try {
        const meRes = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });
        if (meRes.status === 401) { router.replace('/login'); return; }
        const meData = await meRes.json();
        setUser(meData.user);

        const rewardsRes = await fetch('/api/rewards?t=' + Date.now(), { cache: 'no-store' });
        if (rewardsRes.ok) {
          const rewardsData = await rewardsRes.json();
          setTeamStats({
            teamSize: rewardsData.teamSize || 0,
            l1Count: rewardsData.l1Count || 0,
            l2Count: rewardsData.l2Count || 0,
            l3Count: rewardsData.l3Count || 0,
            totalCommission: rewardsData.totalCommission || 0,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#0a0705]">
        <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
      </main>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const referralLink = `${origin}/register?ref=${user?.referral_code || ''}`;

  async function copyToClipboard(text: string, field: 'code' | 'link') {
    if (!text) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedField(field);
      setToast(field === 'code' ? 'Referral code copied!' : 'Invite link copied!');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setToast(null);
        setCopiedField(null);
      }, 2200);
    } catch {
      setToast('Could not copy. Please copy manually.');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setToast(null), 2500);
    }
  }

  const levels = [
    { level: 1, rate: '20%', count: teamStats.l1Count },
    { level: 2, rate: '3%', count: teamStats.l2Count },
    { level: 3, rate: '2%', count: teamStats.l3Count },
  ];
  const activeLevel = levels.find((l) => l.level === activeTab) ?? levels[0];

  return (
    <main className="min-h-screen px-4 py-6 bg-[#0a0705] text-zinc-100 animate-fade-in pb-24 selection:bg-amber-400/30 relative">

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-4 right-4 z-[9999] flex justify-center pointer-events-none">
          <div className="bg-[#161210]/95 backdrop-blur-md border border-amber-400/50 text-amber-300 text-xs font-bold px-5 py-3 rounded-full shadow-[0_0_25px_rgba(251,191,36,0.25)] flex items-center gap-2 animate-fade-in">
            <span className="w-5 h-5 rounded-full bg-amber-400 text-black flex items-center justify-center text-[11px] font-black">✓</span>
            {toast}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="px-1 mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Network Hub</h1>
          <p className="text-amber-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">
            Build your downline &amp; earn
          </p>
        </div>
        <div className="w-10 h-10 rounded-2xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        </div>
      </div>

      {/* Hero Commission Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1c1508] via-[#120d06] to-[#0a0705] border border-amber-400/25 p-5 mb-6 shadow-[0_0_30px_rgba(251,191,36,0.08)]">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-amber-400/15 blur-3xl rounded-full" />
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/80 mb-1">
              Total Commission Earned
            </div>
            <div className="text-3xl font-black text-white tracking-tight">
              <span className="text-lg text-amber-400 mr-1">UGX</span>
              {Number(teamStats.totalCommission).toLocaleString()}
            </div>
          </div>
          <div className="text-right bg-black/50 border border-amber-400/20 rounded-2xl px-4 py-2.5">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Team Size</div>
            <div className="text-xl font-black text-amber-400 leading-tight">
              {teamStats.teamSize}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Level Detail Card (focal point) */}
      <div className="relative overflow-hidden bg-[#161210] border border-amber-400/20 rounded-3xl p-6 text-center mb-5 shadow-xl">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-amber-400/10 blur-3xl rounded-full pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-amber-400/10 border border-amber-400/25 text-amber-400 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-4">
            Level {activeTab} Network · {activeLevel.rate}
          </div>

          <div className="text-5xl font-black text-white mb-1">
            {activeLevel.count}
          </div>
          <p className="text-zinc-400 text-xs mb-6">
            active users in your Level {activeTab}
          </p>

          <button className="w-full bg-white/5 hover:bg-amber-400/10 border border-amber-400/30 text-white font-bold py-3.5 rounded-2xl text-xs uppercase tracking-widest active:scale-[0.98] transition flex items-center justify-center gap-2">
            View Team
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
      </div>

      {/* Level Selector Pills */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Commission Levels
          </h2>
          <span className="text-[10px] text-zinc-500 font-medium">Tap a level</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {levels.map((item) => {
            const isActive = activeTab === item.level;
            return (
              <button
                key={item.level}
                onClick={() => setActiveTab(item.level)}
                className={`relative overflow-hidden rounded-2xl px-2 py-3 text-center border transition-all ${
                  isActive
                    ? 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                    : 'bg-[#161210] border-amber-400/15 text-zinc-300 hover:border-amber-400/40'
                }`}
              >
                <div className={`text-[9px] font-black uppercase tracking-widest ${isActive ? 'text-black/70' : 'text-zinc-500'}`}>
                  Level {item.level}
                </div>
                <div className={`text-lg font-black mt-1 leading-none ${isActive ? 'text-black' : 'text-amber-400'}`}>
                  {item.rate}
                </div>
                <div className={`text-[10px] font-bold mt-1.5 ${isActive ? 'text-black/80' : 'text-zinc-400'}`}>
                  {item.count} {item.count === 1 ? 'user' : 'users'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Invite Code & Link Card */}
      <div className="bg-[#161210] border border-amber-400/20 rounded-3xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
              Your Invite Code
            </div>
            <div className="text-xl font-black text-white tracking-widest mt-0.5">
              {user?.referral_code || 'NUVITA-XXXXX'}
            </div>
          </div>
          <button
            onClick={() => copyToClipboard(user?.referral_code || '', 'code')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 transition ${
              copiedField === 'code'
                ? 'bg-amber-500 text-black'
                : 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-[0_0_15px_rgba(251,191,36,0.3)]'
            }`}
          >
            {copiedField === 'code' ? 'Copied ✓' : 'Copy Code'}
          </button>
        </div>

        <div className="h-px bg-amber-400/10 mb-4" />

        <div className="flex items-center gap-2">
          <div className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-zinc-400 text-[11px] truncate">
            {referralLink}
          </div>
          <button
            onClick={() => copyToClipboard(referralLink, 'link')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold active:scale-95 transition border ${
              copiedField === 'link'
                ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
            }`}
          >
            {copiedField === 'link' ? 'Copied ✓' : 'Copy Link'}
          </button>
        </div>
      </div>

      <BottomNav />
    </main>
  );
}