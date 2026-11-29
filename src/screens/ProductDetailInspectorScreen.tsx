import React, { useState } from 'react';
import { Share2, Edit3, Trash2, ShoppingCart, ArrowLeft, ZoomIn, CheckCircle, AlertTriangle, Layers } from 'lucide-react';
import { BusinessProfile, Product } from '../types';
import { INITIAL_PRODUCTS } from '../data/mockProducts';
import { PriceText } from './DesignSystemScreen';
import { buildProductWhatsAppMessage } from '../utils/whatsappShare';

interface ProductDetailInspectorScreenProps {
  products?: Product[];
  businessProfile?: BusinessProfile;
  onAddToOrderNote: (product: Product) => void;
  onShareProduct?: (product: Product) => void;
  onBackToCatalogue: () => void;
}

export const ProductDetailInspectorScreen: React.FC<ProductDetailInspectorScreenProps> = ({
  products,
  businessProfile,
  onAddToOrderNote,
  onShareProduct,
  onBackToCatalogue,
}) => {
  const [product, setProduct] = useState<Product>((products && products[0]) || INITIAL_PRODUCTS[0]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const images = [
    product.imageUrl,
    'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80'
  ];

  const handleShare = async () => {
    if (onShareProduct) {
      onShareProduct(product);
      return;
    }
    const profile: BusinessProfile = businessProfile ?? {
      name: 'Creative Layers',
      logoUrl: null,
      phone: '',
      address: '',
    };
    const msg = buildProductWhatsAppMessage(product, profile);
    try {
      await navigator.clipboard.writeText(msg);
    } catch {
      // fallback silently to toast preview
    }
    setToastMessage(`WhatsApp share copied with "${profile.name || 'Creative Layers'}" footer!`);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const handleDelete = () => {
    setIsDeleted(true);
    setToastMessage('Product and private storage image files deleted successfully.');
  };

  const handleAddToOrderNote = () => {
    onAddToOrderNote(product);
    setToastMessage(`Added "${product.name}" to order note`);
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (isDeleted) {
    return (
      <div className="space-y-6 pb-16 text-slate-200">
        <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">Product Deleted / Missing</h1>
              <p className="text-xs text-slate-400">Handled gracefully with fallback state</p>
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

        <div className="text-center py-24 bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4">
          <AlertTriangle className="w-14 h-14 text-rose-500 mx-auto" />
          <h3 className="text-lg font-bold text-white">Product not found or has been removed</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">This product no longer exists in Room database or private storage.</p>
          <button
            onClick={() => { setIsDeleted(false); setProduct(INITIAL_PRODUCTS[0]); }}
            className="px-5 py-2.5 bg-[#1E6FEB] text-white text-xs font-semibold rounded-xl shadow-md"
          >
            Restore Demo Product
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header & Top Bar Actions */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBackToCatalogue}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Product Detail Screen</h1>
            <p className="text-xs text-slate-400">HorizontalPager gallery, zoomable viewer, Share, Edit, Delete & Add to order note</p>
          </div>
        </div>

        {/* Top bar actions: Share, Edit, Delete */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleShare}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all"
            title="Share product"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setToastMessage('Edit route: product_edit/' + product.id);
              setTimeout(() => setToastMessage(null), 2400);
            }}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-xl transition-all"
            title="Edit product"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            className="p-2.5 bg-slate-800 hover:bg-rose-950/60 text-rose-400 rounded-xl transition-all"
            title="Delete product"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-4 bg-blue-950/80 border border-blue-500/50 rounded-2xl text-blue-300 text-xs font-semibold flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 text-blue-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Product Detail Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-2">
        {/* Swipeable Gallery (HorizontalPager simulation) */}
        <div className="relative h-80 sm:h-96 bg-slate-950 overflow-hidden flex flex-col justify-between">
          <div 
            className="relative w-full h-full cursor-zoom-in"
            onClick={() => setIsZoomed(true)}
          >
            <img src={images[activeImageIndex]} alt={product.name} className="w-full h-full object-cover" />
            <div className="absolute top-4 right-4 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 flex items-center space-x-1.5 text-xs text-slate-300">
              <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
              <span>Tap to Zoom</span>
            </div>
          </div>

          {/* Dot Indicators */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-2">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIndex(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  idx === activeImageIndex ? 'bg-[#1E6FEB] w-6' : 'bg-slate-600 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Product Information Body */}
        <div className="p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" />
              <span>{product.category}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{product.name}</h2>

            {/* Price (large, blue) */}
            <div className="py-2">
              <PriceText price={product.price} className="text-3xl font-black text-[#1E6FEB]" />
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{product.description}</p>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800 text-xs text-slate-400">
              <div>
                <span>Material: </span>
                <span className="font-bold text-white">{product.material}</span>
              </div>
              <div>
                <span>Print Duration: </span>
                <span className="font-bold text-white">{product.printTime}</span>
              </div>
              <div>
                <span>Layer Resolution: </span>
                <span className="font-bold text-white">{product.layerHeight}</span>
              </div>
              <div>
                <span>Part Weight: </span>
                <span className="font-bold text-white">{product.weight}</span>
              </div>
            </div>
          </div>

          {/* Prominent "Add to order note" button with cart icon */}
          <button
            onClick={handleAddToOrderNote}
            className="w-full py-4 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center space-x-2"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>Add to Order Note</span>
          </button>
        </div>
      </div>

      {/* Full-screen Zoomable Viewer Modal */}
      {isZoomed && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsZoomed(false)}
        >
          <div className="relative max-w-5xl w-full h-[85vh] flex items-center justify-center">
            <img 
              src={images[activeImageIndex]} 
              alt="Zoomed" 
              className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-slate-800 scale-125 transition-transform" 
            />
            <button
              onClick={() => setIsZoomed(false)}
              className="absolute top-4 right-4 px-4 py-2 bg-slate-900 border border-slate-700 text-white rounded-xl text-xs font-semibold"
            >
              Close Zoom
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
