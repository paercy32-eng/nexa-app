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

// 🍪 NUVITA local product images (drop files in /public/products/)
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

// Unique warm biscuit SVG fallback so broken images never appear
function makeBiscuitFallback(name: string) {
  const initials = name
    .replace(/^Nuvita\s+/i, '')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420">
      <defs>
        <radialGradient id="bg" cx="50%" cy="35%" r="75%">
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
      <rect width="600" height="420" fill="url(#bg)"/>
      <circle cx="300" cy="195" r="105" fill="url(#gold)" stroke="#fef3c7" stroke-width="6" opacity="0.95"/>
      <circle cx="300" cy="195" r="82" fill="none" stroke="#78350f" stroke-width="4" stroke-dasharray="10 12" opacity="0.65"/>
      <circle cx="265" cy="165" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="335" cy="165" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="255" cy="210" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="300" cy="190" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="345" cy="210" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="275" cy="235" r="9" fill="#78350f" opacity="0.75"/>
      <circle cx="325" cy="235" r="9" fill="#78350f" opacity="0.75"/>
      <text x="300" y="360" text-anchor="middle" fill="#fde68a" font-family="system-ui,sans-serif" font-weight="900" font-size="30" letter-spacing="6">${initials || 'NV'}</text>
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

  if (variant === 'featured') {
    return (
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#231809] via-[#161210] to-[#0a0705] border border-amber-400/30 shadow-[0_10px_40px_rgba(0,0,0,0.75)] group">
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-amber-400/15 blur-3xl rounded-full pointer-events-none" />

        {/* Top visual */}
        <div className="relative h-48 w-full overflow-hidden bg-[#120d08]">
          <img
            src={imgSrc}
            alt={product.name}
            onError={() => setImgSrc(fallback)}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161210] via-transparent to-black/35" />

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="bg-amber-400 text-black text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shadow-[0_0_15px_rgba(251,191,36,0.45)]">
              ★ Top Pick
            </span>
            <span className="bg-black/70 backdrop-blur-md border border-amber-400/30 text-amber-300 text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
              {product.cycle_days} Days
            </span>
          </div>

          <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md border border-amber-400/35 rounded-2xl px-3.5 py-2 text-right">
            <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-1">
              Price
            </div>
            <div className="text-base font-black text-amber-400 leading-none">
              {currency} {Number(product.price).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 pt-3 relative z-10">
          <h3 className="font-black text-white text-lg leading-snug mb-3">
            {product.name}
          </h3>

          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <div className="bg-black/45 border border-amber-400/20 rounded-2xl px-3.5 py-2.5">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                Daily Yield
              </div>
              <div className="text-sm font-black text-amber-400 leading-none">
                {currency} {Number(product.daily_return).toLocaleString()}
              </div>
            </div>
            <div className="bg-black/45 border border-white/10 rounded-2xl px-3.5 py-2.5">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
                Total Return
              </div>
              <div className="text-sm font-black text-white leading-none">
                {currency} {totalReturn.toLocaleString()}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black py-3.5 rounded-2xl active:scale-[0.98] transition-all shadow-[0_0_25px_rgba(251,191,36,0.35)] hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
          >
            {loading ? (
              <span className="w-4 h-4 rounded-full border-2 border-black/40 border-t-black animate-spin" />
            ) : (
              <>
                Invest Now
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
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

  // 🍱 Compact 2-column Bento Grid Card
  return (
    <div className="relative flex flex-col bg-[#161210] border border-amber-400/20 rounded-3xl overflow-hidden shadow-[0_8px_25px_rgba(0,0,0,0.65)] hover:border-amber-400/55 transition-all duration-300 group">

      {/* Visual */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#120d08]">
        <img
          src={imgSrc}
          alt={product.name}
          onError={() => setImgSrc(fallback)}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#161210] via-transparent to-black/25" />

        <div className="absolute top-2 left-2 bg-amber-400 text-black text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-[0_0_12px_rgba(251,191,36,0.4)]">
          {product.cycle_days}D
        </div>

        <div className="absolute bottom-2 right-2 bg-black/75 backdrop-blur-md border border-amber-400/30 rounded-lg px-2 py-1">
          <div className="text-[7px] font-bold text-zinc-400 uppercase tracking-wider leading-none mb-0.5">
            Price
          </div>
          <div className="text-[11px] font-black text-amber-400 leading-none">
            {currency} {Number(product.price).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1 gap-2.5">
        <h3 className="font-black text-white text-[12px] leading-snug line-clamp-2 min-h-[2.1rem]">
          {product.name}
        </h3>

        <div className="bg-black/45 border border-amber-400/15 rounded-xl px-2.5 py-1.5 mt-auto">
          <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider leading-none mb-0.5">
            Daily
          </div>
          <div className="text-[11px] font-black text-amber-400 leading-none">
            {currency} {Number(product.daily_return).toLocaleString()}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRent(product)}
          disabled={loading}
          className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black py-2 rounded-xl active:scale-[0.97] transition-all shadow-[0_0_15px_rgba(251,191,36,0.25)] disabled:opacity-60 flex items-center justify-center gap-1.5 uppercase tracking-wider text-[10px]"
        >
          {loading ? (
            <span className="w-3.5 h-3.5 rounded-full border-2 border-black/40 border-t-black animate-spin" />
          ) : (
            <>
              Invest
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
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