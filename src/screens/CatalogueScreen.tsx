import React, { useState, useEffect, useRef } from 'react';
import { Product, CategorySection, BusinessProfile } from '../types';
import { ProductCard } from '../components/ProductCard';
import { formatProductId, matchesProductIdQuery } from '../utils/productId';
import { Layers, LayoutGrid, List, Plus, Search, X } from 'lucide-react';

interface CatalogueScreenProps {
  products: Product[];
  categories: CategorySection[];
  businessProfile: BusinessProfile;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  onSelectProduct: (product: Product) => void;
  onOpenAddProduct?: () => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
}

export const CatalogueScreen: React.FC<CatalogueScreenProps> = ({
  products,
  categories,
  businessProfile,
  selectedCategory,
  onSelectCategory,
  viewMode,
  onViewModeChange,
  onSelectProduct,
  onOpenAddProduct,
  searchTerm,
  onSearchChange,
}) => {
  const brandName = businessProfile.name.trim() || 'Creative Layers';
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [localSearch, setLocalSearch] = useState(searchTerm);

  // Sync external searchTerm to local input
  useEffect(() => {
    setLocalSearch(searchTerm);
  }, [searchTerm]);

  // 300ms live debounce for search
  useEffect(() => {
    const handler = setTimeout(() => {
      if (localSearch !== searchTerm) {
        onSearchChange(localSearch);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [localSearch, searchTerm, onSearchChange]);

  // Dismiss keyboard and scroll header away on scroll down, bring back on scroll up
  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const curY = window.scrollY;
      const diff = curY - lastScrollY;

      // Dismiss keyboard on scroll
      if (Math.abs(diff) > 4) {
        searchInputRef.current?.blur();
      }

      if (curY <= 15) {
        setHeaderVisible(true);
      } else if (diff > 8) {
        // Scrolling down -> scroll away
        setHeaderVisible(false);
      } else if (diff < -8) {
        // Scrolling up -> come back
        setHeaderVisible(true);
      }
      lastScrollY = curY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Pressing back while search has text clears it first
  useEffect(() => {
    if (searchTerm) {
      window.history.pushState({ searchActive: true }, '');
      const onPopState = () => {
        if (searchTerm) {
          onSearchChange('');
          setLocalSearch('');
        }
      };
      window.addEventListener('popstate', onPopState, { once: true });
      return () => window.removeEventListener('popstate', onPopState);
    }
  }, [searchTerm, onSearchChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (searchTerm || localSearch)) {
        onSearchChange('');
        setLocalSearch('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchTerm, localSearch, onSearchChange]);

  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const hasUncategorized = products.some(
    (p) => !p.category || p.category === 'Uncategorized' || !sortedCategories.some((c) => c.name === p.category)
  );

  const chipCategories = [
    'All',
    ...sortedCategories.map((c) => c.name),
    ...(hasUncategorized ? ['Uncategorized'] : []),
  ];

  const effectiveCategory = chipCategories.includes(selectedCategory) ? selectedCategory : 'All';

  const filteredProducts = products
    .filter((p) => {
      const productCat = p.category || 'Uncategorized';
      const matchesCategory = effectiveCategory === 'All' || productCat === effectiveCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (p.name ?? '').toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => (t ?? '').toLowerCase().includes(q)) ||
        (p.material ?? '').toLowerCase().includes(q) ||
        matchesProductIdQuery(p.productNumber, q);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="pb-16 min-h-screen">
      {/* Header (Rows 1 to 3): Scrolls away on scroll down and comes back on scroll up */}
      <div
        className={`sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md pt-2 pb-2 transition-transform duration-300 ease-in-out border-b border-slate-900 ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {/* Row 1: Logo (40dp circular), "Creative Layers" (20sp, semi-bold), Grid/list toggle at right. No search icon. */}
        <div className="flex items-center justify-between gap-3 px-4 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#1E6FEB] flex items-center justify-center shadow-md shadow-blue-500/20 border border-slate-700 flex-shrink-0">
              {businessProfile.logoUrl ? (
                <img src={businessProfile.logoUrl} alt={brandName} className="w-full h-full object-cover" />
              ) : (
                <Layers className="w-5 h-5 text-white" />
              )}
            </div>
            <h1 className="text-[20px] font-semibold text-white tracking-tight truncate leading-tight">
              {brandName}
            </h1>
          </div>

          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Grid view"
              className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
                viewMode === 'grid' ? 'bg-[#1E6FEB] text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="List view"
              className={`w-10 h-10 flex items-center justify-center rounded-lg transition-all ${
                viewMode === 'list' ? 'bg-[#1E6FEB] text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Row 2: Full-width search bar below Row 1 (16dp horiz padding, 48dp height, 24dp rounded corners, light blue-grey fill) */}
        <div className="px-4 py-2">
          <div className="relative w-full h-12 rounded-[24px] bg-[#E8EEF5] flex items-center px-4 shadow-inner">
            <Search className="w-5 h-5 text-slate-500 flex-shrink-0 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  searchInputRef.current?.blur();
                }
              }}
              placeholder="Search by name or PD number"
              aria-label="Search by name or PD number"
              className="w-full h-full bg-transparent pl-3 pr-2 text-slate-900 placeholder:text-slate-500 text-sm font-medium focus:outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="w-9 h-9 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-300/60 transition-colors flex items-center justify-center flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Row 3: Section chips (All + categories), horizontally scrollable */}
        <div className="px-4 py-1">
          <div className="flex overflow-x-auto space-x-2 py-0.5 scrollbar-none">
            {chipCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-xl text-xs font-semibold transition-all flex-shrink-0 min-h-[36px] ${
                  effectiveCategory === cat
                    ? 'bg-[#1E6FEB] text-white shadow-md shadow-blue-500/20'
                    : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Product Grid or List */}
      <div className="pt-3 px-4">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-3xl p-8">
            <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white">No products found</h3>
            <p className="text-sm text-slate-400 mt-1">
              {searchTerm.trim() || effectiveCategory !== 'All'
                ? 'Try adjusting your search or section selection.'
                : 'Tap + to add your first 3D printed product.'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => (
              <button
                type="button"
                key={product.id}
                onClick={() => onSelectProduct(product)}
                className="w-full text-left flex items-center gap-3.5 bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-[#1E6FEB]/60 rounded-2xl p-3 transition-all focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-slate-800">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Layers className="w-7 h-7" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  {product.productNumber > 0 && (
                    <span className="block text-[11px] font-mono font-semibold text-blue-400 tracking-wide">
                      {formatProductId(product.productNumber)}
                    </span>
                  )}
                  <h3 className="font-semibold text-white text-sm sm:text-base line-clamp-2 leading-5">
                    {product.name}
                  </h3>
                  <p className="text-sm sm:text-base font-extrabold text-[#1E6FEB]">
                    ₹{product.price.toLocaleString('en-IN')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Floating Action Button for Add Product */}
      {onOpenAddProduct && (
        <button
          type="button"
          onClick={onOpenAddProduct}
          aria-label="Add product"
          className="fixed bottom-24 right-6 z-30 w-14 h-14 rounded-2xl bg-[#1E6FEB] hover:bg-blue-600 text-white shadow-xl shadow-blue-500/30 flex items-center justify-center transition-all active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}
    </div>
  );
};
