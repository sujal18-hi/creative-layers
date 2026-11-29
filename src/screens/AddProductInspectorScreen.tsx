import React, { useState } from 'react';
import { Plus, X, Image as ImageIcon, CheckCircle, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { CategorySection } from '../types';

interface AddProductInspectorScreenProps {
  categories: CategorySection[];
  onAddCategory: (name: string) => { ok: boolean; error?: string };
  onBackToCatalogue: () => void;
}

export const AddProductInspectorScreen: React.FC<AddProductInspectorScreenProps> = ({
  categories,
  onAddCategory,
  onBackToCatalogue,
}) => {
  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const [name, setName] = useState('');
  const [caption, setCaption] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(sortedCategories[0]?.name || 'Uncategorized');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [sectionError, setSectionError] = useState<string | null>(null);
  
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&w=400&q=80'
  ]);

  const [errors, setErrors] = useState<{ name?: string; price?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleAddMockImage = () => {
    if (images.length >= 10) {
      return;
    }
    const sampleImgs = [
      'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80'
    ];
    const nextImg = sampleImgs[images.length % sampleImgs.length];
    setImages(prev => [...prev, nextImg]);
  };

  const handleRemoveImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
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

  const handleCreateSection = () => {
    const res = onAddCategory(newCategoryName);
    if (!res.ok) {
      setSectionError(res.error || 'Invalid section name.');
      return;
    }
    setCategory(newCategoryName.trim());
    setIsAddingCategory(false);
    setNewCategoryName('');
    setSectionError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let newErrors: { name?: string; price?: string } = {};

    if (!name.trim()) {
      newErrors.name = 'Product name is required.';
    }
    if (!price.trim() || isNaN(Number(price)) || Number(price) <= 0) {
      newErrors.price = 'Valid numeric price in ₹ is required.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    // Simulate ImageStorage copy and save with progress indicator
    setTimeout(() => {
      setIsSaving(false);
      setSuccessMessage('Product saved successfully! Copied images to private storage.');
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
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <Plus className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Add Product Screen (Multiple Images)</h1>
            <p className="text-xs text-slate-400">Photo Picker multi-select, cover setting, dynamic sections & inline validation</p>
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

      {successMessage && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl text-emerald-300 text-xs font-semibold flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-4">
          {/* Product Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Product Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); if (errors.name) setErrors({ ...errors, name: undefined }); }}
              placeholder="e.g. Articulated Crystal Dragon"
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
            {errors.name && (
              <p className="text-xs text-rose-400 mt-1 flex items-center space-x-1">
                <AlertCircle className="w-3 h-3" />
                <span>{errors.name}</span>
              </p>
            )}
          </div>

          {/* Caption */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Caption / Short Description</label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Describe the 3D print model features..."
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
          </div>

          {/* Price & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Price in ₹ (INR) *</label>
              <input
                type="number"
                value={price}
                onChange={(e) => { setPrice(e.target.value); if (errors.price) setErrors({ ...errors, price: undefined }); }}
                placeholder="2500"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
              {errors.price && (
                <p className="text-xs text-rose-400 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.price}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Section / Category</label>
              <select
                value={isAddingCategory ? 'ADD_NEW' : category}
                onChange={(e) => {
                  if (e.target.value === 'ADD_NEW') {
                    setIsAddingCategory(true);
                    setSectionError(null);
                  } else {
                    setIsAddingCategory(false);
                    setCategory(e.target.value);
                  }
                }}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              >
                {sortedCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
                <option value="Uncategorized">Uncategorized</option>
                <option value="ADD_NEW">+ Add new section...</option>
              </select>
            </div>
          </div>

          {isAddingCategory && (
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-2 animate-fadeIn">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (sectionError) setSectionError(null);
                  }}
                  placeholder="New section name..."
                  className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs"
                />
                <button
                  type="button"
                  onClick={handleCreateSection}
                  className="px-4 py-2 bg-[#1E6FEB] text-white text-xs font-semibold rounded-xl"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCategory(false);
                    setSectionError(null);
                  }}
                  className="px-3 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
              </div>
              {sectionError && (
                <p className="text-xs text-rose-400 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{sectionError}</span>
                </p>
              )}
            </div>
          )}

          {/* Multiple Images Picker & Horizontal Thumbnails */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">
                Product Images ({images.length}/10 max)
              </label>
              <button
                type="button"
                onClick={handleAddMockImage}
                disabled={images.length >= 10 || isSaving}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center space-x-1"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>+ Pick Photos</span>
              </button>
            </div>

            <div className="flex overflow-x-auto space-x-3 pb-2 scrollbar-none">
              {images.map((imgUrl, index) => (
                <div key={index} className="relative w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 group">
                  <img src={imgUrl} alt={`Thumb ${index}`} className="w-full h-full object-cover" />
                  
                  {/* Cover badge */}
                  {index === 0 && (
                    <span className="absolute top-1 left-1 bg-[#1E6FEB] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                      Cover
                    </span>
                  )}

                  {/* Actions overlay */}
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
                      onClick={() => handleRemoveImage(index)}
                      className="p-1 bg-rose-600 text-white rounded-full shadow"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
              {images.length === 0 && (
                <div className="w-full py-8 text-center border border-dashed border-slate-800 rounded-2xl text-xs text-slate-500">
                  No images selected. Click "+ Pick Photos" to select from Photo Picker.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit Actions & Saving Progress Indicator */}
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
            <span>{isSaving ? 'Copying & Saving...' : 'Save Product'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
