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
  'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558980664-10e7170b5df9?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1571068316344-75bc76f77890?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1609630875171-b1321377ee65?q=80&w=600&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?q=80&w=600&auto=format&fit=crop',
];

// Stable index picker based on product name so each product keeps the same bike image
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
    <div className="relative flex flex-row items-stretch bg-[#111411] border border-lime-400/20 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.6)] transition-all duration-300 hover:border-lime-400/60 hover:shadow-[0_0_20px_rgba(163,230,53,0.15)] group">

      {/* Left: Motorcycle Image */}
      <div className="relative w-28 shrink-0 overflow-hidden bg-black">
        <img
          src={productImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-110 transition duration-700"
        />
        {/* Badge */}
        <div className="absolute top-2 left-2 bg-lime-400 text-black text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow">
          {product.cycle_days} Days
        </div>
      </div>

      {/* Right: Details */}
      <div className="flex flex-col flex-1 p-3">
        <div className="flex-1">
          <h3 className="font-bold text-white text-[13px] leading-tight mb-1 line-clamp-2">
            {product.name}
          </h3>

          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Daily</span>
            <span className="text-[11px] font-black text-lime-400">
              {currency} {Number(product.daily_return).toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total</span>
            <span className="text-[11px] font-bold text-zinc-300">
              {currency} {totalReturn.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Price & Button */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-lime-400/10">
          <div className="text-[13px] font-black text-lime-300">
            {currency} {Number(product.price).toLocaleString()}
          </div>

          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="bg-gradient-to-r from-lime-400 to-lime-500 text-black text-[9px] font-black px-4 py-2 rounded-lg active:scale-95 transition-all shadow-[0_4px_10px_rgba(163,230,53,0.25)] hover:from-lime-300 hover:to-lime-400 disabled:opacity-60 uppercase tracking-widest"
          >
            {loading ? (
              <span className="w-3 h-3 rounded-full border-2 border-black/40 border-t-black animate-spin block" />
            ) : (
              'Invest'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}