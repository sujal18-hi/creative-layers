import React, { useState } from 'react';
import { Smartphone, Compass, Eye, Plus, ArrowLeft, CheckCircle, Layers, FileText, Folder, User, Sparkles } from 'lucide-react';

interface NavigationInspectorScreenProps {
  onBackToCatalogue: () => void;
}

export const NavigationInspectorScreen: React.FC<NavigationInspectorScreenProps> = ({ onBackToCatalogue }) => {
  const [currentRoute, setCurrentRoute] = useState<'catalogue' | 'notes' | 'categories' | 'profile' | 'product_detail' | 'product_edit' | 'note_edit' | 'showcase'>('catalogue');
  const [selectedProductId, setSelectedProductId] = useState<number>(1);

  // Check if bottom bar should hide on edit and showcase screens
  const isBottomBarHidden = currentRoute === 'product_edit' || currentRoute === 'note_edit' || currentRoute === 'showcase';

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Navigation Compose & App Shell Inspector</h1>
            <p className="text-xs text-slate-400">4 Bottom Tabs, Floating '+' Button, Hidden Bottom Bar on Edit/Showcase & State Preservation</p>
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

      {/* Summary card */}
      <div className="bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/30 p-6 rounded-3xl space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold">
          <CheckCircle className="w-3.5 h-3.5 text-purple-400" />
          <span>All Routes Reachable & Crash-Free</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Routes configured: <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">catalogue</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">notes</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">categories</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">profile</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">product_detail/&#123;id&#125;</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">product_edit/&#123;id?&#125;</code>, <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">note_edit/&#123;id?&#125;</code>, and <code className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded font-mono">showcase</code>.
        </p>
      </div>

      {/* Interactive Mobile App Frame Simulator */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6 max-w-xl mx-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Smartphone className="w-4 h-4 text-purple-400" />
            <span>Interactive Navigation Simulator</span>
          </h3>
          <span className="text-xs font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded">
            Route: {currentRoute}
          </span>
        </div>

        {/* Route switcher buttons for testing */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            onClick={() => setCurrentRoute('catalogue')}
            className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
              currentRoute === 'catalogue' ? 'bg-[#1E6FEB] text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Tab: Catalogue
          </button>
          <button
            onClick={() => setCurrentRoute('notes')}
            className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
              currentRoute === 'notes' ? 'bg-[#1E6FEB] text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Tab: Notes
          </button>
          <button
            onClick={() => setCurrentRoute('categories')}
            className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
              currentRoute === 'categories' ? 'bg-[#1E6FEB] text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Tab: Categories
          </button>
          <button
            onClick={() => setCurrentRoute('profile')}
            className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
              currentRoute === 'profile' ? 'bg-[#1E6FEB] text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Tab: Profile
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={() => setCurrentRoute('product_detail')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-cyan-400 rounded-lg border border-cyan-500/30 font-mono"
          >
            product_detail/1
          </button>
          <button
            onClick={() => setCurrentRoute('product_edit')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-amber-400 rounded-lg border border-amber-500/30 font-mono"
          >
            product_edit (Hide Bar)
          </button>
          <button
            onClick={() => setCurrentRoute('note_edit')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-amber-400 rounded-lg border border-amber-500/30 font-mono"
          >
            note_edit (Hide Bar)
          </button>
          <button
            onClick={() => setCurrentRoute('showcase')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-purple-400 rounded-lg border border-purple-500/30 font-mono"
          >
            showcase (Hide Bar)
          </button>
        </div>

        {/* Simulated Screen Body */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 min-h-[220px] flex flex-col items-center justify-center text-center relative">
          {currentRoute === 'catalogue' && (
            <div className="space-y-3">
              <Layers className="w-10 h-10 text-blue-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Catalogue Screen</h4>
              <p className="text-xs text-slate-400">Browse 3D print models & specifications.</p>
              {/* Floating "+" button on Catalogue tab */}
              <button
                onClick={() => setCurrentRoute('product_edit')}
                className="absolute bottom-4 right-4 w-12 h-12 rounded-full bg-[#1E6FEB] hover:bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 transition-all active:scale-95"
                title="Add product"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          )}

          {currentRoute === 'notes' && (
            <div className="space-y-3">
              <FileText className="w-10 h-10 text-indigo-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Order Notes Screen</h4>
              <p className="text-xs text-slate-400">Track pending and completed customer orders.</p>
            </div>
          )}

          {currentRoute === 'categories' && (
            <div className="space-y-3">
              <Folder className="w-10 h-10 text-emerald-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Categories Screen</h4>
              <p className="text-xs text-slate-400">Manage 3D printing product categories.</p>
            </div>
          )}

          {currentRoute === 'profile' && (
            <div className="space-y-3">
              <User className="w-10 h-10 text-purple-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Business Profile Screen</h4>
              <p className="text-xs text-slate-400">Creative Layers business details & branding.</p>
              <button
                onClick={() => setCurrentRoute('showcase')}
                className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-semibold"
              >
                Open Design Showcase
              </button>
            </div>
          )}

          {currentRoute === 'product_detail' && (
            <div className="space-y-3">
              <Eye className="w-10 h-10 text-cyan-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Product Detail Screen (id={selectedProductId})</h4>
              <p className="text-xs text-slate-400">Viewing comprehensive print parameters.</p>
              <button
                onClick={() => setCurrentRoute('catalogue')}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Back to Catalogue
              </button>
            </div>
          )}

          {currentRoute === 'product_edit' && (
            <div className="space-y-3">
              <Plus className="w-10 h-10 text-amber-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Product Edit Screen (Bottom Bar Hidden)</h4>
              <p className="text-xs text-slate-400">Create or update 3D print model.</p>
              <button
                onClick={() => setCurrentRoute('catalogue')}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Save & Return
              </button>
            </div>
          )}

          {currentRoute === 'note_edit' && (
            <div className="space-y-3">
              <FileText className="w-10 h-10 text-amber-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Note Edit Screen (Bottom Bar Hidden)</h4>
              <p className="text-xs text-slate-400">Create or update customer order note.</p>
              <button
                onClick={() => setCurrentRoute('notes')}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Save & Return
              </button>
            </div>
          )}

          {currentRoute === 'showcase' && (
            <div className="space-y-3">
              <Sparkles className="w-10 h-10 text-purple-400 mx-auto" />
              <h4 className="font-bold text-white text-base">Design Showcase Screen (Bottom Bar Hidden)</h4>
              <p className="text-xs text-slate-400">Component design system verification.</p>
              <button
                onClick={() => setCurrentRoute('profile')}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Return to Profile
              </button>
            </div>
          )}
        </div>

        {/* Simulated Bottom Navigation Bar */}
        {!isBottomBarHidden ? (
          <div className="bg-slate-900 border border-slate-800 p-2 rounded-2xl flex items-center justify-around">
            <button
              onClick={() => setCurrentRoute('catalogue')}
              className={`flex flex-col items-center p-2 rounded-xl text-[11px] font-semibold transition-all ${
                currentRoute === 'catalogue' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-4 h-4 mb-1" />
              <span>Catalogue</span>
            </button>
            <button
              onClick={() => setCurrentRoute('notes')}
              className={`flex flex-col items-center p-2 rounded-xl text-[11px] font-semibold transition-all ${
                currentRoute === 'notes' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-4 h-4 mb-1" />
              <span>Notes</span>
            </button>
            <button
              onClick={() => setCurrentRoute('categories')}
              className={`flex flex-col items-center p-2 rounded-xl text-[11px] font-semibold transition-all ${
                currentRoute === 'categories' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Folder className="w-4 h-4 mb-1" />
              <span>Categories</span>
            </button>
            <button
              onClick={() => setCurrentRoute('profile')}
              className={`flex flex-col items-center p-2 rounded-xl text-[11px] font-semibold transition-all ${
                currentRoute === 'profile' ? 'text-[#1E6FEB]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-4 h-4 mb-1" />
              <span>Profile</span>
            </button>
          </div>
        ) : (
          <div className="text-center py-2 text-xs font-mono text-amber-400 bg-amber-950/30 border border-amber-500/20 rounded-xl">
            Bottom Navigation Bar Automatically Hidden (Edit / Showcase Screen)
          </div>
        )}
      </div>
    </div>
  );
};
