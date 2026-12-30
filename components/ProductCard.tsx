'use client';

import { useEffect, useState } from 'react';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

const NUVITA_IMAGES: Record<string, string> = {
  'Nuvita Energy Glucose Biscuits':  '/products/energy-glucose.png',
  'Nuvita Family Biscuits':          '/products/family.png',
  'Nuvita Choco Biscuits':           '/products/choco.png',
  'Nuvita Chocolate Cream Biscuits': '/products/chocolate-cream.png',
  'Nuvita Secrets Coconut':          '/products/secrets-coconut.png',
  'Nuvita Butter Cookies':           '/products/butter-cookies.png',
  'Nuvita Vitamilk Biscuits':        '/products/vitamilk.png',
  'Nuvita Nice Biscuits':            '/products/nice.png',
  'Nuvita Strawberry Cream Wafer':   '/products/strawberry-cream-wafer.png',
  'Nuvita Chocolate Cream Wafer':    '/products/chocolate-cream-wafer.png',
  'Nuvita Grandma Homemade Cookies': '/products/grandma-homemade-cookies.png',
  'Nuvita Digestive Biscuits':       '/products/digestive.png',
  'Nuvita Oat Digestive Biscuits':   '/products/oat-digestive.png',
};

function makeBiscuitFallback(name: string) {
  const initials = name
    .replace(/^Nuvita\s+/i, '')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <defs>
        <radialGradient id="bg" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stop-color="#3a2710"/>
          <stop offset="55%" stop-color="#1f150a"/>
          <stop offset="100%" stop-color="#0d0905"/>
        </radialGradient>
        <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fde68a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <rect width="600" height="600" fill="url(#bg)"/>
      <circle cx="300" cy="280" r="135" fill="url(#gold)" stroke="#fef3c7" stroke-width="7" opacity="0.95"/>
      <circle cx="300" cy="280" r="104" fill="none" stroke="#78350f" stroke-width="5" stroke-dasharray="12 14" opacity="0.65"/>
      <circle cx="255" cy="240" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="345" cy="240" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="240" cy="300" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="300" cy="275" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="360" cy="300" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="270" cy="335" r="12" fill="#78350f" opacity="0.75"/>
      <circle cx="330" cy="335" r="12" fill="#78350f" opacity="0.75"/>
      <text x="300" y="515" text-anchor="middle" fill="#fde68a" font-family="system-ui,sans-serif" font-weight="900" font-size="38" letter-spacing="8">${initials || 'NV'}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getNuvitaImage(name: string, image_url?: string | null) {
  if (image_url) return image_url;
  return NUVITA_IMAGES[name] ?? makeBiscuitFallback(name);
}

export default function ProductCard({
  product,
  currency,
  onRent,
  loading = false,
  variant = 'grid',
}: {
  product: Product;
  currency: string;
  onRent: (p: Product) => void;
  loading?: boolean;
  variant?: 'featured' | 'grid';
}) {
  const fallback = makeBiscuitFallback(product.name);
  const [imgSrc, setImgSrc] = useState<string>(() =>
    getNuvitaImage(product.name, product.image_url)
  );

  useEffect(() => {
    setImgSrc(getNuvitaImage(product.name, product.image_url));
  }, [product.name, product.image_url]);

  const totalReturn = Number(product.daily_return) * product.cycle_days;

  // ⭐ Spotlight Featured Card — large 16:10 image, compact details
  if (variant === 'featured') {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#231809] via-[#161210] to-[#0a0705] border border-amber-400/30 shadow-[0_10px_40px_rgba(0,0,0,0.75)] group">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-amber-400/15 blur-3xl rounded-full pointer-events-none" />

        {/* Large product image banner */}
        <div className="relative w-full aspect-[16/10] overflow-hidden bg-[#120d08]">
          <img
            src={imgSrc}
            alt={product.name}
            onError={() => setImgSrc(fallback)}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161210] via-transparent to-black/30" />

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="bg-amber-400 text-black text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shadow-[0_0_15px_rgba(251,191,36,0.45)]">
              ★ Top Pick
            </span>
            <span className="bg-black/70 border border-amber-400/30 text-amber-300 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
              {product.cycle_days} Days
            </span>
          </div>

          <div className="absolute bottom-3 right-3 bg-black/80 border border-amber-400/35 rounded-2xl px-3.5 py-2 text-right">
            <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-1">
              Price
            </div>
            <div className="text-base font-black text-amber-400 leading-none">
              {currency} {Number(product.price).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Compact details */}
        <div className="p-4 pt-3 relative z-10">
          <h3 className="font-black text-white text-base leading-snug mb-2.5">
            {product.name}
          </h3>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-black/45 border border-amber-400/20 rounded-xl px-3 py-2">
              <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest mb-0.5">
                Daily Yield
              </div>
              <div className="text-[13px] font-black text-amber-400 leading-none">
                {currency} {Number(product.daily_return).toLocaleString()}
              </div>
            </div>
            <div className="bg-black/45 border border-white/10 rounded-xl px-3 py-2">
              <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest mb-0.5">
                Total Return
              </div>
              <div className="text-[13px] font-black text-white leading-none">
                {currency} {totalReturn.toLocaleString()}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black py-3 rounded-2xl active:scale-[0.98] transition-all shadow-[0_0_25px_rgba(251,191,36,0.35)] hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 flex items-center justify-center gap-2 uppercase tracking-widest text-[11px]"
          >
            {loading ? (
              <span className="w-4 h-4 rounded-full border-2 border-black/40 border-t-black animate-spin" />
            ) : (
              <>
                Purchase Now
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // 🍱 Grid Card — taller square image so image dominates the card
  return (
    <div className="relative flex flex-col bg-[#161210] border border-amber-400/20 rounded-3xl overflow-hidden shadow-[0_8px_25px_rgba(0,0,0,0.65)] hover:border-amber-400/55 transition-all duration-300 group">

      {/* Bigger square product image (60%+ of card height) */}
      <div className="relative w-full aspect-square overflow-hidden bg-[#120d08]">
        <img
          src={imgSrc}
          alt={product.name}
          onError={() => setImgSrc(fallback)}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161210] via-transparent to-black/20" />

        <div className="absolute top-2 left-2 bg-amber-400 text-black text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-[0_0_12px_rgba(251,191,36,0.4)]">
          {product.cycle_days}D
        </div>

        <div className="absolute bottom-2 right-2 bg-black/80 border border-amber-400/30 rounded-lg px-2 py-1">
          <div className="text-[7px] font-bold text-zinc-400 uppercase tracking-wider leading-none mb-0.5">
            Price
          </div>
          <div className="text-[11px] font-black text-amber-400 leading-none">
            {currency} {Number(product.price).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Compact text area below image */}
      <div className="p-2.5 pt-2 flex flex-col flex-1 gap-2">
        <h3 className="font-black text-white text-[11.5px] leading-snug line-clamp-2 min-h-[1.95rem]">
          {product.name}
        </h3>

        <div className="bg-black/45 border border-amber-400/15 rounded-xl px-2.5 py-1.5 flex items-center justify-between mt-auto">
          <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
            Daily
          </span>
          <span className="text-[11px] font-black text-amber-400 leading-none">
            {currency} {Number(product.daily_return).toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onRent(product)}
          disabled={loading}
          className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black py-2 rounded-xl active:scale-[0.97] transition-all shadow-[0_0_15px_rgba(251,191,36,0.25)] disabled:opacity-60 flex items-center justify-center gap-1 uppercase tracking-wide text-[9.5px] whitespace-nowrap"
        >
          {loading ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-black/40 border-t-black animate-spin" />
          ) : (
            <>
              Purchase Now
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
}