'use client';

import { useEffect, useState } from 'react';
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
    totalCommission: 0, // 👈 Added this to separate commission from wallet balance
  });
  const [activeTab, setActiveTab] = useState(1);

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
            totalCommission: rewardsData.totalCommission || 0, // 👈 Expecting this from your API
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#050B14]">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
      </main>
    );
  }

  // 👈 Updated to Vaseline domain
  const referralLink = `https://vaseline.aurua.shop/register?ref=${user?.referral_code || ''}`;

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    alert('Copied!');
  }

  return (
    <main className="min-h-screen px-4 py-6 bg-[#050B14] text-zinc-100 animate-fade-in pb-24 selection:bg-blue-500/30">
      <div className="px-1 mb-8">
        <h1 className="text-3xl font-black text-white tracking-tight">Network Hub</h1>
        <p className="text-cyan-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">Build your downline & earn</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-[#0A1C3A] border border-blue-500/20 rounded-2xl p-4 text-center">
          <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Commission</div>
          {/* 👈 Now shows totalCommission instead of full wallet balance */}
          <div className="text-lg font-black text-cyan-400">UGX {Number(teamStats.totalCommission).toLocaleString()}</div>
        </div>
        <div className="bg-[#0A1C3A] border border-blue-500/20 rounded-2xl p-4 text-center">
          <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Team Size</div>
          <div className="text-lg font-black text-blue-300">{teamStats.teamSize} Users</div>
        </div>
      </div>

      <div className="bg-[#0A1C3A] border border-blue-500/20 rounded-2xl p-4 mb-6">
        <div className="mb-4">
          <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-widest">Code</label>
          <div className="flex gap-2">
            {/* 👈 Changed CADB to VASL */}
            <input readOnly value={user?.referral_code || 'VASL-XXXXX'} className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm font-bold tracking-widest" />
            <button onClick={() => copyToClipboard(user?.referral_code)} className="bg-gradient-to-r from-blue-600 to-blue-900 text-white font-bold px-4 rounded-xl text-xs active:scale-95 transition shadow-[0_0_15px_rgba(59,130,246,0.3)]">COPY</button>
          </div>
        </div>
        <div>
          <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-widest">Link</label>
          <div className="flex gap-2">
            <input readOnly value={referralLink} className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-zinc-400 text-xs truncate" />
            <button onClick={() => copyToClipboard(referralLink)} className="bg-zinc-800 text-white font-bold px-4 rounded-xl text-xs active:scale-95 transition border border-white/10">COPY</button>
          </div>
        </div>
      </div>

      <div className="flex bg-[#0A1C3A] p-1.5 rounded-2xl border border-blue-500/20 mb-6">
        <button onClick={() => setActiveTab(1)} className={`flex-1 py-2 rounded-xl text-center transition ${activeTab === 1 ? 'bg-gradient-to-r from-blue-600 to-blue-900 shadow-lg' : ''}`}>
          <div className={`text-[9px] font-bold uppercase ${activeTab === 1 ? 'text-white' : 'text-zinc-500'}`}>Level 1</div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 1 ? 'text-white' : 'text-cyan-400'}`}>26% ({teamStats.l1Count})</div>
        </button>
        <button onClick={() => setActiveTab(2)} className={`flex-1 py-2 rounded-xl text-center transition ${activeTab === 2 ? 'bg-gradient-to-r from-blue-600 to-blue-900 shadow-lg' : ''}`}>
          <div className={`text-[9px] font-bold uppercase ${activeTab === 2 ? 'text-white' : 'text-zinc-500'}`}>Level 2</div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 2 ? 'text-white' : 'text-cyan-400'}`}>3% ({teamStats.l2Count})</div>
        </button>
        <button onClick={() => setActiveTab(3)} className={`flex-1 py-2 rounded-xl text-center transition ${activeTab === 3 ? 'bg-gradient-to-r from-blue-600 to-blue-900 shadow-lg' : ''}`}>
          <div className={`text-[9px] font-bold uppercase ${activeTab === 3 ? 'text-white' : 'text-zinc-500'}`}>Level 3</div>
          <div className={`text-xs font-black mt-0.5 ${activeTab === 3 ? 'text-white' : 'text-cyan-400'}`}>2% ({teamStats.l3Count})</div>
        </button>
      </div>

      <div className="bg-[#0A1C3A] border border-blue-500/20 rounded-2xl p-6 text-center">
        <p className="text-zinc-400 text-sm mb-4">
          You have <strong className="text-white">
            {activeTab === 1 ? teamStats.l1Count : activeTab === 2 ? teamStats.l2Count : teamStats.l3Count}
          </strong> users in Level {activeTab}.
        </p>
        <button className="w-full border border-blue-500/30 bg-white/5 text-white font-bold py-3 rounded-xl text-sm active:scale-95 transition hover:bg-white/10">View Team &gt;</button>
      </div>
      
      <BottomNav />
    </main>
  );
}