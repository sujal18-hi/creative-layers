import React from 'react';
import { Layers } from 'lucide-react';
import { BusinessProfile } from '../types';

export type AppTab =
  | 'catalogue'
  | 'product_detail'
  | 'notes'
  | 'note_edit'
  | 'categories'
  | 'profile'
  | 'draft_order'
  | 'showcase'
  | 'favorites'
  | 'pdf'
  | 'android'
  | 'design'
  | 'roomdb'
  | 'storage'
  | 'repos'
  | 'nav'
  | 'home'
  | 'search'
  | 'add_product'
  | 'detail'
  | 'edit_delete';

interface HeaderProps {
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  setActiveTab: (tab: AppTab) => void;
  businessProfile: BusinessProfile;
}

export const Header: React.FC<HeaderProps> = ({
  setActiveTab,
  businessProfile,
}) => {
  const brandName = businessProfile.name.trim() || 'Creative Layers';

  return (
    <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-30 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Logo & Brand Name */}
          <button
            type="button"
            onClick={() => setActiveTab('catalogue')}
            className="flex items-center space-x-3 flex-shrink-0 text-left focus:outline-none"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-[#1E6FEB] via-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 border border-slate-700 flex-shrink-0">
              {businessProfile.logoUrl ? (
                <img src={businessProfile.logoUrl} alt={brandName} className="w-full h-full object-cover" />
              ) : (
                <Layers className="w-5 h-5 text-white" />
              )}
            </div>
            <span className="font-semibold text-[20px] tracking-tight text-white truncate max-w-[200px] sm:max-w-none">
              {brandName}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
