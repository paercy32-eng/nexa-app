'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { convertFromUGX } from '@/lib/currency';
import BottomNav from '@/components/BottomNav';

type Me = {
  id: string; name: string; phone: string; balance: number; currency: string;
  total_deposited?: number; total_withdrawn?: number; bound_phone?: string; bound_name?: string;
};

const CS_TELEGRAM_LINK = 'https://t.me/roo000089ol';
const TG_CHANNEL_LINK = 'https://t.me/+-sly86QRLz5mOGU0';

function isWithinWithdrawHours(): boolean {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Kampala',
      hour: 'numeric',
      hour12: false,
    });
    const hour = parseInt(formatter.format(new Date()), 10);
    return hour >= 9 && hour < 17;
  } catch {
    const eatHour = (new Date().getUTCHours() + 3) % 24;
    return eatHour >= 9 && eatHour < 17;
  }
}

function normalizeUgPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('256')) return '+' + digits;
  if (digits.startsWith('0')) return '+256' + digits.slice(1);
  if (digits.length === 9) return '+256' + digits;
  return input;
}

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [showBindAccount, setShowBindAccount] = useState(false);
  const [bindPhone, setBindPhone] = useState('');
  const [bindName, setBindName] = useState('');
  const [bindLoading, setBindLoading] = useState(false);
  const [bindMsg, setBindMsg] = useState('');

  const [canCheckIn, setCanCheckIn] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState('');

  const [showRecharge, setShowRecharge] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showGiftCode, setShowGiftCode] = useState(false);

  const didInit = useRef(false);
  const redirecting = useRef(false);

  async function loadMe(showSpinner = false) {
    if (showSpinner) setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });

      if (res.status === 401 || res.status === 404) {
        if (!redirecting.current) {
          redirecting.current = true;
          await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
          window.location.replace('/login');
        }
        return;
      }

      if (!res.ok) throw new Error(`Failed to load profile (Status ${res.status})`);

      const data = await res.json();
      if (!data?.user) throw new Error('Invalid profile response.');

      setMe(data.user);
      setBindPhone(data.user.bound_phone || '');
      setBindName(data.user.bound_name || '');
    } catch (err: any) {
      console.error('Profile load error:', err);
      setLoadError(err?.message || 'Could not load your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function loadCheckinStatus() {
    try {
      const res = await fetch('/api/checkin?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCanCheckIn(data.canCheckIn === true);
      }
    } catch {}
  }

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    loadMe(true);
    loadCheckinStatus();

    const t = setTimeout(() => setLoading(false), 12000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCheckIn() {
    setCheckinLoading(true);
    setCheckinMsg('');
    try {
      const res = await fetch('/api/checkin', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setCheckinMsg(data.error || 'Check-in failed.');
      } else {
        setCheckinMsg(data.message || 'You earned your bonus!');
        setCanCheckIn(false);
        setMe((prev) => prev ? { ...prev, balance: data.newBalance } : prev);
      }
    } catch {
      setCheckinMsg('Something went wrong.');
    } finally {
      setCheckinLoading(false);
      setTimeout(() => setCheckinMsg(''), 4000);
    }
  }

  async function handleBindAccount(e: React.FormEvent) {
    e.preventDefault();
    setBindLoading(true);
    setBindMsg('');
    try {
      const res = await fetch('/api/user/bind-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: bindPhone, fullName: bindName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBindMsg(data.error || 'Failed to bind account.');
      } else {
        setBindMsg('Account bound successfully!');
        setTimeout(() => {
          setShowBindAccount(false);
          setBindMsg('');
          loadMe(false);
        }, 1200);
      }
    } catch {
      setBindMsg('Something went wrong.');
    } finally {
      setBindLoading(false);
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.replace('/login');
  }

  if (loading && !me) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0705] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Loading profile…</p>
      </div>
    );
  }

  if (loadError && !me) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0705] px-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mb-4 text-2xl">!</div>
        <h1 className="text-lg font-black text-white mb-1">Profile unavailable</h1>
        <p className="text-xs text-zinc-500 mb-6 max-w-xs">{loadError}</p>
        <button onClick={() => loadMe(true)} className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-black text-xs font-black uppercase tracking-widest">
          Try Again
        </button>
        <button onClick={logout} className="mt-3 text-[10px] text-zinc-500 font-bold uppercase tracking-widest underline">
          Log out
        </button>
      </div>
    );
  }

  if (!me) return null;

  const initial = (me.name || 'N').trim().charAt(0).toUpperCase();

  return (
    <main className="min-h-screen px-4 py-6 pb-24 bg-[#0a0705] text-zinc-100">

      {/* Header */}
      <div className="flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-400/30 flex items-center justify-center">
            <span className="text-black font-black text-xl">{initial}</span>
          </div>
          <div>
            <h1 className="text-lg font-black text-white leading-tight tracking-wider uppercase">
              {me.name || 'Nuvita User'}
            </h1>
            <p className="text-[10px] text-amber-400 font-bold tracking-[0.2em] uppercase">
              Nuvita · Premium Biscuits
            </p>
          </div>
        </div>
        <button onClick={logout} className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>

      {/* Balance Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1c1508] via-[#161210] to-[#0a0705] border border-amber-400/25 rounded-3xl p-6 mb-5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.12),transparent_55%)]" />
        <div className="relative z-10">
          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-1">Available Balance</div>
          <div className="text-4xl font-black text-white mb-5">
            <span className="text-lg text-amber-400 mr-1">{me.currency}</span>
            {Number(me.balance || 0).toLocaleString()}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-black/40 border border-amber-400/15 rounded-2xl p-3">
              <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Deposited</div>
              <div className="text-sm font-black text-amber-400">
                {me.currency} {Number(me.total_deposited || 0).toLocaleString()}
              </div>
            </div>
            <div className="bg-black/40 border border-white/5 rounded-2xl p-3">
              <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Withdrawn</div>
              <div className="text-sm font-black text-zinc-200">
                {me.currency} {Number(me.total_withdrawn || 0).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <button onClick={() => setShowRecharge(true)} className="bg-gradient-to-br from-amber-400 to-amber-500 text-black rounded-3xl p-4 text-left active:scale-[0.98] transition">
          <div className="w-10 h-10 rounded-2xl bg-black/20 flex items-center justify-center mb-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M12 5v14M19 12l-7 7-7-7" />
            </svg>
          </div>
          <div className="text-sm font-black uppercase tracking-widest">Deposit</div>
          <div className="text-[10px] font-bold opacity-70 mt-0.5">Add funds</div>
        </button>

        <button onClick={() => setShowWithdraw(true)} className="bg-[#161210] border border-amber-400/30 text-white rounded-3xl p-4 text-left active:scale-[0.98] transition">
          <div className="w-10 h-10 rounded-2xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400 mb-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </div>
          <div className="text-sm font-black uppercase tracking-widest">Withdraw</div>
          <div className="text-[10px] font-bold text-amber-400/70 mt-0.5">Cash out</div>
        </button>
      </div>

      {/* Secondary Links */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <a href={CS_TELEGRAM_LINK} target="_blank" rel="noopener noreferrer" className="bg-[#161210] border border-amber-400/15 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.98] transition">
          <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider text-white">Service</div>
            <div className="text-[9px] text-zinc-500 font-bold truncate">Customer Support Inbox</div>
          </div>
        </a>

        <a href={TG_CHANNEL_LINK} target="_blank" rel="noopener noreferrer" className="bg-[#161210] border border-amber-400/15 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.98] transition">
          <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider text-white">Channel</div>
            <div className="text-[9px] text-zinc-500 font-bold truncate">Updates &amp; news</div>
          </div>
        </a>
      </div>

      {/* Daily Check-in */}
      <div className="bg-[#161210] border border-amber-400/20 rounded-2xl p-4 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-bold text-white tracking-wide">Daily Check-in</div>
            <div className="text-[10px] text-zinc-500 font-medium mt-0.5">Claim free rewards</div>
          </div>
        </div>
        <button
          onClick={handleCheckIn}
          disabled={!canCheckIn || checkinLoading}
          className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${
            canCheckIn ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black' : 'bg-zinc-800 text-zinc-500 border border-white/5 cursor-not-allowed'
          }`}
        >
          {checkinLoading ? '...' : canCheckIn ? 'Check In' : 'Claimed'}
        </button>
      </div>

      {checkinMsg && (
        <div className="mb-4 text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-xl px-3 py-2 text-center">{checkinMsg}</div>
      )}

      {/* Menu */}
      <div className="space-y-2 mb-6">
        <button onClick={() => router.push('/history')} className="w-full bg-[#161210] border border-amber-400/15 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
          <div className="w-8 h-8 rounded-xl bg-amber-400/10 flex items-center justify-center text-amber-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="9" />
            </svg>
          </div>
          <span className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Transaction History</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <button onClick={() => setShowBindAccount(true)} className="w-full bg-[#161210] border border-amber-400/15 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
          <div className="w-8 h-8 rounded-xl bg-amber-400/10 flex items-center justify-center text-amber-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div className="text-left flex-1">
            <div className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Bind Account</div>
            <div className="text-[9px] text-zinc-500">{me.bound_phone ? me.bound_phone : 'Not bound'}</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <button onClick={() => setShowGiftCode(true)} className="w-full bg-[#161210] border border-amber-400/15 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
          <div className="w-8 h-8 rounded-xl bg-amber-400/10 flex items-center justify-center text-amber-400">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 12 20 22 4 22 4 12" /><rect x="2" y="7" width="20" height="5" /><line x1="12" y1="22" x2="12" y2="7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
            </svg>
          </div>
          <div className="text-left flex-1">
            <div className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Redeem Gift Code</div>
            <div className="text-[9px] text-zinc-500">Win up to 700 UGX</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Logout */}
      <button onClick={logout} className="w-full bg-red-500/5 border border-red-500/10 rounded-2xl p-4 flex items-center justify-center gap-2 active:scale-[0.98] transition">
        <div className="w-6 h-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </div>
        <div className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Log out</div>
      </button>

      {/* Bind Account Modal */}
      {showBindAccount && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 overflow-y-auto" onClick={() => setShowBindAccount(false)}>
          <div className="w-full max-w-sm bg-[#161210] border border-amber-400/30 rounded-2xl p-4 my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-lg font-black text-white">Bind Wallet</div>
                <div className="text-[9px] text-zinc-500 font-bold mt-0.5 uppercase tracking-wider">Secure your payouts</div>
              </div>
              <button onClick={() => setShowBindAccount(false)} className="text-zinc-500 text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleBindAccount} className="space-y-3">
              <div>
                <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Mobile Money Number</label>
                <input type="tel" value={bindPhone} onChange={(e) => setBindPhone(e.target.value)} placeholder="0700123456" className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-amber-400" required />
              </div>
              <div>
                <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Full Registered Name</label>
                <input type="text" value={bindName} onChange={(e) => setBindName(e.target.value)} placeholder="As registered on mobile money" className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-amber-400" required />
              </div>
              {bindMsg && <div className="text-amber-300 bg-amber-400/10 border border-amber-400/20 rounded-xl px-3 py-2 text-xs">{bindMsg}</div>}
              <button type="submit" className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs disabled:opacity-50" disabled={bindLoading}>
                {bindLoading ? 'Saving…' : 'Bind Account'}
              </button>
            </form>
            <button onClick={() => setShowBindAccount(false)} className="w-full mt-2 border border-white/10 text-zinc-400 font-bold py-3 rounded-xl text-xs bg-transparent">Cancel</button>
          </div>
        </div>
      )}

      {showGiftCode && (
        <GiftCodeModal onClose={() => setShowGiftCode(false)} onSuccess={async () => { await loadMe(false); setShowGiftCode(false); }} />
      )}

      {showRecharge && (
        <RechargeModal currency={me.currency || 'UGX'} onClose={() => setShowRecharge(false)} onSuccess={async () => { await loadMe(false); setShowRecharge(false); }} />
      )}

      {showWithdraw && (
        <WithdrawModal balance={me.balance ?? 0} currency={me.currency || 'UGX'} onClose={() => setShowWithdraw(false)} onSuccess={async () => { await loadMe(false); setShowWithdraw(false); }} />
      )}

      <BottomNav />
    </main>
  );
}

// GIFT CODE MODAL
function GiftCodeModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean, text: string } | null>(null);

  async function submit(e: any) {
    e.preventDefault();
    if (!code) return;
    setLoading(true); setMsg(null);
    try {
      const res = await fetch('/api/giftcodes/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) setMsg({ ok: false, text: data.error || 'Invalid code.' });
      else {
        setMsg({ ok: true, text: `🎉 Success! You received ${data.currency} ${data.amount.toLocaleString()}` });
        setTimeout(() => onSuccess(), 2500);
      }
    } catch { setMsg({ ok: false, text: 'Network error.' }); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85" onClick={onClose}>
      <div className="w-full max-w-xs bg-[#161210] border border-amber-400/30 rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <div className="text-lg font-black text-white flex items-center gap-2"><span className="text-amber-400">🎁</span> Gift Code</div>
          <button onClick={onClose} className="text-zinc-500 text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter gift code" className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-center text-white font-bold tracking-widest text-base uppercase" required />
          {msg && (
            <div className={`text-[10px] p-2 rounded-lg border text-center font-bold ${msg.ok ? 'bg-amber-400/10 border-amber-400/20 text-amber-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>{msg.text}</div>
          )}
          <button type="submit" disabled={loading || !!msg?.ok} className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs disabled:opacity-50">
            {loading ? 'Checking...' : 'Redeem Code'}
          </button>
        </form>
      </div>
    </div>
  );
}

