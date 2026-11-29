import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowLeft, 
  Plus, 
  Search, 
  Layers, 
  Package, 
  Bookmark, 
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';

interface DesignSystemScreenProps {
  onBackToCatalogue: () => void;
}

// --- DESIGN SYSTEM UTILITIES & COMPONENTS ---

// 1. PriceText: ₹ with Indian number formatting (e.g. ₹1,25,000)
export const PriceText: React.FC<{ price?: number | null; className?: string }> = ({ price, className = '' }) => {
  const formatIndianNumber = (num?: number | null): string => {
    if (num == null || isNaN(num)) return '0';
    const nStr = num.toString();
    if (nStr.length <= 3) return nStr;
    const lastThree = nStr.substring(nStr.length - 3);
    const otherNumbers = nStr.substring(0, nStr.length - 3);
    if (otherNumbers !== '') {
      const formattedOther = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      return `${formattedOther},${lastThree}`;
    }
    return lastThree;
  };

  return (
    <span className={`font-bold tracking-tight ${className}`}>
      ₹{formatIndianNumber(price)}
    </span>
  );
};

// 2. PrimaryButton
export const PrimaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ onClick, children, className = '' }) => (
  <button
    onClick={onClick}
    className={`bg-[#1E6FEB] hover:bg-[#185bc7] text-white font-medium px-5 py-2.5 rounded-2xl shadow-sm transition-all active:scale-95 flex items-center justify-center space-x-2 text-sm ${className}`}
  >
    {children}
  </button>
);

// 3. SecondaryButton
export const SecondaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ onClick, children, className = '' }) => (
  <button
    onClick={onClick}
    className={`bg-blue-50 hover:bg-blue-100 text-[#1E6FEB] font-medium px-5 py-2.5 rounded-2xl border border-blue-200 transition-all active:scale-95 flex items-center justify-center space-x-2 text-sm ${className}`}
  >
    {children}
  </button>
);

// 4. AppTopBar
export const AppTopBar: React.FC<{ title: string; subtitle?: string; onAction?: () => void }> = ({
  title,
  subtitle,
  onAction
}) => (
  <div className="bg-white border-b border-slate-200 px-6 py-4 rounded-2xl shadow-sm flex items-center justify-between">
    <div>
      <h2 className="text-lg font-bold text-slate-800 tracking-tight">{title}</h2>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {onAction && (
      <PrimaryButton onClick={onAction}>
        <Plus className="w-4 h-4" />
        <span>Action</span>
      </PrimaryButton>
    )}
  </div>
);

// 5. SectionHeader
export const SectionHeader: React.FC<{ title: string; actionText?: string; onAction?: () => void }> = ({
  title,
  actionText,
  onAction
}) => (
  <div className="flex items-center justify-between py-2">
    <h3 className="text-base font-bold text-slate-800 tracking-tight">{title}</h3>
    {actionText && onAction && (
      <button onClick={onAction} className="text-xs font-semibold text-[#1E6FEB] hover:underline">
        {actionText}
      </button>
    )}
  </div>
);

// 6. EmptyState
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  message: string;
  actionText?: string;
  onAction?: () => void;
}> = ({ icon = <Package className="w-10 h-10 text-blue-400" />, message, actionText, onAction }) => (
  <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-3">
    <div className="w-16 h-16 rounded-2xl bg-blue-100 flex items-center justify-center text-[#1E6FEB]">
      {icon}
    </div>
    <p className="text-sm font-medium text-slate-700 max-w-xs">{message}</p>
    {actionText && onAction && (
      <PrimaryButton onClick={onAction} className="mt-2 text-xs">
        {actionText}
      </PrimaryButton>
    )}
  </div>
);

// 7. ProductCardShapedSurface (rounded ProductCard-shaped Surface with 16dp rounded corners, clean white background, #1E6FEB blue primary, light-blue surface variants, dark-grey text)
export const ProductCardSurface: React.FC<{
  title: string;
  category: string;
  price: number;
  imageUrl: string;
  material: string;
}> = ({ title, category, price, imageUrl, material }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col">
    <div className="relative h-40 bg-blue-50">
      <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
      <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-slate-800 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border border-slate-200">
        {category}
      </span>
      <span className="absolute bottom-3 left-3 bg-[#1E6FEB] text-white text-[10px] font-bold px-2.5 py-1 rounded-lg">
        {material}
      </span>
    </div>
    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
      <div>
        <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{title}</h4>
        <p className="text-xs text-slate-500 mt-1">High precision 3D printed part.</p>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <PriceText price={price} className="text-[#1E6FEB] text-base" />
        <span className="text-xs font-semibold text-slate-600 bg-blue-50 px-2.5 py-1 rounded-lg">
          In Stock
        </span>
      </div>
    </div>
  </div>
);

// --- DESIGN SYSTEM PREVIEW SCREEN ---

