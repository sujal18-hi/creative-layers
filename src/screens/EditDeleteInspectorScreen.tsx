import React, { useState } from 'react';
import { Edit3, X, Image as ImageIcon, CheckCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { INITIAL_PRODUCTS } from '../data/mockProducts';

interface EditDeleteInspectorScreenProps {
  onBackToCatalogue: () => void;
}

export const EditDeleteInspectorScreen: React.FC<EditDeleteInspectorScreenProps> = ({ onBackToCatalogue }) => {
  const [product] = useState(INITIAL_PRODUCTS[0]);
  const [name, setName] = useState(product.name);
  const [caption, setCaption] = useState(product.description);
  const [price, setPrice] = useState(String(product.price ?? 0));
  const [category, setCategory] = useState(product.category);

  // Images state (tracking existing and newly added images)
  const [images, setImages] = useState<string[]>([
    product.imageUrl,
    'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&w=400&q=80'
  ]);
  const [markedForDeletion, setMarkedForDeletion] = useState<string[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleAddImage = () => {
    const newImgs = [
      'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=400&q=80'
    ];
    const nextImg = newImgs[images.length % newImgs.length];
    setImages(prev => [...prev, nextImg]);
  };

  const handleMarkForDeletion = (index: number) => {
    const imgToRemove = images[index];
    setImages(prev => prev.filter((_, i) => i !== index));
    // Delete files ONLY after saving or track for cleanup
    setMarkedForDeletion(prev => [...prev, imgToRemove]);
  };

  const handleSetCover = (index: number) => {
    if (index === 0) return;
    setImages(prev => {
      const updated = [...prev];
      const [item] = updated.splice(index, 1);
      updated.unshift(item);
      return updated;
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    setTimeout(() => {
      // Clean up marked for deletion files from filesDir
      setIsSaving(false);
      setToastMessage('Product updated successfully! Orphan image files deleted from private storage.');
      setTimeout(() => {
        onBackToCatalogue();
      }, 1500);
    }, 1200);
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-600/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Edit3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Edit Product Inspector</h1>
            <p className="text-xs text-slate-400">Reuse Add Product screen in Edit mode and delayed image cleanup (product deletion is exclusively on Product Detail)</p>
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

      {toastMessage && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl text-emerald-300 text-xs font-semibold flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Edit Form */}
      <form onSubmit={handleSaveEdit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h3 className="text-base font-bold text-white">Edit Product (Prefilled Data)</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Product Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Caption / Description</label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Price in ₹ (INR) *</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Section / Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
          </div>

          {/* Images Management */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">
                Product Images ({images.length} active, {markedForDeletion.length} pending file deletion on save)
              </label>
              <button
                type="button"
                onClick={handleAddImage}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center space-x-1"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>+ Add More Images</span>
              </button>
            </div>

            <div className="flex overflow-x-auto space-x-3 pb-2 scrollbar-none">
              {images.map((imgUrl, index) => (
                <div key={index} className="relative w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 group">
                  <img src={imgUrl} alt={`Thumb ${index}`} className="w-full h-full object-cover" />
                  
                  {index === 0 && (
                    <span className="absolute top-1 left-1 bg-[#1E6FEB] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                      Cover
                    </span>
                  )}

                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-1">
                    {index !== 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetCover(index)}
                        className="px-1.5 py-0.5 bg-blue-600 text-white text-[9px] font-bold rounded"
                        title="Set as cover"
                      >
                        Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleMarkForDeletion(index)}
                      className="p-1 bg-rose-600 text-white rounded-full shadow"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onBackToCatalogue}
            disabled={isSaving}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl text-sm font-semibold transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-2xl text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all flex items-center space-x-2"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isSaving ? 'Updating & Cleaning...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
