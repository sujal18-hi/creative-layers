import React from 'react';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { Bookmark, ArrowLeft } from 'lucide-react';

interface FavoritesScreenProps {
  products: Product[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToOrderNote: (product: Product) => void;
  onShareProduct?: (product: Product) => void;
  onBackToCatalogue: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  products,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onAddToOrderNote,
  onShareProduct,
  onBackToCatalogue
}) => {
  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Bookmark className="w-6 h-6 fill-current" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Saved Favorites</h1>
            <p className="text-xs text-slate-400">Quick access to your bookmarked 3D print models ({favoriteProducts.length} items)</p>
          </div>
        </div>
        <button
          onClick={onBackToCatalogue}
          className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {favoriteProducts.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-3xl p-8">
          <Bookmark className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No saved models yet</h3>
          <p className="text-sm text-slate-400 mt-1">Click the bookmark icon on any 3D print card to save it to your favorites list.</p>
          <button
            onClick={onBackToCatalogue}
            className="mt-6 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-sm font-semibold transition-all shadow-md"
          >
            Explore Catalogue
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
          {favoriteProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
};
