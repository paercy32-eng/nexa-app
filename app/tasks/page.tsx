'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';

// 👈 1. Define the 6 Milestone Tasks
const MILESTONES = [
  { id: 1, target: 300000, reward: 10000, title: 'Bronze Team' },
  { id: 2, target: 1000000, reward: 35000, title: 'Silver Team' },
  { id: 3, target: 3000000, reward: 120000, title: 'Gold Team' },
  { id: 4, target: 5000000, reward: 250000, title: 'Platinum Team' },
  { id: 5, target: 10000000, reward: 600000, title: 'Diamond Team' },
  { id: 6, target: 20000000, reward: 1500000, title: 'Legendary Team' },
];

export default function TasksPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  
  // State to hold the user's current stats
  const [teamStats, setTeamStats] = useState({
    teamSize: 0,
    teamInvestment: 0,
  });

  useEffect(() => {
    async function load() {
      try {
        // 👈 This API needs to return teamSize and teamInvestment
        // We are using the rewards API you mentioned earlier
        const res = await fetch('/api/rewards?t=' + Date.now(), { cache: 'no-store' });
        if (res.status === 401) { router.replace('/login'); return; }
        
        if (res.ok) {
          const data = await res.json();
          setTeamStats({
            teamSize: data.teamSize || 0,
            teamInvestment: data.teamInvestment || 0, // 👈 Make sure your API returns this!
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
        {MILESTONES.map((task) => {
          // Calculate progress percentage (capped at 100%)
          const progress = Math.min((teamStats.teamInvestment / task.target) * 100, 100);
          const isUnlocked = teamStats.teamInvestment >= task.target;

          return (
            <div key={task.id} className={`relative overflow-hidden bg-[#0A1C3A] border rounded-2xl p-5 transition-all ${isUnlocked ? 'border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.15)]' : 'border-blue-500/20'}`}>
              
              {/* Card Header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-white font-bold text-sm">{task.title}</h3>
                  <p className="text-[10px] text-zinc-400 mt-1">Target: UGX {task.target.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Reward</div>
                  <div className="text-sm font-black text-amber-400">UGX {task.reward.toLocaleString()}</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-[10px] font-bold mb-1.5">
                  <span className={isUnlocked ? 'text-cyan-400' : 'text-zinc-500'}>
                    {Math.round(progress)}% Complete
                  </span>
                  {isUnlocked && <span className="text-emerald-400">Unlocked!</span>}
                </div>
                <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden border border-white/5">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${isUnlocked ? 'bg-gradient-to-r from-cyan-400 to-blue-500' : 'bg-gradient-to-r from-blue-600 to-blue-400'}`} 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
              </div>

              {/* Action Button */}
              <button 
                disabled={!isUnlocked}
                className={`w-full py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${
                  isUnlocked 
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg active:scale-95' 
                    : 'bg-black/30 text-zinc-500 cursor-not-allowed border border-white/5'
                }`}
              >
                {isUnlocked ? 'Claim Reward' : 'Locked'}
              </button>
            </div>
          );
        })}
      </div>

      <BottomNav />
    </main>
  );
}