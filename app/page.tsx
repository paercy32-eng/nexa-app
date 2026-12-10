'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import BottomNav from '@/components/BottomNav';

type Me = { id: string; name: string; phone: string; balance: number; currency: string; };
type Product = { id: string; name: string; price: number; cycle_days: number; daily_return: number; };

export default function HomePage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function loadMe() {
    const res = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });
    if (res.status === 401) { setIsAuthenticated(false); return; }
    const data = await res.json();
    setMe(data.user);
    setIsAuthenticated(true);
  }

  useEffect(() => {
    async function init() {
      const meRes = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });
      
      if (meRes.status === 401) {
        setTimeout(() => {
          router.replace('/login');
        }, 2000);
        return;
      }

      const meData = await meRes.json();
      setMe(meData.user);
      setIsAuthenticated(true);

      const prodRes = await fetch('/api/products?t=' + Date.now(), { cache: 'no-store' });
      const prodData = await prodRes.json();
      setProducts(prodData.products ?? []);
      setLoading(false);
    }
    init();
  }, [router]);

  async function handleRent(product: Product) {
    if (pendingId) return;
    const balance = me?.balance ?? 0;
    const price = Number(product.price);
    const currency = me?.currency || 'UGX';
    if (balance < price) {
      setFeedback({ ok: false, msg: `Insufficient balance. You need ${currency} ${(price - balance).toLocaleString()} more.` });
      return;
    }
    setPendingId(product.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/rentals/create', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      const text = await res.text();
      let data: any = null;
      try { data = text ? JSON.parse(text) : null; } catch { throw new Error(`Server error (Status: ${res.status}).`); }
      if (!res.ok) { setFeedback({ ok: false, msg: data?.error || 'Failed to invest.' }); return; }
      setFeedback({ ok: true, msg: `🎉 You invested in ${product.name}!` });
      await loadMe();
    } catch (err: any) {
      setFeedback({ ok: false, msg: err.message || 'Network error.' });
    } finally {
      setPendingId(null);
    }
  }

  // 🏢 GAZ UGANDA SPLASH SCREEN
  if (loading || !isAuthenticated) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#0A1C3A]">
        <div className="flex flex-col items-center animate-fade-in">
          <div className="w-32 h-32 bg-white rounded-3xl flex items-center justify-center shadow-[0_0_50px_rgba(59,130,246,0.3)] mb-6 overflow-hidden p-2">
            {/* Make sure your new GAZ logo image is in the public folder */}
            <img 
              src="/file_00000000aa6882088cbc2fd57db16139.png" 
              alt="GAZ Uganda" 
              className="w-full h-full object-contain"
            />
          </div>
          
          <h1 className="text-3xl font-black text-white tracking-widest mb-12">GAZ UGANDA</h1>
          
          <div className="w-48 h-1.5 bg-white/20 rounded-full overflow-hidden mb-3">
            <div className="h-full bg-blue-400 animate-pulse w-full"></div>
          </div>
          <p className="text-blue-200/70 text-xs font-bold tracking-widest uppercase">Loading...</p>
        </div>
      </main>
    );
  }

  // 📱 DASHBOARD
  return (
    <main className="min-h-screen px-4 py-6 bg-[#050B14] text-zinc-100 animate-fade-in pb-24 selection:bg-blue-500/30">
      {feedback && (
        <div onClick={() => setFeedback(null)} className={`fixed top-3 left-3 right-3 z-[999999] p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border backdrop-blur-md cursor-pointer shadow-lg ${feedback.ok ? 'bg-blue-600/20 border-blue-500/40 text-blue-200' : 'bg-red-600/20 border-red-500/40 text-red-200'}`}>
          <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-white shrink-0 ${feedback.ok ? 'bg-blue-700' : 'bg-red-700'}`}>G</div>
          {feedback.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-8 px-1">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-900 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.5)] overflow-hidden border border-blue-500/30">
            <span className="text-white font-black text-xl">G</span>
          </div>
          <div>
            <h1 className="text-xl font-black text-white leading-tight tracking-widest uppercase drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">GAZ</h1>
            <p className="text-[9px] text-cyan-400 font-bold tracking-[0.2em] uppercase">Uganda</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Balance</div>
          <div className="text-sm font-bold text-cyan-400">{me?.currency || 'UGX'} {(me?.balance ?? 0).toLocaleString()}</div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-sm font-bold text-zinc-200 tracking-wide uppercase">Available Assets</h2>
        <div className="h-px bg-gradient-to-r from-blue-500/50 to-transparent flex-1 ml-4"></div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} currency={me?.currency || 'UGX'} onRent={handleRent} loading={pendingId === p.id} />
        ))}
      </div>

      <BottomNav />
    </main>
  );
}