// DEPOSIT MODAL — Airtel automatic / MTN manual *165*3#
function RechargeModal({ currency, onClose, onSuccess }: any) {
  const minDeposit = convertFromUGX(15000, currency);

  const [network, setNetwork] = useState<'airtel' | 'mtn' | null>(null);
  const [amount, setAmount] = useState(String(minDeposit));
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // Airtel
  const [sent, setSent] = useState(false);
  const [pollCount, setPollCount] = useState(0);

  // MTN
  const [mtnStep, setMtnStep] = useState<1 | 2 | 3>(1);
  const [txIdInput, setTxIdInput] = useState('');
  const [copiedMerchant, setCopiedMerchant] = useState(false);
  const [submittedRef, setSubmittedRef] = useState('');

  async function copyMerchant() {
    try {
      await navigator.clipboard.writeText('44867602');
      setCopiedMerchant(true);
      setTimeout(() => setCopiedMerchant(false), 1800);
    } catch {}
  }

  async function submitAirtel(e: any) {
    e.preventDefault();
    if (!phone) { setMsg('Please enter your Airtel phone number.'); return; }
    if (Number(amount) < minDeposit) { setMsg(`Minimum deposit is ${currency} ${minDeposit.toLocaleString()}.`); return; }

    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/deposits/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          phone: normalizeUgPhone(phone),
          method: 'airtel',
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Failed to start Airtel deposit.');
      else {
        setSent(true);
        startPolling(data.reference, data.transactionId);
      }
    } catch { setMsg('Something went wrong.'); } finally { setLoading(false); }
  }

  function startPolling(ref: string, transactionId: string) {
    let count = 0;
    const interval = setInterval(async () => {
      count++; setPollCount(count);
      if (count >= 40) { clearInterval(interval); onClose(); return; }
      try {
        const res = await fetch('/api/deposits/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: ref, transactionId }),
        });
        const data = await res.json();
        if (data.status === 'completed') { clearInterval(interval); onSuccess(); }
        else if (data.status === 'failed') {
          clearInterval(interval);
          setMsg('Payment failed or expired. Please try again.');
          setSent(false);
        }
      } catch {}
    }, 3000);
  }

  function goMtnStep2(e: any) {
    e.preventDefault();
    if (!phone) { setMsg('Enter the phone number used to pay.'); return; }
    if (Number(amount) < minDeposit) { setMsg(`Minimum deposit is ${currency} ${minDeposit.toLocaleString()}.`); return; }
    setMsg('');
    setMtnStep(2);
  }

  async function submitMtn(e: any) {
    e.preventDefault();
    const txId = txIdInput.trim();
    if (!txId) { setMsg('Transaction ID is required.'); return; }

    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/deposits/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          phone: normalizeUgPhone(phone),
          transactionId: txId,
          method: 'mtn',
        }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || 'Failed to submit deposit.');
      else {
        setSubmittedRef(data.reference || txId);
        setMtnStep(3);
      }
    } catch { setMsg('Something went wrong.'); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-sm bg-[#161210] border border-amber-400/30 rounded-2xl p-4 my-auto pb-5" onClick={(e) => e.stopPropagation()}>

        <div className="flex justify-between items-center mb-3">
          <div className="text-lg font-black text-white">
            {network === null ? 'Deposit Funds' : network === 'airtel' ? 'Airtel Money' : 'MTN MoMo Deposit'}
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white text-xl leading-none">×</button>
        </div>

        {/* NETWORK CHOICE */}
        {network === null && (
          <div className="space-y-3">
            <p className="text-[10px] text-zinc-400">
              Minimum deposit: <span className="text-amber-400 font-bold">{currency} {minDeposit.toLocaleString()}</span>
            </p>

            <button
              onClick={() => { setNetwork('airtel'); setMsg(''); }}
              className="w-full bg-[#0c0906] border border-amber-400/25 hover:border-amber-400/60 rounded-2xl p-3.5 flex items-center justify-between transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 font-black text-xs">
                  AIRTEL
                </div>
                <div className="text-left">
                  <div className="text-sm font-black text-white">Airtel Money</div>
                  <div className="text-[10px] text-zinc-400">Automatic PIN prompt · Instant credit</div>
                </div>
              </div>
              <span className="text-amber-400 text-lg">→</span>
            </button>

            <button
              onClick={() => { setNetwork('mtn'); setMtnStep(1); setMsg(''); }}
              className="w-full bg-[#0c0906] border border-amber-400/25 hover:border-amber-400/60 rounded-2xl p-3.5 flex items-center justify-between transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-400 font-black text-xs">
                  MTN
                </div>
                <div className="text-left">
                  <div className="text-sm font-black text-white">MTN MoMo</div>
                  <div className="text-[10px] text-zinc-400">Dial *165*3# · Admin approval 5–10 mins</div>
                </div>
              </div>
              <span className="text-amber-400 text-lg">→</span>
            </button>
          </div>
        )}

        {/* AIRTEL FLOW */}
        {network === 'airtel' && !sent && (
          <form onSubmit={submitAirtel} className="space-y-3">
            <button type="button" onClick={() => setNetwork(null)} className="text-[10px] text-zinc-400 underline">← Change method</button>

            <div>
              <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Amount ({currency})</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={minDeposit} className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm font-bold focus:outline-none focus:border-amber-400" required />
              <div className="text-[9px] text-zinc-500 mt-1">Minimum deposit: {currency} {minDeposit.toLocaleString()}</div>
            </div>

            <div className="bg-[#0a0705] border border-amber-400/30 rounded-xl p-3 text-[10px]">
              <div className="font-bold text-amber-400 uppercase tracking-wider">Airtel Money Deposit</div>
              <div className="text-zinc-300 mt-0.5">A PIN prompt will be sent automatically to your Airtel number.</div>
            </div>

            <div>
              <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Airtel Phone Number</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g., 0700123456" className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm" required />
            </div>

            {msg && <div className="text-red-400 text-[10px] bg-red-500/10 p-2 rounded-lg border border-red-500/20">{msg}</div>}

            <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs disabled:opacity-50">
              {loading ? 'Sending Request...' : 'Deposit Now'}
            </button>
          </form>
        )}

        {network === 'airtel' && sent && (
          <div className="text-center py-5">
            <div className="w-12 h-12 bg-amber-400/20 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-400">
                <rect x="5" y="2" width="14" height="20" rx="2" /><line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>
            <div className="text-base font-bold text-white mb-1">Check your phone</div>
            <div className="text-xs text-zinc-400 mb-3">Enter your Airtel PIN to complete the deposit.</div>
            <div className="text-[10px] text-amber-400 font-bold animate-pulse">Verifying payment... ({120 - pollCount * 3}s)</div>
          </div>
        )}

        {/* MTN FLOW */}
        {network === 'mtn' && mtnStep === 1 && (
          <form onSubmit={goMtnStep2} className="space-y-3">
            <button type="button" onClick={() => setNetwork(null)} className="text-[10px] text-zinc-400 underline">← Change method</button>

            <div className="bg-[#0c0906] border border-amber-400/30 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="text-[10px] font-black text-amber-400 uppercase tracking-wider">How to pay via MTN</div>
              <div className="text-zinc-200 font-bold">1. Dial <span className="text-amber-400">*165*3#</span></div>
              <div className="flex items-center justify-between bg-black/50 border border-white/10 rounded-xl px-3 py-2">
                <div>
                  <div className="text-[8px] text-zinc-500 uppercase font-bold">Merchant Code</div>
                  <div className="text-base font-black text-white tracking-wider">44867602</div>
                </div>
                <button type="button" onClick={copyMerchant} className="px-3 py-1.5 rounded-lg bg-amber-400 text-black text-[10px] font-black uppercase">
                  {copiedMerchant ? 'Copied ✓' : 'Copy'}
                </button>
              </div>
              <div className="text-zinc-300">2. Enter amount &amp; pay. Name: <span className="text-white font-bold">Nabirye Flavia</span></div>
            </div>

            <div>
              <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Amount Paid ({currency})</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={minDeposit} className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm font-bold" required />
              <div className="text-[9px] text-zinc-500 mt-1">Minimum deposit: {currency} {minDeposit.toLocaleString()}</div>
            </div>

            <div>
              <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Phone Number Used While Paying</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g., 0770123456" className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm" required />
            </div>

            {msg && <div className="text-red-400 text-[10px] bg-red-500/10 p-2 rounded-lg border border-red-500/20">{msg}</div>}

            <button type="submit" className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs">
              Next: Enter Transaction ID →
            </button>
          </form>
        )}

        {network === 'mtn' && mtnStep === 2 && (
          <form onSubmit={submitMtn} className="space-y-3">
            <div className="bg-amber-400/10 border border-amber-400/25 rounded-xl p-3 text-[10px] text-amber-200">
              <div className="font-black uppercase tracking-wider text-amber-400 mb-1">Note down</div>
              Approval will be done by admin in <b>5–10 minutes</b>. Enter the Transaction ID from your MTN confirmation SMS.
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                <div className="text-zinc-500 font-bold uppercase">Amount</div>
                <div className="text-amber-400 font-black">{currency} {Number(amount).toLocaleString()}</div>
              </div>
              <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                <div className="text-zinc-500 font-bold uppercase">Phone Used</div>
                <div className="text-white font-bold truncate">{phone}</div>
              </div>
            </div>

            <div>
              <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">MTN Transaction ID</label>
              <input
                type="text"
                value={txIdInput}
                onChange={(e) => setTxIdInput(e.target.value)}
                placeholder="Enter Transaction ID"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-center text-white font-bold tracking-wider text-sm uppercase"
                required
              />
            </div>

            {msg && <div className="text-red-400 text-[10px] bg-red-500/10 p-2 rounded-lg border border-red-500/20">{msg}</div>}

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMtnStep(1)} className="border border-white/10 text-zinc-300 font-bold py-3 rounded-xl text-xs">Back</button>
              <button type="submit" disabled={loading || !txIdInput.trim()} className="bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs disabled:opacity-40">
                {loading ? 'Submitting...' : 'Submit Deposit'}
              </button>
            </div>
          </form>
        )}

        {network === 'mtn' && mtnStep === 3 && (
          <div className="text-center py-5 space-y-2">
            <div className="w-12 h-12 bg-amber-400/20 rounded-full flex items-center justify-center mx-auto text-amber-400 text-2xl">✓</div>
            <div className="text-base font-black text-white">Deposit Submitted!</div>
            <div className="text-[10px] text-zinc-400">Transaction ID</div>
            <div className="text-xs font-black text-amber-300 break-all bg-black/50 border border-amber-400/25 rounded-xl px-3 py-2">{submittedRef}</div>
            <p className="text-[11px] text-zinc-400">Approval will be done by admin in <b>5–10 minutes</b>. Your balance will be credited once approved.</p>
            <button onClick={onClose} className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs mt-2">Done</button>
          </div>
        )}

      </div>
    </div>
  );
}

