import React, { useState } from 'react';
import { LayoutGrid, List, ArrowLeft, Package, ShoppingCart, Share2, FileText, Presentation } from 'lucide-react';
import { BusinessProfile, Product } from '../types';
import { PriceText } from './DesignSystemScreen';

interface HomeInspectorScreenProps {
  products: Product[];
  businessProfile?: BusinessProfile;
  draftCount: number;
  onOpenDraftOrder: () => void;
  onAddToOrderNote: (product: Product) => void;
  onShareProduct?: (product: Product) => void;
  onOpenPdfBuilder?: () => void;
  onEnterShowcase?: () => void;
  onBackToCatalogue: () => void;
}

export const HomeInspectorScreen: React.FC<HomeInspectorScreenProps> = ({
  products,
  businessProfile,
  draftCount,
  onOpenDraftOrder,
  onAddToOrderNote,
  onShareProduct,
  onOpenPdfBuilder,
  onEnterShowcase,
  onBackToCatalogue,
}) => {
  const [isGridView, setIsGridView] = useState(true);
  const [isEmptyState, setIsEmptyState] = useState(false);
  const brandName = businessProfile?.name?.trim() || 'Creative Layers';
  const brandInitials = brandName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'CL';

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <LayoutGrid className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Catalogue Home Screen (Grid & List)</h1>
            <p className="text-xs text-slate-400">Room Flow, DataStore View Mode Persistence, Business Profile Top Bar & Draft Cart</p>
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

      {/* Controls Bar */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-3xl">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setIsGridView(true)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isGridView ? 'bg-[#1E6FEB] text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid (2 Col)</span>
            </button>
            <button
              onClick={() => setIsGridView(false)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                !isGridView ? 'bg-[#1E6FEB] text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List View</span>
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsEmptyState(!isEmptyState)}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl border border-slate-700 transition-all"
          >
            {isEmptyState ? 'Show Products' : 'Test Empty State'}
          </button>
        </div>
      </div>

      {/* Simulated Android Top App Bar */}
      <div className="bg-white text-slate-800 px-6 py-4 rounded-2xl shadow-sm flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-[#1E6FEB] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
            {businessProfile?.logoUrl ? (
              <img src={businessProfile.logoUrl} alt={brandName} className="w-full h-full object-cover" />
            ) : (
              brandInitials
            )}
          </div>
          <span className="font-extrabold text-base tracking-tight">{brandName}</span>
        </div>
        <div className="flex items-center space-x-2.5">
          <span className="text-xs text-slate-500 hidden sm:inline">Room Flow Active</span>
          {onEnterShowcase && (
            <button
              onClick={onEnterShowcase}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#1E6FEB] text-xs font-bold transition-all"
              title="Showcase mode"
            >
              <Presentation className="w-4 h-4" />
              <span className="hidden sm:inline">Showcase</span>
            </button>
          )}
          {onOpenPdfBuilder && (
            <button
              onClick={onOpenPdfBuilder}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#1E6FEB] text-xs font-bold transition-all"
              title="Export PDF Catalogue"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          )}
          <button
            onClick={onOpenDraftOrder}
            className="relative p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#1E6FEB] transition-all"
            title="Open Draft Order Note"
          >
            <ShoppingCart className="w-5 h-5" />
            {draftCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1E6FEB] text-white text-[10px] font-bold flex items-center justify-center shadow">
                {draftCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content View */}
      {isEmptyState || products.length === 0 ? (
        <div className="text-center py-24 bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4">
          <Package className="w-14 h-14 text-blue-500 mx-auto opacity-80" />
          <h3 className="text-lg font-bold text-white">No products yet, tap + to add your first product</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">Your catalogue items stored in Room DB will appear here instantly.</p>
          <button
            onClick={() => setIsEmptyState(false)}
            className="px-5 py-2.5 bg-[#1E6FEB] text-white text-xs font-semibold rounded-xl shadow-md"
          >
            Reset View
          </button>
        </div>
      ) : isGridView ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-fadeIn">
          {products.map(p => (
            <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg hover:border-[#1E6FEB]/50 transition-all flex flex-col">
              <div className="h-48 w-full bg-slate-950 overflow-hidden relative">
                <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-slate-200 px-2.5 py-1 rounded-lg border border-slate-800">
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
      ) : (
        <div className="space-y-3 animate-fadeIn">
          {products.map(p => (
            <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-lg hover:border-[#1E6FEB]/50 transition-all">
              <div className="w-20 h-20 rounded-xl bg-slate-950 overflow-hidden flex-shrink-0">
                <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm truncate">{p.name}</h4>
                  <PriceText price={p.price} className="text-blue-400 text-sm font-bold" />
                </div>
                <p className="text-xs text-slate-400 line-clamp-1">{p.description}</p>
                <div className="flex items-center space-x-2 text-[11px] text-slate-500 pt-1">
                  <span>{p.category || 'Uncategorized'}</span>
                  <span>•</span>
                  <span>{p.material}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 flex-shrink-0">
                {onShareProduct && (
                  <button
                    onClick={() => onShareProduct(p)}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white shadow-md transition-all active:scale-95"
                    title="Share to WhatsApp"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => onAddToOrderNote(p)}
                  className="p-2.5 rounded-xl bg-[#1E6FEB] hover:bg-blue-500 text-white shadow-md transition-all active:scale-95"
                  title="Add to order note"
                >
                  <ShoppingCart className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

