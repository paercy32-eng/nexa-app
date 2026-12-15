'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// ⚡ SPIRO Electric Mobility images (matched by product keywords)
const getProductImage = (name: string, image_url?: string | null) => {
  // Admin-uploaded image always takes priority
  if (image_url) return image_url;

  const n = name.toLowerCase();

  if (n.includes('charger')) return 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=600&auto=format&fit=crop';
  if (n.includes('helmet') || n.includes('gear')) return 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?q=80&w=600&auto=format&fit=crop';
  if (n.includes('battery cell') || n.includes('lithium')) return 'https://images.unsplash.com/photo-1592833159155-c62df1b65634?q=80&w=600&auto=format&fit=crop';
  if (n.includes('controller')) return 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=600&auto=format&fit=crop';
  if (n.includes('battery pack')) return 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?q=80&w=600&auto=format&fit=crop';
  if (n.includes('solar')) return 'https://images.unsplash.com/photo-1509391366360-2e959784a276?q=80&w=600&auto=format&fit=crop';
  if (n.includes('starter share') || n.includes('starter')) return 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?q=80&w=600&auto=format&fit=crop';
  if (n.includes('dual battery') || n.includes('station')) return 'https://images.unsplash.com/photo-1617788138017-80ad40651399?q=80&w=600&auto=format&fit=crop';
  if (n.includes('fast-charge') || n.includes('fast charge')) return 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?q=80&w=600&auto=format&fit=crop';
  if (n.includes('rider')) return 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=600&auto=format&fit=crop';
  if (n.includes('long range')) return 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=600&auto=format&fit=crop';
  if (n.includes('fleet')) return 'https://images.unsplash.com/photo-1558980664-10e7170b5df9?q=80&w=600&auto=format&fit=crop';
  if (n.includes('motorcycle') || n.includes('standard') || n.includes('bike')) {
    return 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=600&auto=format&fit=crop';
  }

  // Default electric mobility image
  return 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=600&auto=format&fit=crop';
};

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
  const productImage = getProductImage(product.name, product.image_url);
  const totalReturn = Number(product.daily_return) * product.cycle_days;

  return (
    <div className="relative flex flex-row items-stretch bg-[#111411] border border-lime-400/20 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.6)] transition-all duration-300 hover:border-lime-400/60 hover:shadow-[0_0_20px_rgba(163,230,53,0.15)] group">

      {/* Left: Image */}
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