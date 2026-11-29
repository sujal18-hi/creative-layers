import React, { useState, useEffect } from 'react';
import { Search, X, ArrowLeft, Package, ShoppingCart, Share2 } from 'lucide-react';
import { Product, CategorySection } from '../types';
import { PriceText } from './DesignSystemScreen';

interface SearchFilterInspectorScreenProps {
  products: Product[];
  categories: CategorySection[];
  onAddToOrderNote: (product: Product) => void;
  onShareProduct?: (product: Product) => void;
  onBackToCatalogue: () => void;
}

export const SearchFilterInspectorScreen: React.FC<SearchFilterInspectorScreenProps> = ({
  products,
  categories,
  onAddToOrderNote,
  onShareProduct,
  onBackToCatalogue,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('All');

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const hasUncategorized = products.some(
    (p) => !p.category || p.category === 'Uncategorized' || !sortedCategories.some((c) => c.name === p.category)
  );
  const chipNames = [
    'All',
    ...sortedCategories.map((c) => c.name),
    ...(hasUncategorized ? ['Uncategorized'] : []),
  ];
  const effectiveCategory = chipNames.includes(selectedCategoryName) ? selectedCategoryName : 'All';

  // Simulate 300ms debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Filter products by search query and category
  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(debouncedQuery.toLowerCase());

    const productCat = p.category || 'Uncategorized';
    const matchesCategory = effectiveCategory === 'All' || productCat === effectiveCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Search & Sections Filter Inspector</h1>
            <p className="text-xs text-slate-400">300ms Debounced Live Search, Dynamic Section Chips, Result Count & Order Note Cart</p>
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

      {/* Search Bar & Clear Button */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Live search by product name and caption (300ms debounce)..."
            className="w-full pl-11 pr-10 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Horizontally scrolling section chips */}
        <div className="flex overflow-x-auto space-x-2 pb-1 scrollbar-none">
          {chipNames.map(catName => (
            <button
              key={catName}
              onClick={() => setSelectedCategoryName(catName)}
              className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                effectiveCategory === catName
                  ? 'bg-[#1E6FEB] text-white shadow-md'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {catName}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count */}
      <div className="flex items-center justify-between px-2 text-xs text-slate-400 font-medium">
        <span>Showing <strong className="text-white">{filteredProducts.length}</strong> results</span>
        {debouncedQuery && <span>Debounced query: "{debouncedQuery}"</span>}
      </div>

      {/* Results or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-3">
          <Package className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No products found</h3>
          <p className="text-sm text-slate-400">Try adjusting your search query or selecting a different category chip.</p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategoryName('All'); }}
            className="mt-2 px-4 py-2 bg-[#1E6FEB] text-white text-xs font-semibold rounded-xl"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map(p => (
            <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg flex flex-col">
              <div className="h-44 w-full bg-slate-950 overflow-hidden relative">
                <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 bg-slate-950/80 text-[10px] font-bold uppercase tracking-wider text-slate-200 px-2.5 py-1 rounded-lg border border-slate-800">
                  {p.category || 'Uncategorized'}
                </span>
                <button
                  onClick={() => onAddToOrderNote(p)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-[#1E6FEB] hover:bg-blue-500 text-white shadow-lg transition-all active:scale-95"
                  title="Add to order note"
                >
                  <ShoppingCart className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h4 className="font-bold text-white text-base line-clamp-1">{p.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{p.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <PriceText price={p.price} className="text-blue-400 text-base" />
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-400">{p.material}</span>
                    {onShareProduct && (
                      <button
                        onClick={() => onShareProduct(p)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white transition-all"
                        title="Share to WhatsApp"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onAddToOrderNote(p)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-[#1E6FEB] text-blue-400 hover:text-white transition-all"
                      title="Add to order note"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

