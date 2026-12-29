'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import BottomNav from '@/components/BottomNav';

type Me = { id: string; name: string; phone: string; balance: number; currency: string; };
type Product = { id: string; name: string; price: number; cycle_days: number; daily_return: number; image_url?: string | null; };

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
        setTimeout(() => router.replace('/login'), 2000);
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

  // 🍪 NUVITA SPLASH SCREEN
  if (loading || !isAuthenticated) {
    return (
      <main className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#0a0705]">
        
        {/* NUVITA background image */}
        <img
          src="/nuvita-logo.png"
          alt="Nuvita"
          className="fixed inset-0 w-full h-full object-cover z-0"
        />
        <div className="fixed inset-0 bg-black/65 z-[1]" />

        <div className="relative z-10 flex flex-col items-center animate-fade-in px-6">
          <div className="text-[11px] font-black tracking-[0.3em] text-amber-400 uppercase mb-2">
            Premium Biscuits
          </div>
          <h1 className="text-4xl font-black text-white tracking-widest mb-12 drop-shadow-[0_0_25px_rgba(251,191,36,0.4)]">
            NUVITA
          </h1>

          <div className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden mb-3">
            <div className="h-full bg-amber-400 animate-pulse w-full"></div>
          </div>
          <p className="text-amber-200/80 text-xs font-bold tracking-widest uppercase">
            Loading...
          </p>
        </div>
      </main>
    );
  }

  // 📱 DASHBOARD
  return (
    <main className="min-h-screen px-4 py-6 bg-[#0a0705] text-zinc-100 animate-fade-in pb-24 selection:bg-amber-400/30">
      {feedback && (
        <div onClick={() => setFeedback(null)} className={`fixed top-3 left-3 right-3 z-[999999] p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border backdrop-blur-md cursor-pointer shadow-lg ${feedback.ok ? 'bg-amber-500/20 border-amber-400/40 text-amber-200' : 'bg-red-600/20 border-red-500/40 text-red-200'}`}>
          <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-black shrink-0 ${feedback.ok ? 'bg-amber-400' : 'bg-red-500 text-white'}`}>N</div>
          {feedback.msg}
        </div>
      )}

      {/* Premium Header */}
      <div className="bg-gradient-to-br from-[#161210] to-[#0a0705] border border-amber-400/20 rounded-3xl p-5 mb-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/10 blur-3xl rounded-full"></div>
        
        <div className="flex justify-between items-start mb-6 relative z-10">
          <div className="flex items-center gap-3">
            {/* Logo badge */}
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-[0_0_20px_rgba(251,191,36,0.3)]">
              <img
                src="/nuvita-logo.png"
                alt="Nuvita"
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
            <div>
              <h1 className="text-xl font-black text-white leading-tight tracking-widest uppercase drop-shadow-md">NUVITA</h1>
              <p className="text-[10px] text-amber-400 font-bold tracking-[0.2em] uppercase mt-0.5">Premium Biscuits</p>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-1">Available Balance</div>
          <div className="text-3xl font-black text-white">
            <span className="text-lg text-amber-400 mr-1">{me?.currency || 'UGX'}</span>
            {(me?.balance ?? 0).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-sm font-bold text-zinc-200 tracking-wide uppercase">Nuvita Products</h2>
        <div className="h-px bg-gradient-to-r from-amber-400/50 to-transparent flex-1 ml-4"></div>
      </div>

      <div className="flex flex-col gap-3">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} currency={me?.currency || 'UGX'} onRent={handleRent} loading={pendingId === p.id} />
        ))}
      </div>

      <BottomNav />
    </main>
  );
}