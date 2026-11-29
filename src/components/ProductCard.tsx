import React from 'react';
import { Product } from '../types';
import { Layers } from 'lucide-react';
import { PriceText } from '../screens/DesignSystemScreen';
import { formatProductId } from '../utils/productId';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
}) => {
  return (
    <button
      type="button"
      onClick={() => onSelectProduct(product)}
      className="group w-full h-full text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-[#1E6FEB]/60 rounded-2xl overflow-hidden shadow-md hover:shadow-blue-500/10 transition-all duration-200 flex flex-col focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
    >
      {/* Square Cover Image (crop to fill) */}
      <div className="relative aspect-square w-full overflow-hidden bg-slate-800 flex-shrink-0">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-600">
            <Layers className="w-10 h-10" />
          </div>
        )}
      </div>

      {/* Minimal Body: ONLY Product ID, Product Name (max 2 lines), Price in ₹ (bold, blue) */}
      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-1">
        <div className="space-y-0.5">
          {product.productNumber > 0 && (
            <span className="block text-[11px] font-mono font-semibold text-blue-400 tracking-wide">
              {formatProductId(product.productNumber)}
            </span>
          )}
          <h3 className="font-semibold text-sm text-white group-hover:text-blue-300 transition-colors line-clamp-2 min-h-[2.5rem] leading-tight break-words">
            {product.name}
          </h3>
        </div>

        <p className="text-base font-bold text-[#1E6FEB] pt-0.5 truncate">
          <PriceText price={product.price} />
        </p>
      </div>
    </button>
  );
};
