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

  // 👈 Custom toast instead of ugly browser alert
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
      <main className="min-h-screen flex items-center justify-center bg-[#050505]">
        <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
      </main>
    );
  }

  // 👈 SPIRO SUBDOMAIN LINK
  const referralLink = `https://spiro.frangrance.site/register?ref=${user?.referral_code || ''}`;

  async function copyToClipboard(text: string, field: 'code' | 'link') {
    if (!text) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for mobile webviews / older browsers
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

  return (
    <main className="min-h-screen px-4 py-6 bg-[#050505] text-zinc-100 animate-fade-in pb-24 selection:bg-lime-400/30 relative">

      {/* 👈 Sleek Copied Toast */}
      {toast && (
        <div className="fixed top-4 left-4 right-4 z-[9999] flex justify-center pointer-events-none">
          <div className="bg-[#111411]/95 backdrop-blur-md border border-lime-400/50 text-lime-300 text-xs font-bold px-5 py-3 rounded-full shadow-[0_0_25px_rgba(163,230,53,0.25)] flex items-center gap-2 animate-fade-in">
            <span className="w-5 h-5 rounded-full bg-lime-400 text-black flex items-center justify-center text-[11px] font-black">
              ✓
            </span>
            {toast}
          </div>
        </div>
      )}

      <div className="px-1 mb-8">
        <h1 className="text-3xl font-black text-white tracking-tight">Network Hub</h1>
        <p className="text-lime-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">
          Build your downline &amp; earn
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-[#111411] border border-lime-400/20 rounded-2xl p-4 text-center">
          <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Commission</div>
          <div className="text-lg font-black text-lime-400">
            UGX {Number(teamStats.totalCommission).toLocaleString()}
          </div>
        </div>
        <div className="bg-[#111411] border border-lime-400/20 rounded-2xl p-4 text-center">
          <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Team Size</div>
          <div className="text-lg font-black text-white">{teamStats.teamSize} Users</div>
        </div>
      </div>

      <div className="bg-[#111411] border border-lime-400/20 rounded-2xl p-4 mb-6">
        <div className="mb-4">
          <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-widest">Code</label>
          <div className="flex gap-2">
            <input
              readOnly
              value={user?.referral_code || 'SPIRO-XXXXX'}
              className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm font-bold tracking-widest"
            />
            <button
              onClick={() => copyToClipboard(user?.referral_code || '', 'code')}
              className={`font-black px-4 rounded-xl text-xs active:scale-95 transition min-w-[74px] ${
                copiedField === 'code'
                  ? 'bg-lime-500 text-black'
                  : 'bg-gradient-to-r from-lime-400 to-lime-500 text-black shadow-[0_0_15px_rgba(163,230,53,0.3)]'
              }`}
            >
              {copiedField === 'code' ? 'COPIED ✓' : 'COPY'}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-widest">Link</label>
          <div className="flex gap-2">
            <input
              readOnly
              value={referralLink}
              className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-zinc-400 text-xs truncate"
            />
            <button
              onClick={() => copyToClipboard(referralLink, 'link')}
              className={`font-bold px-4 rounded-xl text-xs active:scale-95 transition border min-w-[74px] ${
                copiedField === 'link'
                  ? 'bg-lime-400/20 border-lime-400/50 text-lime-300'
                  : 'bg-zinc-800 text-white border-white/10'
              }`}
            >
              {copiedField === 'link' ? 'COPIED ✓' : 'COPY'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex bg-[#111411] p-1.5 rounded-2xl border border-lime-400/20 mb-6">
        <button
          onClick={() => setActiveTab(1)}
          className={`flex-1 py-2 rounded-xl text-center transition ${
            activeTab === 1 ? 'bg-gradient-to-r from-lime-400 to-lime-500 shadow-lg' : ''
          }`}
        >
          <div className={`text-[9px] font-bold uppercase ${activeTab === 1 ? 'text-black' : 'text-zinc-500'}`}>
            Level 1
          </div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 1 ? 'text-black' : 'text-lime-400'}`}>
            20% ({teamStats.l1Count})
          </div>
        </button>
        <button
          onClick={() => setActiveTab(2)}
          className={`flex-1 py-2 rounded-xl text-center transition ${
            activeTab === 2 ? 'bg-gradient-to-r from-lime-400 to-lime-500 shadow-lg' : ''
          }`}
        >
          <div className={`text-[9px] font-bold uppercase ${activeTab === 2 ? 'text-black' : 'text-zinc-500'}`}>
            Level 2
          </div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 2 ? 'text-black' : 'text-lime-400'}`}>
            3% ({teamStats.l2Count})
          </div>
        </button>
        <button
          onClick={() => setActiveTab(3)}
          className={`flex-1 py-2 rounded-xl text-center transition ${
            activeTab === 3 ? 'bg-gradient-to-r from-lime-400 to-lime-500 shadow-lg' : ''
          }`}
        >
          <div className={`text-[9px] font-bold uppercase ${activeTab === 3 ? 'text-black' : 'text-zinc-500'}`}>
            Level 3
          </div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 3 ? 'text-black' : 'text-lime-400'}`}>
            2% ({teamStats.l3Count})
          </div>
        </button>
      </div>

      <div className="bg-[#111411] border border-lime-400/20 rounded-2xl p-6 text-center">
        <p className="text-zinc-400 text-sm mb-4">
          You have{' '}
          <strong className="text-white">
            {activeTab === 1
              ? teamStats.l1Count
              : activeTab === 2
              ? teamStats.l2Count
              : teamStats.l3Count}
          </strong>{' '}
          users in Level {activeTab}.
        </p>
        <button className="w-full border border-lime-400/30 bg-white/5 text-white font-bold py-3 rounded-xl text-sm active:scale-95 transition hover:bg-white/10">
          View Team &gt;
        </button>
      </div>

      <BottomNav />
    </main>
  );
}