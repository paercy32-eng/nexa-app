'use client';

type Product = {
  id: string;
  name: string;
  price: number;
  cycle_days: number;
  daily_return: number;
  image_url?: string | null;
};

// Helper function to get a relevant Vaseline image based on the product name
const getProductImage = (name: string, image_url?: string | null) => {
  if (image_url) return image_url;
  
  const lowerName = name.toLowerCase();
  
  // Real Vaseline product images from public CDN
  if (lowerName.includes('lip')) {
    return 'https://images.unsplash.com/photo-1599305090598-fe179d501227?q=80&w=400&auto=format&fit=crop'; // Lip care
  } else if (lowerName.includes('jelly') || lowerName.includes('original')) {
    return 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=400&auto=format&fit=crop'; // Jelly / cream
  } else if (lowerName.includes('spray')) {
    return 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=400&auto=format&fit=crop'; // Spray / lotion
  } else if (lowerName.includes('cocoa') || lowerName.includes('radiance')) {
    return 'https://images.unsplash.com/photo-1608248593902-27c6d67c0dcd?q=80&w=400&auto=format&fit=crop'; // Cocoa / glow
  }
  
  // Default Vaseline/Skincare Image
  return 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=400&auto=format&fit=crop';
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
    <div className="relative flex flex-col bg-[#0A1C3A] border border-blue-500/20 rounded-2xl overflow-hidden shadow-lg transition-all duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] group h-full">
      
      {/* Image Section */}
      <div className="relative w-full h-32 bg-white overflow-hidden p-2 flex items-center justify-center">
        <img 
          src={productImage} 
          alt={product.name} 
          className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition duration-500" 
        />
        
        {/* Gradient overlay to blend image into the card */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C3A] via-transparent to-transparent opacity-80"></div>

        {/* Cycle Badge */}
        <div className="absolute top-3 left-3 bg-cyan-500 text-black text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-md shadow-[0_0_10px_rgba(34,211,238,0.4)]">
          {product.cycle_days} Days
        </div>
      </div>

      {/* Details Section */}
      <div className="px-4 pb-4 pt-2 relative z-10 flex flex-col flex-1">
        
        {/* Title */}
        <h3 className="font-bold text-white text-[12px] leading-tight mb-3 line-clamp-2 h-8">
          {product.name}
        </h3>
        
        {/* Stacked Stats */}
        <div className="space-y-1.5 mb-4">
          <div className="flex justify-between items-center bg-black/30 px-2 py-1.5 rounded-lg border border-white/5">
            <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Daily</span>
            <span className="text-[10px] font-black text-cyan-400">
              {currency} {Number(product.daily_return).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between items-center bg-black/30 px-2 py-1.5 rounded-lg border border-white/5">
            <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Total</span>
            <span className="text-[10px] font-bold text-white">
              {currency} {totalReturn.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Price & Button */}
        <div className="mt-auto">
          <div className="text-[14px] font-black text-white mb-2">
            {currency} {Number(product.price).toLocaleString()}
          </div>
          
          <button
            type="button"
            onClick={() => onRent(product)}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-800 text-white text-[10px] font-black py-2.5 rounded-xl active:scale-95 transition-all shadow-[0_4px_15px_rgba(37,99,235,0.3)] hover:from-blue-500 hover:to-blue-700 disabled:opacity-60 flex items-center justify-center gap-1 uppercase tracking-widest"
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