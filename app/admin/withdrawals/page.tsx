'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type Withdrawal = {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  gateway: string;
  status: string;
  recipient_phone: string;
  recipient_name: string;
  created_at: string;
  meta?: {
    requested_amount?: number;
    fee_amount?: number;
    fee_percent?: number;
    net_amount?: number;
    reference?: string;
  } | null;
  user: {
    name: string;
    phone: string;
    country: string;
  } | null;
};

type Filter = 'pending' | 'completed' | 'all';

export default function AdminWithdrawalsPage() {
  const router = useRouter();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadWithdrawals() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/withdrawals?status=${filter}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const data = await res.json();
      setWithdrawals(data.withdrawals ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWithdrawals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function copyPhone(id: string, phone: string) {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {}
  }

  async function handleAction(wd: Withdrawal, action: 'approve' | 'reject') {
    const meta = wd.meta || {};
    const requested =
      meta.requested_amount !== undefined ? Number(meta.requested_amount) : Number(wd.amount);
    const net =
      meta.net_amount !== undefined
        ? Number(meta.net_amount)
        : meta.requested_amount !== undefined
        ? Number(wd.amount)
        : Math.round(requested * 0.8);

    const confirmMsg =
      action === 'approve'
        ? `Confirm you have MANUALLY sent ${wd.currency} ${net.toLocaleString()} to ${wd.recipient_name} (${wd.recipient_phone}).\n\nThe withdrawal will be marked Completed.`
        : `Reject this withdrawal and refund ${wd.currency} ${requested.toLocaleString()} to the user's balance?`;

    if (!window.confirm(confirmMsg)) return;

    setProcessingId(wd.id);
    try {
      const res = await fetch('/api/admin/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalId: wd.id, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Action failed');
      } else {
        alert(`Withdrawal ${action === 'approve' ? 'marked Completed' : 'rejected & refunded'}.`);
        loadWithdrawals();
      }
    } catch {
      alert('Something went wrong');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-900 pb-24">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/admin" className="text-slate-400 text-xl active:scale-95 transition">←</Link>
          <h1 className="text-xl font-bold text-white">Withdrawals</h1>
        </div>

        <div className="flex bg-slate-900/50 p-1 rounded-xl">
          {(['pending', 'completed', 'all'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-2 text-xs font-bold capitalize rounded-lg transition ${
                filter === f ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Manual notice */}
      <div className="mx-4 mt-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 text-[11px] text-amber-200 leading-relaxed">
        <b>Manual payouts:</b> Send the mobile money yourself, then tap <b>Approve</b> to mark
        the withdrawal Completed. Tap <b>Reject</b> to refund the user.
      </div>

      {/* List */}
      <div className="p-4 space-y-3">
        {loading ? (
          <div className="text-center text-slate-400 py-10">Loading...</div>
        ) : withdrawals.length === 0 ? (
          <div className="text-center text-slate-500 py-10 bg-slate-800 rounded-2xl border border-slate-700">
            No {filter} withdrawals found.
          </div>
        ) : (
          withdrawals.map((wd) => {
            const meta = wd.meta || {};
            const requested =
              meta.requested_amount !== undefined
                ? Number(meta.requested_amount)
                : Number(wd.amount);
            const fee =
              meta.fee_amount !== undefined
                ? Number(meta.fee_amount)
                : Math.round(requested * 0.2);
            const net =
              meta.net_amount !== undefined
                ? Number(meta.net_amount)
                : meta.requested_amount !== undefined
                ? Number(wd.amount)
                : Math.round(requested * 0.8);
            const feePercent = meta.fee_percent ?? 20;
            const isPending = wd.status === 'pending';

            return (
              <div key={wd.id} className="bg-slate-800 border border-slate-700 rounded-2xl p-4">

                {/* Payout destination — the important bit for manual sending */}
                <div className="bg-black/40 border border-emerald-500/30 rounded-2xl p-3 mb-3">
                  <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-1">
                    Send Money To
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-emerald-400 font-black text-sm truncate">
                        {wd.recipient_name}
                      </div>
                      <div className="text-white font-bold text-base tracking-wider">
                        {wd.recipient_phone}
                      </div>
                    </div>
                    <button
                      onClick={() => copyPhone(wd.id, wd.recipient_phone)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase"
                    >
                      {copiedId === wd.id ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>

                  <div className="mt-3 pt-3 border-t border-white/10 flex items-baseline justify-between">
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Send Exactly
                    </div>
                    <div className="text-2xl font-black text-amber-400">
                      {wd.currency} {net.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* User + amounts */}
                <div className="flex justify-between items-start mb-3 pb-3 border-b border-slate-700">
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <div className="text-[9px] text-slate-500 font-bold uppercase">Account User</div>
                      <div className="text-white font-bold">{wd.user?.name || 'Unknown'}</div>
                      <div className="text-slate-400">{wd.user?.phone}</div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[9px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded uppercase border border-slate-600">
                        {wd.user?.country || 'N/A'}
                      </span>
                      {meta.reference && (
                        <span className="text-[9px] bg-slate-900/60 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                          {meta.reference}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">
                      Requested
                    </div>
                    <div className="text-white font-bold text-sm">
                      {wd.currency} {requested.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-red-400 mt-1">
                      Fee ({feePercent}%): {wd.currency} {fee.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {isPending ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAction(wd, 'reject')}
                      disabled={processingId === wd.id}
                      className="bg-red-500/20 text-red-400 font-bold py-2.5 rounded-xl text-xs active:scale-95 transition disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleAction(wd, 'approve')}
                      disabled={processingId === wd.id}
                      className="bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs active:scale-95 transition disabled:opacity-50 flex justify-center items-center gap-2"
                    >
                      {processingId === wd.id ? (
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        'Approve (Mark Sent)'
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <span
                      className={`text-xs font-bold uppercase ${
                        wd.status === 'completed'
                          ? 'text-emerald-500'
                          : wd.status === 'rejected'
                          ? 'text-red-500'
                          : 'text-slate-500'
                      }`}
                    >
                      {wd.status}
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