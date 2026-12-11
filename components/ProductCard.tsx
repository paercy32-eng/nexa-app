'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// 🔥 Highly Relevant Gas & Energy Images (Matching the names)
const getProductImage = (name: string, image_url?: string | null) => {
  if (image_url) return image_url;
  
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('mini cylinder')) return 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?q=80&w=400&auto=format&fit=crop'; 
  if (lowerName.includes('safe flame starter')) return 'https://images.unsplash.com/photo-1523951246599-c6dbd32a1274?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('compact cooker')) return 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('6kg home')) return 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('smart regulator')) return 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('12kg family')) return 'https://images.unsplash.com/photo-1533630018502-6d7b69eb0038?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('double burner')) return 'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('15kg premium')) return 'https://images.unsplash.com/photo-1618519764620-7403abdbdfe9?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('commercial kitchen')) return 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('45kg commercial')) return 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('boiler')) return 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('industrial supply')) return 'https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('ultimate energy')) return 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?q=80&w=400&auto=format&fit=crop';
  
  return 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=400&auto=format&fit=crop';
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
    <div className="relative flex flex-row items-stretch bg-[#11241E] border border-emerald-500/20 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:border-amber-400/50 hover:shadow-[0_0_15px_rgba(245,158,11,0.15)] group">
      
      {/* Left Side: Image */}
      <div className="relative w-28 shrink-0 overflow-hidden bg-black/50">
        <img 
          src={productImage} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-110 transition duration-700" 
        />
        {/* Floating Badge */}
        <div className="absolute top-2 left-2 bg-amber-500 text-black text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-sm">
          {product.cycle_days} Days
        </div>
      </div>

      {/* Right Side: Details */}
      <div className="flex flex-col flex-1 p-3">
        <div className="flex-1">
          <h3 className="font-bold text-white text-[13px] leading-tight mb-1 line-clamp-2">
            {product.name}
          </h3>
          
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Daily</span>
            <span className="text-[11px] font-black text-emerald-400">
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

        {/* Price & Button Area */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-emerald-500/10">
          <div className="text-[13px] font-black text-amber-400">
            {currency} {Number(product.price).toLocaleString()}
          </div>
          
          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="bg-gradient-to-r from-emerald-600 to-emerald-800 text-white text-[9px] font-black px-4 py-2 rounded-lg active:scale-95 transition-all shadow-[0_4px_10px_rgba(16,185,129,0.2)] hover:from-emerald-500 hover:to-emerald-700 disabled:opacity-60 uppercase tracking-widest"
          >
            {loading ? (
              <span className="w-3 h-3 rounded-full border-2 border-white/40 border-t-white animate-spin block" />
            ) : (
              'Invest'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}