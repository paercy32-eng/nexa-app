'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import BottomNav from '@/components/BottomNav';

type Me = {
  id: string;
  name: string;
  phone: string;
  balance: number;
  currency: string;
};

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

type TierFilter = 'all' | 'starter' | 'growth' | 'vip';

export default function HomePage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [tier, setTier] = useState<TierFilter>('all');
  const [logoError, setLogoError] = useState(false);

  async function loadMe() {
    const res = await fetch('/api/me?t=' + Date.now(), { cache: 'no-store' });
    if (res.status === 401) {
      setIsAuthenticated(false);
      return;
    }
    const data = await res.json();
    setMe(data.user);
    setIsAuthenticated(true);
  }

  useEffect(() => {
    async function init() {
      try {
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
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRent(product: Product) {
    if (pendingId) return;
    const balance = me?.balance ?? 0;
    const price = Number(product.price);
    const currency = me?.currency || 'UGX';
    if (balance < price) {
      setFeedback({
        ok: false,
        msg: `Insufficient balance. You need ${currency} ${(price - balance).toLocaleString()} more.`,
      });
      return;
    }
    setPendingId(product.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/rentals/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id }),
      });
      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        throw new Error(`Server error (Status: ${res.status}).`);
      }
      if (!res.ok) {
        setFeedback({ ok: false, msg: data?.error || 'Failed to purchase.' });
        return;
      }
      setFeedback({ ok: true, msg: `🎉 You purchased ${product.name}!` });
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
        {!logoError && (
          <img
            src="/nuvita-logo.png"
            alt="Nuvita"
            onError={() => setLogoError(true)}
            className="fixed inset-0 w-full h-full object-cover z-0 opacity-80"
          />
        )}

        <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(251,191,36,0.22),transparent_55%)] z-[1]" />
        <div className="fixed inset-0 bg-black/65 z-[2]" />

        <div className="relative z-10 flex flex-col items-center animate-fade-in px-6">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-300/40 flex items-center justify-center shadow-[0_0_40px_rgba(251,191,36,0.45)] mb-5">
            <span className="text-black font-black text-4xl tracking-tighter">N</span>
          </div>

          <div className="text-[11px] font-black tracking-[0.3em] text-amber-400 uppercase mb-1">
            Premium Biscuits
          </div>
          <h1 className="text-4xl font-black text-white tracking-widest mb-10 drop-shadow-[0_0_25px_rgba(251,191,36,0.4)]">
            NUVITA
          </h1>

          <div className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden mb-3">
            <div className="h-full bg-amber-400 animate-pulse w-full" />
          </div>
          <p className="text-amber-200/80 text-xs font-bold tracking-widest uppercase">
            Loading...
          </p>
        </div>
      </main>
    );
  }

  const filtered = products.filter((p) => {
    const price = Number(p.price);
    if (tier === 'starter') return price < 100000;
    if (tier === 'growth') return price >= 100000 && price < 500000;
    if (tier === 'vip') return price >= 500000;
    return true;
  });

  const spotlight = filtered[0] ?? null;
  const rest = filtered.slice(1);

  const tabs: { key: TierFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'starter', label: 'Starter' },
    { key: 'growth', label: 'Growth' },
    { key: 'vip', label: 'VIP' },
  ];

  return (
    <main className="min-h-screen px-4 py-5 bg-[#0a0705] text-zinc-100 pb-28 selection:bg-amber-400/30">

      {/* Toast */}
      {feedback && (
        <div
          onClick={() => setFeedback(null)}
          className={`fixed top-3 left-3 right-3 z-[999999] p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border cursor-pointer shadow-lg ${
            feedback.ok
              ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              : 'bg-red-600/20 border-red-500/40 text-red-200'
          }`}
        >
          <div
            className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black text-black shrink-0 ${
              feedback.ok ? 'bg-amber-400' : 'bg-red-500 text-white'
            }`}
          >
            {feedback.ok ? '✓' : '!'}
          </div>
          {feedback.msg}
        </div>
      )}

      {/* Compact Brand Bar */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white overflow-hidden flex items-center justify-center border border-amber-400/30 shadow-[0_0_20px_rgba(251,191,36,0.28)]">
            {!logoError ? (
              <img
                src="/nuvita-logo.png"
                alt="Nuvita"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-black font-black text-xl">N</span>
            )}
          </div>
          <div>
            <h1 className="text-lg font-black text-white leading-none tracking-widest uppercase">
              NUVITA
            </h1>
            <p className="text-[9px] text-amber-400 font-bold tracking-[0.22em] uppercase mt-1">
              Premium Biscuits
            </p>
          </div>
        </div>

        <div className="text-right bg-[#161210] border border-amber-400/20 rounded-2xl px-3 py-1.5">
          <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider leading-none">
            Signed in
          </div>
          <div className="text-xs font-black text-amber-300 truncate max-w-[110px] mt-0.5">
            {me?.name || 'User'}
          </div>
        </div>
      </div>

      {/* Balance Strip */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#241908] via-[#161210] to-[#0d0905] border border-amber-400/25 px-5 py-4 mb-5 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.14),transparent_55%)]" />
        <div className="relative z-10 flex items-end justify-between">
          <div>
            <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-[0.2em] mb-1">
              Available Balance
            </div>
            <div className="text-3xl font-black text-white leading-none">
              <span className="text-base text-amber-400 mr-1.5">{me?.currency || 'UGX'}</span>
              {(me?.balance ?? 0).toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-1.5 bg-black/50 border border-amber-400/25 rounded-full px-2.5 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[9px] font-black text-amber-300 uppercase tracking-wider">
                Daily Payouts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tier Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-5 no-scrollbar">
        {tabs.map((t) => {
          const active = tier === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTier(t.key)}
              className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                active
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.35)]'
                  : 'bg-[#161210] border-amber-400/15 text-zinc-400 hover:text-amber-300 hover:border-amber-400/35'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-[#161210] border border-amber-400/15 rounded-3xl px-6">
          <div className="text-3xl mb-2">🍪</div>
          <div className="text-sm font-black text-white uppercase tracking-wider">
            No biscuits in this tier
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            Switch to another category above.
          </p>
        </div>
      ) : (
        <>
          {/* Spotlight Section */}
          {spotlight && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <h2 className="text-[11px] font-black text-amber-400 uppercase tracking-[0.2em]">
                  Spotlight Pick
                </h2>
                <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                  Best starter
                </span>
              </div>
              <ProductCard
                product={spotlight}
                currency={me?.currency || 'UGX'}
                onRent={handleRent}
                loading={pendingId === spotlight.id}
                variant="featured"
              />
            </div>
          )}

          {/* Bento Grid */}
          {rest.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-[11px] font-black text-zinc-300 uppercase tracking-[0.2em]">
                  All Nuvita Biscuits
                </h2>
                <span className="text-[9px] text-zinc-500 font-bold">
                  {rest.length} packs
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {rest.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    currency={me?.currency || 'UGX'}
                    onRent={handleRent}
                    loading={pendingId === p.id}
                    variant="grid"
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <BottomNav />
    </main>
  );
}