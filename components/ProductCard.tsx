'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// 👈 Updated images to match GAZ / Gas / Energy theme
const getProductImage = (name: string, image_url?: string | null) => {
  if (image_url) return image_url;
  
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('mini cylinder')) return 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?q=80&w=400&auto=format&fit=crop'; 
  if (lowerName.includes('flame starter')) return 'https://images.unsplash.com/photo-1550985616-10810253b84d?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('cooker bundle')) return 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('home cylinder')) return 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('regulator')) return 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('family cylinder')) return 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('double burner')) return 'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('premium cylinder')) return 'https://images.unsplash.com/photo-1618519764620-7403abdbdfe9?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('commercial kitchen')) return 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('45kg')) return 'https://images.unsplash.com/photo-1533630018502-6d7b69eb0038?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('boiler')) return 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('industrial')) return 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?q=80&w=400&auto=format&fit=crop';
  if (lowerName.includes('ultimate')) return 'https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?q=80&w=400&auto=format&fit=crop';
  
  return 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=400&auto=format&fit=crop';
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
    <div className="relative flex flex-col bg-gradient-to-b from-[#0A1C3A] to-[#050B14] border border-blue-500/20 rounded-2xl overflow-hidden shadow-xl transition-all duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] group h-full">
      
      {/* Image Section */}
      <div className="relative w-full h-36 bg-slate-100 overflow-hidden flex items-center justify-center p-3">
        <img 
          src={productImage} 
          alt={product.name} 
          className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition duration-500" 
        />
        
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C3A] via-transparent to-transparent opacity-90"></div>

        {/* Cycle Badge */}
        <div className="absolute top-3 left-3 bg-cyan-500 text-black text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded shadow-[0_0_10px_rgba(34,211,238,0.4)]">
          {product.cycle_days} Days
        </div>
      </div>

      {/* Details Section */}
      <div className="px-4 pb-4 pt-1 relative z-10 flex flex-col flex-1">
        
        {/* Title */}
        <h3 className="font-bold text-white text-[12px] leading-tight mb-3 line-clamp-2 h-8">
          {product.name}
        </h3>
        
        {/* Stats - Cleaner Layout */}
        <div className="space-y-2 mb-4">
          <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Daily</span>
            <span className="text-[11px] font-black text-cyan-400">
              {currency} {Number(product.daily_return).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total</span>
            <span className="text-[11px] font-bold text-white">
              {currency} {totalReturn.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Price & Button */}
        <div className="mt-auto">
          <div className="text-[15px] font-black text-white mb-2.5">
            {currency} {Number(product.price).toLocaleString()}
          </div>
          
          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-[10px] font-black py-2.5 rounded-xl active:scale-95 transition-all shadow-[0_4px_15px_rgba(34,211,238,0.3)] hover:from-blue-500 hover:to-cyan-400 disabled:opacity-60 flex items-center justify-center gap-1 uppercase tracking-widest"
          >
            {loading ? (
              <span className="w-3 h-3 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            ) : (
              'Invest'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}