'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type Deposit = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  gateway: string;
  status: string;
  reference: string;
  created_at: string;
  phone_used?: string | null;
  user: {
    name: string;
    phone: string;
    country: string;
  } | null;
};

type Filter = 'pending' | 'completed' | 'all';

export default function AdminDepositsPage() {
  const router = useRouter();
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);

  async function loadDeposits() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/deposits?status=${filter}&t=${Date.now()}`, { cache: 'no-store' });
      if (res.status === 401) { router.replace('/admin/login'); return; }
      const data = await res.json();
      setDeposits(data.deposits ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDeposits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleAction(id: string, action: 'approve' | 'reject') {
    const confirmMsg = action === 'approve'
      ? 'Approve this deposit and credit the user?'
      : 'Reject this deposit?';
    if (!window.confirm(confirmMsg)) return;

    setProcessingId(id);
    try {
      const res = await fetch('/api/admin/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ depositId: id, action }),
      });
      const data = await res.json();
      if (!res.ok) alert(data.error || 'Action failed');
      else {
        alert(`Deposit ${action === 'approve' ? 'approved' : 'rejected'} successfully.`);
        loadDeposits();
      }
    } catch {
      alert('Something went wrong');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-900 pb-24">
      <div className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/admin" className="text-slate-400 text-xl">←</Link>
          <h1 className="text-xl font-bold text-white">Deposits</h1>
        </div>
        <div className="flex bg-slate-900/50 p-1 rounded-xl">
          {(['pending', 'completed', 'all'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-2 text-xs font-bold capitalize rounded-lg transition ${
                filter === f ? 'bg-slate-700 text-white' : 'text-slate-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <div className="text-center text-slate-400 py-10">Loading...</div>
        ) : deposits.length === 0 ? (
          <div className="text-center text-slate-500 py-10 bg-slate-800 rounded-2xl border border-slate-700">
            No {filter} deposits found.
          </div>
        ) : (
          deposits.map((d) => {
            const isMtn = d.gateway === 'mtn_manual';
            const isPending = d.status === 'pending';
            return (
              <div key={d.id} className="bg-slate-800 border border-slate-700 rounded-2xl p-4">
                <div className="flex justify-between items-start mb-3 pb-3 border-b border-slate-700">
                  <div className="space-y-1.5">
                    <div>
                      <div className="text-[9px] text-slate-500 font-bold uppercase">User</div>
                      <div className="text-white font-bold text-sm">{d.user?.name || 'Unknown'}</div>
                      <div className="text-slate-400 text-xs">{d.user?.phone}</div>
                    </div>
                    {isMtn && (
                      <div>
                        <div className="text-[9px] text-slate-500 font-bold uppercase">Phone Used</div>
                        <div className="text-emerald-400 text-xs font-bold">{d.phone_used || '—'}</div>
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <span className={`text-[9px] px-2 py-0.5 rounded uppercase border ${
                        isMtn ? 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50' : 'bg-red-900/30 text-red-400 border-red-700/50'
                      }`}>
                        {isMtn ? 'MTN Manual' : 'Airtel Auto'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-white font-bold text-base">{d.currency} {Number(d.amount).toLocaleString()}</div>
                    {isMtn && (
                      <div className="mt-2 bg-black/40 border border-amber-500/30 rounded-lg px-2 py-1">
                        <div className="text-[8px] text-slate-400 font-bold uppercase">Transaction ID</div>
                        <div className="text-[11px] text-amber-300 font-black break-all">{d.reference}</div>
                      </div>
                    )}
                  </div>
                </div>

                {isPending ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAction(d.id, 'reject')}
                      disabled={processingId === d.id}
                      className="bg-red-500/20 text-red-400 font-bold py-2.5 rounded-xl text-xs"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleAction(d.id, 'approve')}
                      disabled={processingId === d.id}
                      className="bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs flex justify-center items-center gap-2"
                    >
                      {processingId === d.id ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Approve'}
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <span className={`text-xs font-bold uppercase ${
                      d.status === 'completed' ? 'text-emerald-500' : 'text-red-500'
                    }`}>
                      {d.status}
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}