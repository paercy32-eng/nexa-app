'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// 🍪 NUVITA product images (name → file in /public/products/)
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

const FALLBACK_IMAGE = '/products/default.png';

function getNuvitaImage(name: string, image_url?: string | null) {
  if (image_url) return image_url;
  return NUVITA_IMAGES[name] ?? FALLBACK_IMAGE;
}

export default function ProductCard({
  product,
  currency,
  onRent,
  loading = false,
}: {
  product: Product;
  currency: string;
  onRent: (p: Product) => void;
  loading?: boolean;
}) {
  const productImage = getNuvitaImage(product.name, product.image_url);
  const totalReturn = Number(product.daily_return) * product.cycle_days;

  return (
    <div className="relative flex flex-col bg-[#161210] border border-amber-400/20 rounded-3xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.7)] transition-all duration-300 hover:border-amber-400/60 hover:shadow-[0_0_25px_rgba(251,191,36,0.15)] group">

      {/* 🍪 Image Banner */}
      <div className="relative w-full h-44 overflow-hidden bg-black">
        <img
          src={productImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
        />
        {/* Bottom dark fade */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#161210] via-transparent to-black/30" />

        {/* Cycle Badge — top left */}
        <div className="absolute top-3 left-3 bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-[0_0_15px_rgba(251,191,36,0.4)]">
          {product.cycle_days} Days
        </div>

        {/* Price Tag — bottom right on image */}
        <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-md border border-amber-400/30 rounded-xl px-3 py-1.5">
          <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-0.5">
            Price
          </div>
          <div className="text-sm font-black text-amber-400 leading-none">
            {currency} {Number(product.price).toLocaleString()}
          </div>
        </div>
      </div>

      {/* 📄 Details */}
      <div className="p-4 pt-3 flex flex-col gap-3">
        {/* Name */}
        <h3 className="font-black text-white text-[15px] leading-snug line-clamp-2">
          {product.name}
        </h3>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-black/50 border border-amber-400/15 rounded-xl px-3 py-2">
            <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
              Daily
            </div>
            <div className="text-[13px] font-black text-amber-400 leading-none">
              {currency} {Number(product.daily_return).toLocaleString()}
            </div>
          </div>
          <div className="bg-black/50 border border-white/5 rounded-xl px-3 py-2">
            <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
              Total Return
            </div>
            <div className="text-[13px] font-black text-white leading-none">
              {currency} {totalReturn.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Invest Button */}
        <button
          type="button"
          onClick={() => onRent(product)}
          disabled={loading}
          className="w-full bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black py-3 rounded-2xl active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(251,191,36,0.3)] hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 flex items-center justify-center gap-2 uppercase tracking-widest text-[12px]"
        >
          {loading ? (
            <span className="w-4 h-4 rounded-full border-2 border-black/40 border-t-black animate-spin" />
          ) : (
            <>
              Invest Now
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
}