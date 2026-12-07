'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

type Tier = {
  target: number;
  reward: number;
  isTargetHit: boolean;
  isClaimed: boolean;
};

export default function TasksPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [teamStats, setTeamStats] = useState({ teamSize: 0, teamInvestment: 0 });
  const [claimingTarget, setClaimingTarget] = useState<number | null>(null);

  async function loadData() {
    try {
      const res = await fetch('/api/rewards?t=' + Date.now(), { cache: 'no-store' });
      if (res.status === 401) { router.replace('/login'); return; }
      
      if (res.ok) {
        const data = await res.json();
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
        await loadData(); // Refresh the list to show it as claimed
      }
    } catch (err) {
      alert('Network error. Please try again.');
    } finally {
      setClaimingTarget(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#050B14]">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 bg-[#050B14] text-zinc-100 animate-fade-in pb-24 selection:bg-blue-500/30">
      
      {/* Header */}
      <div className="px-1 mb-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Team Rewards</h1>
        <p className="text-cyan-400 font-bold text-[10px] mt-1 tracking-[0.2em] uppercase">Earn Milestone Prizes</p>
      </div>

      {/* Stats Bar */}
      <div className="flex bg-[#0A1C3A] border border-blue-500/20 rounded-2xl p-4 mb-8 shadow-lg">
        <div className="flex-1 text-center border-r border-blue-500/20">
          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Team Investment</div>
          <div className="text-lg font-black text-cyan-400">UGX {Number(teamStats.teamInvestment).toLocaleString()}</div>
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
            <div key={tier.target} className={`relative overflow-hidden bg-[#0A1C3A] border rounded-2xl p-5 transition-all ${tier.isClaimed ? 'border-emerald-500/30' : tier.isTargetHit ? 'border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.15)]' : 'border-blue-500/20'}`}>
              
              {/* Card Header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-white font-bold text-sm">Milestone {index + 1}</h3>
                  <p className="text-[10px] text-zinc-400 mt-1">Target: UGX {tier.target.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Reward</div>
                  <div className="text-sm font-black text-amber-400">UGX {tier.reward.toLocaleString()}</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-[10px] font-bold mb-1.5">
                  <span className={tier.isTargetHit ? 'text-cyan-400' : 'text-zinc-500'}>
                    {Math.round(progress)}% Complete
                  </span>
                  {tier.isTargetHit && !tier.isClaimed && <span className="text-emerald-400">Ready to Claim!</span>}
                  {tier.isClaimed && <span className="text-emerald-400">Claimed ✓</span>}
                </div>
                <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden border border-white/5">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${tier.isClaimed ? 'bg-emerald-500' : tier.isTargetHit ? 'bg-gradient-to-r from-cyan-400 to-blue-500' : 'bg-gradient-to-r from-blue-600 to-blue-400'}`} 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
              </div>

              {/* Action Button */}
              <button 
                onClick={() => handleClaim(tier.target)}
                disabled={!tier.isTargetHit || tier.isClaimed || isClaiming}
                className={`w-full py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  tier.isClaimed 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default'
                    : tier.isTargetHit 
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg active:scale-95' 
                      : 'bg-black/30 text-zinc-500 cursor-not-allowed border border-white/5'
                }`}
              >
                {isClaiming ? (
                  <span className="w-3 h-3 rounded-full border-2 border-white/40 border-t-white animate-spin" />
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