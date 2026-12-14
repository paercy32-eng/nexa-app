'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Deposit = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  gateway: string;
  status: string;
  reference: string;
  created_at: string;
  user?: {
    name: string;
    phone: string;
    country: string;
  } | null;
};

type Filter = 'all' | 'pending' | 'completed' | 'failed';

export default function AdminDepositsPage() {
  const router = useRouter();
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);

  async function loadDeposits(selectedFilter: Filter) {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/deposits?status=${selectedFilter}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const data = await res.json();
      setDeposits(data.deposits ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDeposits(filter);
  }, [filter]);

  async function handleAction(depositId: string, action: 'approve' | 'reject') {
    if (processingId) return;
    setProcessingId(depositId);

    try {
      const res = await fetch('/api/admin/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ depositId, action }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Action failed');
      } else {
        await loadDeposits(filter);
      }
    } catch (err) {
      alert('Network error. Please try again.');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B1120] text-white p-4 pb-20">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 pt-2">
        <button
          onClick={() => router.push('/admin')}
          className="text-zinc-400 hover:text-white text-xl transition"
        >
          ←
        </button>
        <h1 className="text-2xl font-bold tracking-tight">Deposits</h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex bg-[#161F33] p-1.5 rounded-2xl border border-white/5 mb-6">
        {([
          { k: 'all', label: 'All' },
          { k: 'pending', label: 'Pending' },
          { k: 'completed', label: 'Completed' },
          { k: 'failed', label: 'Failed' },
        ] as const).map((tab) => (
          <button
            key={tab.k}
            onClick={() => setFilter(tab.k)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
              filter === tab.k
                ? 'bg-[#26334D] text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Deposits List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      ) : deposits.length === 0 ? (
        <div className="text-center py-20 text-zinc-500 text-sm">
          No deposits found.
        </div>
      ) : (
        <div className="space-y-4">
          {deposits.map((d) => {
            const isCompleted = d.status === 'completed';
            const isFailed = d.status === 'failed';
            const isPending = d.status === 'pending';
            const isPesajet = d.gateway?.toLowerCase().includes('pesajet');

            return (
              <div
                key={d.id}
                className="bg-[#131C2E] border border-white/10 rounded-2xl p-4 shadow-lg"
              >
                {/* Top Row */}
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="font-bold text-white text-base">
                      {d.user?.name || 'Unknown User'}
                    </div>
                    <div className="text-zinc-400 text-xs mt-0.5">
                      {d.user?.phone || 'No phone'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-emerald-400 font-black text-lg">
                      {d.currency || 'UGX'} {Number(d.amount).toLocaleString()}
                    </div>
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                        isCompleted
                          ? 'text-emerald-400'
                          : isFailed
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {d.status}
                    </div>
                  </div>
                </div>

                {/* Badges Row */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#1E293B] border border-white/10 text-zinc-300 text-[10px] font-bold uppercase">
                    {d.user?.country || 'UG'}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                      isPesajet
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                    }`}
                  >
                    {d.gateway || 'MANUAL'}
                  </span>
                </div>

                <div className="h-px bg-white/5 mb-3" />

                {/* Bottom Row */}
                <div className="flex justify-between items-center text-xs">
                  <div className="bg-[#0B1120] border border-white/5 px-3 py-1.5 rounded-lg text-zinc-300 font-mono text-[11px]">
                    Ref: {d.reference || '—'}
                  </div>
                  <div className="text-zinc-500 text-[11px]">
                    {new Date(d.created_at).toLocaleString()}
                  </div>
                </div>

                {/* Approve / Reject Buttons for Pending */}
                {isPending && (
                  <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/5">
                    <button
                      onClick={() => handleAction(d.id, 'approve')}
                      disabled={processingId === d.id}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition disabled:opacity-50"
                    >
                      {processingId === d.id ? 'Processing...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => handleAction(d.id, 'reject')}
                      disabled={processingId === d.id}
                      className="bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}