export const DesignSystemScreen: React.FC<DesignSystemScreenProps> = ({ onBackToCatalogue }) => {
  const [emptyStateClicked, setEmptyStateClicked] = useState(false);

  return (
    <div className="space-y-8 pb-16 bg-white text-slate-800 min-h-screen p-4 sm:p-8 rounded-3xl">
      {/* Navigation Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#1E6FEB] text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ui/theme Material 3 Spec</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Creative Layers Design System
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Clean white background, primary blue (<code className="text-[#1E6FEB] font-mono">#1E6FEB</code>), light-blue surface variants, 16dp rounded corners, and Indian currency formatting.
          </p>
        </div>
        <button
          onClick={onBackToCatalogue}
          className="flex items-center space-x-1.5 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#1E6FEB] text-xs font-semibold rounded-2xl border border-blue-200 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {/* 1. Color.kt & Theme.kt Tokens */}
      <div className="space-y-4">
        <SectionHeader title="Color.kt & Theme.kt (Light Theme)" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <div className="w-full h-12 bg-[#1E6FEB] rounded-xl" />
            <div>
              <p className="text-xs font-bold text-slate-800">Primary Blue</p>
              <p className="text-[11px] font-mono text-slate-500">#1E6FEB</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <div className="w-full h-12 bg-blue-50 border border-blue-100 rounded-xl" />
            <div>
              <p className="text-xs font-bold text-slate-800">Surface Variant</p>
              <p className="text-[11px] font-mono text-slate-500">Blue-50 / #EFF6FF</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <div className="w-full h-12 bg-white border border-slate-200 rounded-xl" />
            <div>
              <p className="text-xs font-bold text-slate-800">Background</p>
              <p className="text-[11px] font-mono text-slate-500">Pure White (#FFFFFF)</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <div className="w-full h-12 bg-slate-800 rounded-xl" />
            <div>
              <p className="text-xs font-bold text-slate-800">Dark-Grey Text</p>
              <p className="text-[11px] font-mono text-slate-500">Slate-800 (#1E293B)</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Type.kt Typography Hierarchy */}
      <div className="space-y-4 bg-blue-50/40 border border-blue-100 p-6 rounded-2xl">
        <SectionHeader title="Type.kt Typography Hierarchy" />
        <div className="space-y-3">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-600 bg-blue-100 px-2 py-0.5 rounded">Title (Bold Headline)</span>
            <h3 className="text-2xl font-black text-slate-900 mt-1">Planetary Gearbox Assembly 5:1</h3>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-600 bg-blue-100 px-2 py-0.5 rounded">Price (₹ with Indian Formatting)</span>
            <div className="mt-1">
              <PriceText price={125000} className="text-2xl text-[#1E6FEB]" />
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-600 bg-blue-100 px-2 py-0.5 rounded">Caption (Metadata)</span>
            <p className="text-xs font-medium text-slate-500 mt-1">Material: PETG | Layer Resolution: 0.15mm | Print Time: 9 hrs 15 min</p>
          </div>
        </div>
      </div>

      {/* 3. Shape.kt & Components */}
      <div className="space-y-4">
        <SectionHeader title="Shape.kt (16dp Rounded Corners) & Reusable Components" />
        
        {/* Buttons */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Primary & Secondary Buttons</h4>
          <div className="flex flex-wrap gap-4">
            <PrimaryButton onClick={() => alert('PrimaryButton clicked!')}>
              <Sparkles className="w-4 h-4" />
              <span>Primary Button (#1E6FEB)</span>
            </PrimaryButton>
            <SecondaryButton onClick={() => alert('SecondaryButton clicked!')}>
              <span>Secondary Surface Button</span>
            </SecondaryButton>
          </div>
        </div>

        {/* TopBar */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">AppTopBar Component</h4>
          <AppTopBar 
            title="Creative Layers Catalogue" 
            subtitle="Explore 3D Printed Hardware" 
            onAction={() => alert('TopBar action clicked!')} 
          />
        </div>

        {/* Empty State */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">EmptyState Component (Icon + Message + Action)</h4>
          <EmptyState 
            message={emptyStateClicked ? "Action triggered successfully!" : "No saved items found in your catalogue workspace."} 
            actionText="Refresh Catalogue"
            onAction={() => setEmptyStateClicked(!emptyStateClicked)}
          />
        </div>

        {/* ProductCard-shaped Surface */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">ProductCard-Shaped Surface (16dp Corners, White Card, Blue Primary)</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <ProductCardSurface 
              title="Planetary Gearbox Assembly 5:1"
              category="Mechanical"
              price={4500}
              material="PETG"
              imageUrl="https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80"
            />
            <ProductCardSurface 
              title="Articulated Crystal Dragon"
              category="Art & Decor"
              price={3800}
              material="PLA"
              imageUrl="https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80"
            />
            <ProductCardSurface 
              title="Cyberpunk Tactical Helmet Prop"
              category="Cosplay"
              price={125000}
              material="PETG"
              imageUrl="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