// WITHDRAW MODAL
function WithdrawModal({ balance, currency, onClose, onSuccess }: any) {
  const minWithdraw = convertFromUGX(5000, currency);
  const [amount, setAmount] = useState(String(minWithdraw));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const numAmount = Number(amount) || 0;
  const fee = Math.round(numAmount * 0.20);
  const net = Math.round(numAmount * 0.80);
  const withinHours = isWithinWithdrawHours();

  async function submit(e: any) {
    e.preventDefault();
    if (!withinHours) { setMsg('Withdrawals are only available between 9:00 AM and 5:00 PM (EAT).'); return; }
    if (numAmount < minWithdraw) { setMsg(`Minimum withdrawal is ${currency} ${minWithdraw.toLocaleString()}.`); return; }
    if (numAmount > Number(balance)) { setMsg('Insufficient balance.'); return; }

    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/withdrawals/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error);
      else {
        setMsg('Withdrawal submitted! Funds will be sent to your mobile money shortly.');
        setTimeout(() => onSuccess(), 2000);
      }
    } catch { setMsg('Something went wrong.'); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-sm bg-[#161210] border border-amber-400/30 rounded-2xl p-4 my-auto pb-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <div>
            <div className="text-lg font-black text-white">Withdraw</div>
            <div className="text-[9px] text-zinc-500 font-bold mt-0.5 uppercase tracking-wider">Available: {currency} {Number(balance).toLocaleString()}</div>
          </div>
          <button onClick={onClose} className="text-zinc-500 text-xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div className="bg-amber-400/10 border border-amber-400/20 rounded-xl p-2.5 text-[9px] text-amber-300 text-center font-medium">
            Automated Payout · Available 9:00 AM – 5:00 PM (EAT)
          </div>
          {!withinHours && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-2.5 text-[10px] text-red-300 text-center font-bold">
              Withdrawals are closed right now. Please come back between 9:00 AM and 5:00 PM (EAT).
            </div>
          )}
          <div>
            <label className="block text-[9px] text-zinc-500 font-bold mb-1 uppercase tracking-wider">Amount ({currency})</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={minWithdraw} className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm font-bold" required />
            <div className="text-[9px] text-zinc-500 mt-1">Minimum withdraw: {currency} {minWithdraw.toLocaleString()}</div>
          </div>
          {numAmount > 0 && (
            <div className="bg-black/40 border border-white/5 rounded-xl p-2.5 text-[10px] space-y-1.5">
              <div className="flex justify-between text-zinc-400"><span>Request Amount</span><span className="font-semibold text-white">{currency} {numAmount.toLocaleString()}</span></div>
              <div className="flex justify-between text-zinc-400"><span>Fee (20%)</span><span className="font-semibold text-red-400">-{currency} {fee.toLocaleString()}</span></div>
              <div className="flex justify-between border-t border-white/10 pt-1.5 mt-1.5"><span className="text-white font-bold">You Receive</span><span className="font-black text-amber-400">{currency} {net.toLocaleString()}</span></div>
            </div>
          )}
          {msg && <div className="text-red-400 text-[10px] bg-red-500/10 p-2 rounded-lg border border-red-500/20">{msg}</div>}
          <button type="submit" disabled={loading || !withinHours} className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-bold py-3 rounded-xl text-xs disabled:opacity-40">
            {loading ? 'Submitting...' : withinHours ? 'Confirm Withdrawal' : 'Withdrawals Closed'}
          </button>
        </form>
      </div>
    </div>
  );
}