import React, { useState, useEffect, useRef } from 'react';
import { Product, CategorySection, CategoryType, MaterialType } from '../types';
import { formatProductId } from '../utils/productId';
import { X, Plus, Layers, AlertCircle, ImagePlus, Star, Save } from 'lucide-react';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategorySection[];
  editingProduct?: Product | null;
  nextProductNumber?: number;
  onAddCategory: (name: string) => { ok: boolean; error?: string };
  onAddProduct: (product: Product) => void;
  onUpdateProduct?: (product: Product) => void;
}

const MATERIALS: MaterialType[] = ['PLA', 'PETG', 'ABS', 'TPU', 'Resin', 'Carbon Fiber Nylon'];
const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80';

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  categories,
  editingProduct = null,
  nextProductNumber = 1,
  onAddCategory,
  onAddProduct,
  onUpdateProduct,
}) => {
  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>(sortedCategories[0]?.name || 'Uncategorized');
  const [isAddingSection, setIsAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [sectionError, setSectionError] = useState<string | null>(null);

  const [description, setDescription] = useState('');
  const [material, setMaterial] = useState<MaterialType>('PLA');
  const [layerHeight, setLayerHeight] = useState('0.2mm');
  const [infill, setInfill] = useState('20% Gyroid');
  const [printTime, setPrintTime] = useState('4 hrs 30 min');
  const [dimensions, setDimensions] = useState('100 x 100 x 50 mm');
  const [weight, setWeight] = useState('120g');
  const [nozzleTemp, setNozzleTemp] = useState('210°C');
  const [bedTemp, setBedTemp] = useState('60°C');
  const [price, setPrice] = useState('2500');
  const [supportNeeded, setSupportNeeded] = useState(false);
  const [postProcessing, setPostProcessing] = useState('None');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [tagsStr, setTagsStr] = useState('custom, 3d-print');

  const [nameError, setNameError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNameError(null);
    setPriceError(null);
    setSectionError(null);
    setIsAddingSection(false);
    setIsSaving(false);

    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category || 'Uncategorized');
      setDescription(editingProduct.description);
      setMaterial(editingProduct.material);
      setLayerHeight(editingProduct.layerHeight);
      setInfill(editingProduct.infill);
      setPrintTime(editingProduct.printTime);
      setDimensions(editingProduct.dimensions);
      setWeight(editingProduct.weight);
      setNozzleTemp(editingProduct.nozzleTemp);
      setBedTemp(editingProduct.bedTemp);
      setPrice(String(editingProduct.price));
      setSupportNeeded(editingProduct.supportNeeded);
      setPostProcessing(editingProduct.postProcessing);
      setTagsStr(editingProduct.tags.join(', '));
      const combined = [
        editingProduct.imageUrl,
        ...(editingProduct.secondaryImages ?? []),
      ].filter(Boolean);
      setImages(Array.from(new Set(combined))); // preserve existing (even if > 5), but cap new additions
      setImageUrlInput('');
    } else {
      setName('');
      setCategory(sortedCategories[0]?.name || 'Uncategorized');
      setDescription('');
      setMaterial('PLA');
      setLayerHeight('0.2mm');
      setInfill('20% Gyroid');
      setPrintTime('4 hrs 30 min');
      setDimensions('100 x 100 x 50 mm');
      setWeight('120g');
      setNozzleTemp('210°C');
      setBedTemp('60°C');
      setPrice('2500');
      setSupportNeeded(false);
      setPostProcessing('None');
      setImages([]);
      setImageUrlInput('');
      setTagsStr('custom, 3d-print');
    }
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const handleUploadPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []) as File[];
    e.target.value = '';
    if (files.length === 0) return;

    if (images.length >= 5) {
      alert('Maximum limit of 5 images reached.');
      return;
    }

    const remaining = Math.max(0, 5 - images.length);
    const filesToAdd = files.slice(0, remaining);
    if (files.length > remaining) {
      alert(`Only the first ${remaining} image(s) were added to stay within the limit of 5 images.`);
    }

    filesToAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1024;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = w / h;
            if (ratio > 1) {
              w = maxDim;
              h = Math.round(maxDim / ratio);
            } else {
              h = maxDim;
              w = Math.round(maxDim * ratio);
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setImages((prev) => (prev.length < 5 ? [...prev, dataUrl] : prev));
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed || images.length >= 10) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  };

  const handleSetCover = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(idx, 1);
      return [picked, ...copy];
    });
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddNewSection = () => {
    const res = onAddCategory(newSectionName);
    if (!res.ok) {
      setSectionError(res.error || 'Invalid section name');
      return;
    }
    setCategory(newSectionName.trim());
    setNewSectionName('');
    setSectionError(null);
    setIsAddingSection(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedName = name.trim();
    const parsedPrice = Number(price);

    const nErr = trimmedName ? null : 'Product name is required.';
    const pErr =
      !price.trim() || isNaN(parsedPrice) || parsedPrice <= 0
        ? 'Enter a valid price in ₹.'
        : null;

    setNameError(nErr);
    setPriceError(pErr);
    if (nErr || pErr) return;

    setIsSaving(true);
    const finalImages = images.length > 0 ? images : [DEFAULT_FALLBACK_IMAGE];

    const productPayload: Product = {
      id: editingProduct ? editingProduct.id : `cl-custom-${Date.now()}`,
      productNumber: editingProduct ? editingProduct.productNumber : nextProductNumber,
      name: trimmedName,
      category: category || 'Uncategorized',
      description: description.trim(),
      material,
      layerHeight,
      infill,
      printTime,
      dimensions,
      weight,
      nozzleTemp,
      bedTemp,
      supportNeeded,
      postProcessing: postProcessing.trim(),
      imageUrl: finalImages[0],
      secondaryImages: finalImages.slice(1),
      featured: editingProduct ? editingProduct.featured : false,
      tags: tagsStr
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      price: Math.round(parsedPrice),
      createdAt: editingProduct ? editingProduct.createdAt : Date.now(),
    };

    if (editingProduct && onUpdateProduct) {
      onUpdateProduct(productPayload);
    } else {
      onAddProduct(productPayload);
    }

    setIsSaving(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {editingProduct ? 'Edit 3D Print Model' : 'Add New 3D Print Model'}
              </h3>
              <p className="text-xs text-slate-400">
                Up to 5 images, section assignment & ₹ pricing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-11 h-11 flex items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:text-white transition-all flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-200 text-sm"
        >
          {/* Multi-image picker */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">
                Product Photos ({images.length}/5) • Tap photo to set cover
              </span>
              <button
                type="button"
                disabled={images.length >= 5}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#1E6FEB] hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-semibold rounded-xl transition-all"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{images.length >= 5 ? 'Limit Reached (5/5)' : 'Add Photos'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadPhotos}
                className="hidden"
              />
            </div>

            {images.length > 0 && (
              <div className="flex items-center space-x-2.5 overflow-x-auto pb-1">
                {images.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    onClick={() => handleSetCover(idx)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 cursor-pointer ${
                      idx === 0 ? 'border-amber-400' : 'border-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Upload ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-black flex items-center space-x-0.5">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>Cover</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(idx);
                      }}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1 right-1 p-1 rounded-full bg-slate-950/85 text-white hover:bg-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center space-x-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste an image URL..."
                className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
              <button
                type="button"
                disabled={!imageUrlInput.trim() || images.length >= 10}
                onClick={handleAddImageUrl}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* Read-only permanent Product ID */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Product ID (Permanent • Read-only)
            </span>
            <input
              type="text"
              readOnly
              disabled
              aria-label="Product ID"
              value={
                editingProduct && editingProduct.productNumber > 0
                  ? formatProductId(editingProduct.productNumber)
                  : `Auto-assigned (${formatProductId(nextProductNumber)})`
              }
              className="bg-transparent text-right font-mono font-bold text-xs text-blue-300 cursor-not-allowed focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="e.g. Articulated Mechanical Arm"
                className={`w-full px-3.5 py-2.5 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB] ${
                  nameError ? 'border-rose-500' : 'border-slate-700'
                }`}
              />
              {nameError && (
                <p className="text-xs text-rose-400 mt-1 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3" />
                  <span>{nameError}</span>
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Section / Category *
              </label>
              <select
                value={isAddingSection ? '__ADD_NEW__' : category}
                onChange={(e) => {
                  if (e.target.value === '__ADD_NEW__') {
                    setIsAddingSection(true);
                    setSectionError(null);
                  } else {
                    setIsAddingSection(false);
                    setCategory(e.target.value);
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              >
                {sortedCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                <option value="Uncategorized">Uncategorized</option>
                <option value="__ADD_NEW__">+ Add new section...</option>
              </select>
            </div>
          </div>

          {isAddingSection && (
            <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newSectionName}
                  onChange={(e) => {
                    setNewSectionName(e.target.value);
                    if (sectionError) setSectionError(null);
                  }}
                  placeholder="Enter new section name..."
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
                />
                <button
                  type="button"
                  onClick={handleAddNewSection}
                  className="px-3.5 py-2 bg-[#1E6FEB] hover:bg-blue-600 text-white text-xs font-semibold rounded-lg"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingSection(false);
                    setSectionError(null);
                  }}
                  className="px-3 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg"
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

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Caption / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the print model features..."
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Material *</label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value as MaterialType)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              >
                {MATERIALS.map((mat) => (
                  <option key={mat} value={mat}>
                    {mat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Price (₹ INR) *
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (priceError) setPriceError(null);
                }}
                placeholder="2500"
                className={`w-full px-3.5 py-2.5 bg-slate-800 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB] ${
                  priceError ? 'border-rose-500' : 'border-slate-700'
                }`}
              />
              {priceError && (
                <p className="text-[11px] text-rose-400 mt-1">{priceError}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Layer Height</label>
              <input
                type="text"
                value={layerHeight}
                onChange={(e) => setLayerHeight(e.target.value)}
                placeholder="0.2mm"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Infill</label>
              <input
                type="text"
                value={infill}
                onChange={(e) => setInfill(e.target.value)}
                placeholder="20% Gyroid"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Print Time</label>
              <input
                type="text"
                value={printTime}
                onChange={(e) => setPrintTime(e.target.value)}
                placeholder="4 hrs 30 min"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Dimensions</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="100x100x50 mm"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Weight</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="120g"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Nozzle Temp</label>
              <input
                type="text"
                value={nozzleTemp}
                onChange={(e) => setNozzleTemp(e.target.value)}
                placeholder="210°C"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
              placeholder="custom, gears, functional"
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
            />
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <input
              type="checkbox"
              id="supportNeeded"
              checked={supportNeeded}
              onChange={(e) => setSupportNeeded(e.target.checked)}
              className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-[#1E6FEB] focus:ring-[#1E6FEB]"
            />
            <label htmlFor="supportNeeded" className="text-xs font-medium text-slate-300">
              Requires support structures during 3D printing
            </label>
          </div>

          <div className="sticky bottom-0 bg-slate-900/95 backdrop-blur-md pt-3 pb-2 border-t border-slate-800 flex gap-3 -mx-6 -mb-6 px-6 rounded-b-3xl">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-all active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 min-h-[48px] py-3 bg-[#1E6FEB] hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold shadow-md transition-all flex items-center justify-center space-x-1.5 active:scale-[0.98]"
            >
              {editingProduct ? <Save className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              <span>{editingProduct ? 'Save Changes' : 'Save Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
