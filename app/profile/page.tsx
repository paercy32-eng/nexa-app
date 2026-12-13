'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { convertFromUGX } from '@/lib/currency';
import BottomNav from '@/components/BottomNav';

type Me = {
  id: string; name: string; phone: string; balance: number; currency: string;
  total_deposited?: number; total_withdrawn?: number; bound_phone?: string; bound_name?: string;
};

// UPDATED TELEGRAM LINKS
const CS_TELEGRAM_LINK = 'https://t.me/gaz78909'; 
const TG_CHANNEL_LINK = 'https://t.me/+-3HnZ0iYn58wMWQ0';

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  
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

  async function loadMe() {
    const res = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });
    if (res.status === 401) { router.replace('/login'); return; }
    const data = await res.json();
    setMe(data.user);
    setBindPhone(data.user.bound_phone || '');
    setBindName(data.user.bound_name || '');
    setLoading(false);
  }

  async function loadCheckinStatus() {
    try {
      const res = await fetch('/api/checkin?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) { const data = await res.json(); setCanCheckIn(data.canCheckIn === true); }
    } catch {}
  }

  useEffect(() => { loadMe(); loadCheckinStatus(); }, [router]);

  async function handleCheckIn() {
    setCheckinLoading(true);
    setCheckinMsg('');
    try {
      const res = await fetch('/api/checkin', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { setCheckinMsg(data.error || 'Check-in failed.'); } else {
        setCheckinMsg(data.message || 'You earned your bonus!');
        setCanCheckIn(false);
        setMe((prev) => prev ? { ...prev, balance: data.newBalance } : prev);
      }
    } catch { setCheckinMsg('Something went wrong.'); } finally {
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
      if (!res.ok) { setBindMsg(data.error || 'Failed to bind account.'); } else {
        setBindMsg('Account bound successfully!');
        setTimeout(() => { setShowBindAccount(false); setBindMsg(''); loadMe(); }, 1500);
      }
    } catch { setBindMsg('Something went wrong.'); } finally { setBindLoading(false); }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09120F]">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen px-4 py-6 animate-fade-in pb-24 bg-[#09120F] text-zinc-100 selection:bg-emerald-500/30">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-8 px-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white border border-emerald-500/30 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.5)] flex items-center justify-center overflow-hidden p-1">
            <img 
              src="/file_00000000cd60820892c335efa3f0f17e.png" 
              alt="GAZ Uganda Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-black text-white leading-tight tracking-widest uppercase">GAZ</h1>
            <p className="text-[9px] text-amber-400 font-bold tracking-[0.2em] uppercase">Uganda</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Signed In</div>
          <div className="text-sm font-bold text-zinc-200">{me?.name}</div>
        </div>
      </div>

      {/* Balance Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900/40 via-[#11241E] to-[#09120F] border border-emerald-500/20 rounded-3xl p-6 mb-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/10 blur-3xl rounded-full"></div>
        <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-1">Available Balance</div>
        <div className="text-4xl font-black text-white mb-6">
          <span className="text-lg text-amber-400 mr-1">{me?.currency}</span>
          {Number(me?.balance || 0).toLocaleString()}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3">
            <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Deposited</div>
            <div className="text-sm font-bold text-emerald-400">{me?.currency} {Number(me?.total_deposited || 0).toLocaleString()}</div>
          </div>
          <div className="bg-black/40 border border-white/5 rounded-2xl p-3">
            <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Withdrawn</div>
            <div className="text-sm font-bold text-teal-400">{me?.currency} {Number(me?.total_withdrawn || 0).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* 4 Action Icons */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <button onClick={() => setShowRecharge(true)} className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 group-active:scale-95 transition shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
          </div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider group-hover:text-emerald-400 transition">Deposit</span>
        </button>
        <button onClick={() => setShowWithdraw(true)} className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:bg-amber-500/20 group-active:scale-95 transition shadow-[0_0_15px_rgba(245,158,11,0.1)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
          </div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider group-hover:text-amber-400 transition">Withdraw</span>
        </button>
        
        <a href={CS_TELEGRAM_LINK} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 group-hover:bg-teal-500/20 group-active:scale-95 transition shadow-[0_0_15px_rgba(20,184,166,0.1)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          </div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider group-hover:text-teal-400 transition">Service</span>
        </a>
        
        <a href={TG_CHANNEL_LINK} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 group-active:scale-95 transition shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
            </svg>
          </div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider group-hover:text-emerald-400 transition">Channel</span>
        </a>
      </div>

      {/* Daily Check-in */}
      <div className="bg-[#11241E] border border-emerald-500/20 rounded-2xl p-4 mb-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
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
            canCheckIn ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-zinc-800 text-zinc-500 border border-white/5 cursor-not-allowed'
          }`}
        >
          {checkinLoading ? '...' : canCheckIn ? 'Check In' : 'Claimed'}
        </button>
      </div>

      {checkinMsg && (
        <div className="mb-4 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2 text-center">{checkinMsg}</div>
      )}

      {/* Compact Quick Actions */}
      <div className="space-y-2 mb-6">
        <button onClick={() => router.push('/history')} className="w-full bg-[#11241E] border border-emerald-500/20 rounded-2xl p-3 flex items-center gap-3 active:scale-[0.99] transition hover:bg-white/5 group">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8v4l3 3"></path><circle cx="12" cy="12" r="9"></circle></svg></div>
          <span className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Transaction History</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto group-hover:text-white transition"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>

        <button onClick={() => setShowBindAccount(true)} className="w-full bg-[#11241E] border border-emerald-500/20 rounded-2xl p-3 flex items-center gap-3 active:scale-[0.99] transition hover:bg-white/5 group">
          <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg></div>
          <div className="text-left flex-1">
             <div className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Bind Account</div>
             <div className="text-[9px] text-zinc-500">{me?.bound_phone ? me.bound_phone : 'Not bound'}</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto group-hover:text-white transition"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>

        <button onClick={() => setShowGiftCode(true)} className="w-full bg-[#11241E] border border-emerald-500/20 rounded-2xl p-3 flex items-center gap-3 active:scale-[0.99] transition hover:bg-white/5 group">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg></div>
          <div className="text-left flex-1">
             <div className="text-xs font-bold text-zinc-300 tracking-wide uppercase">Redeem Gift Code</div>
             <div className="text-[9px] text-zinc-500">Win up to 700 UGX</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-auto group-hover:text-white transition"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </div>

      {/* Log out */}
      <button onClick={logout} className="w-full bg-red-500/5 border border-red-500/10 rounded-2xl p-4 flex items-center justify-center gap-2 active:scale-[0.98] transition hover:bg-red-500/10 group">
        <div className="w-6 h-6 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400 group-hover:scale-110 transition"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg></div>
        <div className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Log out</div>
      </button>

      {/* Modals */}
      {showBindAccount && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={() => setShowBindAccount(false)}>
          <div className="w-full max-w-md bg-[#11241E] border border-emerald-500/30 rounded-3xl p-6 shadow-2xl my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <div className="text-xl font-black text-white">Bind Wallet</div>
                <div className="text-[10px] text-zinc-500 font-bold mt-1 uppercase tracking-wider">Secure your payouts</div>
              </div>
              <button onClick={() => setShowBindAccount(false)} className="text-zinc-500 hover:text-white transition text-2xl leading-none">×</button>
            </div>
            
            <form onSubmit={handleBindAccount} className="space-y-4">
              <div>
                <label className="block text-[10px] text-zinc-500 font-bold mb-2 uppercase tracking-wider">Mobile Money Number</label>
                <input type="tel" value={bindPhone} onChange={(e) => setBindPhone(e.target.value)} placeholder="0700123456" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-emerald-500 transition" required />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-500 font-bold mb-2 uppercase tracking-wider">Full Registered Name</label>
                <input type="text" value={bindName} onChange={(e) => setBindName(e.target.value)} placeholder="As registered on mobile money" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-emerald-500 transition" required />
              </div>
              {bindMsg && <div className="text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 text-sm">{bindMsg}</div>}
              <button type="submit" className="w-full bg-gradient-to-r from-emerald-600 to-emerald-800 text-white font-bold py-4 rounded-xl mt-4 shadow-[0_0_15px_rgba(16,185,129,0.2)] disabled:opacity-50" disabled={bindLoading}>
                {bindLoading ? 'Saving…' : 'Bind Account'}
              </button>
            </form>
            <button onClick={() => setShowBindAccount(false)} className="w-full mt-3 border border-white/10 text-zinc-400 font-bold py-4 rounded-xl active:scale-[0.98] transition bg-transparent hover:bg-white/5">Cancel</button>
          </div>
        </div>
      )}

      {showGiftCode && <GiftCodeModal onClose={() => setShowGiftCode(false)} onSuccess={async () => { await loadMe(); setShowGiftCode(false); }} />}
      
      {showRecharge && <RechargeModal currency={me?.currency || 'UGX'} onClose={() => setShowRecharge(false)} onSuccess={async () => { await loadMe(); setShowRecharge(false); }} />}
      
      {showWithdraw && <WithdrawModal balance={me?.balance ?? 0} currency={me?.currency || 'UGX'} onClose={() => setShowWithdraw(false)} onSuccess={async () => { await loadMe(); setShowWithdraw(false); }} />}

      <BottomNav />
    </main>
  );
}

// ==========================================
// GIFT CODE MODAL 
// ==========================================
function GiftCodeModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ok: boolean, text: string} | null>(null);

  async function submit(e: any) {
    e.preventDefault();
    if (!code) return;
    setLoading(true); setMsg(null);
    try {
      const res = await fetch('/api/giftcodes/redeem', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ ok: false, text: data.error || 'Invalid code.' }); } else {
        setMsg({ ok: true, text: `🎉 Success! You received ${data.currency} ${data.amount.toLocaleString()}` });
        setTimeout(() => onSuccess(), 2500);
      }
    } catch { setMsg({ ok: false, text: 'Network error.' }); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm bg-[#11241E] border border-emerald-500/30 rounded-3xl p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="text-xl font-black text-white flex items-center gap-2">
              <span className="text-amber-400">🎁</span> Gift Code
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition text-2xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <input type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter gift code" className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-center text-white font-bold tracking-widest text-lg focus:outline-none focus:border-amber-500 transition uppercase" required />
          </div>
          {msg && <div className={`text-xs p-3 rounded-lg border text-center font-bold ${msg.ok ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>{msg.text}</div>}
          <button type="submit" disabled={loading || msg?.ok} className="w-full bg-gradient-to-r from-emerald-600 to-emerald-800 text-white font-bold py-4 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] disabled:opacity-50">
            {loading ? 'Checking...' : 'Redeem Code'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// RECHARGE (DEPOSIT) MODAL
// ==========================================
function RechargeModal({ currency, onClose, onSuccess }: any) {
  const minDeposit = convertFromUGX(10000, currency);
  
  const [amount, setAmount] = useState(String(minDeposit));
  const [phone, setPhone] = useState(''); // 👈 Starts empty now
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  
  const [sent, setSent] = useState(false);
  const [reference, setReference] = useState('');
  const [txId, setTxId] = useState('');
  const [pollCount, setPollCount] = useState(0);

  // 👈 The useEffect that auto-filled the phone number has been REMOVED.

  async function submit(e: any) {
    e.preventDefault();
    if (!phone) {
      setMsg('Please enter a phone number.');
      return;
    }

    setLoading(true); 
    setMsg('');
    try {
      const res = await fetch('/api/deposits/create', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ 
          amount: Number(amount), 
          phone, 
          method: currency === 'UGX' ? 'pesajet' : 'manual' 
        }),
      });
      const data = await res.json();
      
      if (!res.ok) { 
        setMsg(data.error); 
      } else {
        if (currency === 'UGX') {
          setReference(data.reference);
          setTxId(data.transactionId);
          setSent(true);
          startPolling(data.reference, data.transactionId);
        } else {
          setSent(true);
        }
      }
    } catch { 
      setMsg('Something went wrong.'); 
    } finally { 
      setLoading(false); 
    }
  }

  function startPolling(ref: string, transactionId: string) {
    let count = 0;
    const interval = setInterval(async () => {
      count++; setPollCount(count);
      
      if (count >= 40) { 
        clearInterval(interval); 
        onClose(); 
        return; 
      }
      
      try {
        const res = await fetch('/api/deposits/verify', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ reference: ref, transactionId }) 
        });
        const data = await res.json();
        if (data.status === 'completed') { 
          clearInterval(interval); 
          onSuccess(); 
        } else if (data.status === 'failed') { 
          clearInterval(interval); 
          setMsg('Payment failed or expired. Please try again.'); 
          setSent(false); 
        }
      } catch (e) {}
    }, 3000);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-md bg-[#11241E] border border-emerald-500/30 rounded-3xl p-6 shadow-2xl my-auto pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <div className="text-xl font-black text-white">Deposit Funds</div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition text-2xl leading-none">×</button>
        </div>
        
        {!sent ? (
          <form onSubmit={submit} className="space-y-4">
            
            <div>
              <label className="block text-[10px] text-zinc-500 font-bold mb-2 uppercase tracking-wider">
                Amount ({currency})
              </label>
              <input 
                type="number" 
                value={amount} 
                onChange={(e) => setAmount(e.target.value)} 
                min={minDeposit}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white font-bold focus:outline-none focus:border-emerald-500 transition" 
                required 
              />
              <div className="text-[10px] text-zinc-500 mt-2 font-medium">
                Minimum deposit: {currency} {minDeposit.toLocaleString()}
              </div>
            </div>

            {currency === 'UGX' && (
              <div className="bg-[#09120F] border border-emerald-500/30 rounded-xl p-4 text-xs space-y-2 mt-4 mb-4">
                <div className="font-bold text-emerald-400 uppercase tracking-wider mb-2">PesaJet Deposit</div>
                <div className="text-zinc-300">A prompt will be sent to your phone to enter your Mobile Money PIN.</div>
              </div>
            )}

            {currency !== 'UGX' && (
              <div className="bg-[#09120F] border border-emerald-500/30 rounded-xl p-4 text-xs space-y-3 mb-4">
                <div className="font-bold text-emerald-400 uppercase tracking-wider">Manual Deposit</div>
                {currency === 'RWF' ? (
                  <>
                    <div className="text-zinc-300">1. Dial <strong className="text-white">*182#</strong></div>
                    <div className="text-zinc-300">2. Send MTN to: <strong className="text-white select-all">+256 768 521 710</strong><br/><span className="text-zinc-400 text-[10px]">(Nabirye Flavia)</span></div>
                    <div className="text-zinc-300">   OR Airtel to: <strong className="text-white select-all">+256 749 507 321</strong><br/><span className="text-zinc-400 text-[10px]">(Naiema Katuramu)</span></div>
                  </>
                ) : (
                  <>
                    <div className="text-zinc-300">1. Dial <strong className="text-white">*115#</strong> (or your network's transfer code)</div>
                    <div className="text-zinc-300">2. Send to: <strong className="text-white select-all">+256 705 371 032</strong></div>
                    <div className="text-zinc-300">3. Name: <strong className="text-white">Ronald Lubwama</strong></div>
                  </>
                )}
              </div>
            )}

            <div className="animate-fade-in space-y-4">
              <div>
                <label className="block text-[10px] text-zinc-500 font-bold mb-2 uppercase tracking-wider">Phone Number for Deposit</label>
                <input 
                  type="tel" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  placeholder="e.g., 0700123456" 
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition" 
                  required 
                />
              </div>

              {msg && <div className="text-red-400 text-xs bg-red-500/10 p-3 rounded-lg border border-red-500/20">{msg}</div>}
              
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-600 to-emerald-800 text-white font-bold py-4 rounded-xl mt-4 shadow-[0_0_15px_rgba(16,185,129,0.3)] disabled:opacity-50">
                {loading ? 'Sending Request...' : 'Deposit Now'}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              {currency === 'UGX' ? (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              ) : (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              )}
            </div>
            <div className="text-lg font-bold text-white mb-2">
              {currency === 'UGX' ? 'Check your phone' : 'Deposit Submitted!'}
            </div>
            <div className="text-sm text-zinc-400 mb-4">
              {currency === 'UGX' 
                ? 'Enter your PIN to complete the deposit.' 
                : 'Admin will verify your transaction and credit your account shortly.'}
            </div>
            
            {currency === 'UGX' && (
              <div className="text-xs text-emerald-400 font-bold animate-pulse">
                Verifying payment... ({120 - pollCount * 3}s)
              </div>
            )}

            {currency !== 'UGX' && (
               <button onClick={onClose} className="mt-6 w-full border border-white/10 text-zinc-300 font-bold py-4 rounded-xl hover:bg-white/5 transition">
                 Close
               </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// WITHDRAW MODAL 
// ==========================================
function WithdrawModal({ balance, currency, onClose, onSuccess }: any) {
  const minWithdraw = convertFromUGX(3000, currency);
  const [amount, setAmount] = useState(String(minWithdraw));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  
  const numAmount = Number(amount) || 0;
  // 15% fee
  const fee = Math.round(numAmount * 0.15);
  const net = Math.round(numAmount * 0.85);

  async function submit(e: any) {
    e.preventDefault();
    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/withdrawals/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: Number(amount) }) });
      const data = await res.json();
      if (!res.ok) setMsg(data.error);
      else { 
        setMsg('Withdrawal submitted! Funds will be sent to your mobile money shortly.'); 
        setTimeout(() => onSuccess(), 2000); 
      }
    } catch { setMsg('Something went wrong.'); } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-md bg-[#11241E] border border-emerald-500/30 rounded-3xl p-6 shadow-2xl my-auto pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="text-xl font-black text-white">Withdraw</div>
            <div className="text-[10px] text-zinc-500 font-bold mt-1 uppercase tracking-wider">Available: {currency} {Number(balance).toLocaleString()}</div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition text-2xl leading-none">×</button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-[10px] text-emerald-300 text-center font-medium mb-2">
            Automated Payout. Funds will be sent directly to your Mobile Money.
          </div>
          
          <div>
            <label className="block text-[10px] text-zinc-500 font-bold mb-2 uppercase tracking-wider">Amount ({currency})</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min={minWithdraw} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white font-bold focus:outline-none focus:border-amber-500 transition" required />
            <div className="text-[10px] text-zinc-500 mt-2 font-medium">Minimum withdraw: {currency} {minWithdraw.toLocaleString()}</div>
          </div>
          
          {numAmount > 0 && (
             <div className="bg-black/40 border border-white/5 rounded-2xl p-3 text-xs space-y-2">
                <div className="flex justify-between text-zinc-400"><span>Request Amount</span><span className="font-semibold text-white">{currency} {numAmount.toLocaleString()}</span></div>
                <div className="flex justify-between text-zinc-400"><span>Fee (15%)</span><span className="font-semibold text-red-400">-{currency} {fee.toLocaleString()}</span></div>
                <div className="flex justify-between border-t border-white/10 pt-2 mt-2"><span className="text-white font-bold">You Receive</span><span className="font-black text-amber-400">{currency} {net.toLocaleString()}</span></div>
             </div>
          )}
          
          {msg && <div className="text-red-400 text-xs bg-red-500/10 p-3 rounded-lg border border-red-500/20">{msg}</div>}
          
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold py-4 rounded-xl mt-4 shadow-[0_0_15px_rgba(245,158,11,0.3)] disabled:opacity-50">
            {loading ? 'Submitting...' : 'Confirm Withdrawal'}
          </button>
        </form>
      </div>
    </div>
  );
}