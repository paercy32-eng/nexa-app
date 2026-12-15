'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// ⚡ SPIRO Motorcycle-only images
const MOTORCYCLE_IMAGES = [
  'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558980664-10e7170b5df9?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1571068316344-75bc76f77890?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1609630875171-b1321377ee65?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?q=80&w=800&auto=format&fit=crop',
];

function getMotorcycleImage(name: string, image_url?: string | null) {
  if (image_url) return image_url;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % MOTORCYCLE_IMAGES.length;
  }
  return MOTORCYCLE_IMAGES[hash];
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
  const productImage = getMotorcycleImage(product.name, product.image_url);
  const totalReturn = Number(product.daily_return) * product.cycle_days;

  return (
    <div className="relative flex flex-col bg-[#0d110c] border border-lime-400/20 rounded-3xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.7)] transition-all duration-300 hover:border-lime-400/60 hover:shadow-[0_0_25px_rgba(163,230,53,0.15)] group">

      {/* 🏍️ Image Banner */}
      <div className="relative w-full h-44 overflow-hidden bg-black">
        <img
          src={productImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
        />
        {/* Bottom dark fade */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d110c] via-transparent to-black/30" />

        {/* Cycle Badge — top left */}
        <div className="absolute top-3 left-3 bg-lime-400 text-black text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-[0_0_15px_rgba(163,230,53,0.4)]">
          {product.cycle_days} Days
        </div>

        {/* Price Tag — bottom right on image */}
        <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-md border border-lime-400/30 rounded-xl px-3 py-1.5">
          <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-0.5">
            Price
          </div>
          <div className="text-sm font-black text-lime-400 leading-none">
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
          <div className="bg-black/50 border border-lime-400/15 rounded-xl px-3 py-2">
            <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
              Daily
            </div>
            <div className="text-[13px] font-black text-lime-400 leading-none">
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
          className="w-full bg-gradient-to-r from-lime-400 to-lime-500 text-black font-black py-3 rounded-2xl active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(163,230,53,0.3)] hover:from-lime-300 hover:to-lime-400 disabled:opacity-60 flex items-center justify-center gap-2 uppercase tracking-widest text-[12px]"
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