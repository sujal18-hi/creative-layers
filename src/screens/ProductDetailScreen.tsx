import React, { useState, useEffect, useRef } from 'react';
import { Product } from '../types';
import {
  ArrowLeft,
  Edit3,
  Share2,
  Trash2,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PriceText } from './DesignSystemScreen';
import { getProductShareImages } from '../utils/whatsappShare';
import { formatProductId } from '../utils/productId';

interface ProductDetailScreenProps {
  product: Product | null;
  onBack: () => void;
  onEdit: (product: Product) => void;
  onShare: (product: Product) => void;
  onDelete: (product: Product) => void;
  onAddToOrderNote: (product: Product) => void;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  onBack,
  onEdit,
  onShare,
  onDelete,
  onAddToOrderNote,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const galleryTouchStartX = useRef<number | null>(null);
  const viewerSwipeStartX = useRef<number | null>(null);
  const pinchStartDistance = useRef<number | null>(null);
  const pinchStartZoom = useRef<number>(1);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  const images = product ? getProductShareImages(product) : [];
  const safeIdx = images.length > 0 ? Math.min(activeIdx, images.length - 1) : 0;
  const thumbnails = images.slice(0, 5);
  const productIdLabel =
    product && product.productNumber > 0 ? formatProductId(product.productNumber) : null;

  useEffect(() => {
    setActiveIdx(0);
    setConfirmDelete(false);
    setViewerOpen(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    window.scrollTo({ top: 0 });
  }, [product?.id]);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [safeIdx, viewerOpen]);

  useEffect(() => {
    if (!viewerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewerOpen(false);
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIdx((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIdx((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewerOpen, images.length]);

  const toggleDoubleTapZoom = () => {
    if (zoom > 1.2) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setZoom(2.5);
    }
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* 1. Top Bar: Back arrow, Product ID, Edit / Share / Red Delete */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Navigate back"
              className="w-12 h-12 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-mono font-bold text-base sm:text-lg text-white truncate">
              {productIdLabel ?? 'Product'}
            </h1>
          </div>

          {product && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(product)}
                aria-label="Edit product"
                title="Edit"
                className="w-12 h-12 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <Edit3 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onShare(product)}
                aria-label="Share product"
                title="Share"
                className="w-12 h-12 flex items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <Share2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete product"
                title="Delete"
                className="w-12 h-12 flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Missing product graceful state */}
      {!product ? (
        <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
          <Layers className="w-14 h-14 text-slate-600 mb-4" />
          <h2 className="text-xl font-bold text-white">Product not found</h2>
          <p className="text-sm text-slate-400 mt-1.5 max-w-sm">
            This product may have been deleted or is no longer available in the catalogue.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 px-5 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Back to Catalogue
          </button>
        </main>
      ) : (
        <>
          <main className="flex-1 max-w-3xl w-full mx-auto pb-28">
            {/* 2. Large Image Gallery: Full width, 4:3, ContentScale.Fit on light background, dots + "2/5" counter */}
            <div
              className="relative w-full aspect-[4/3] bg-slate-100 select-none overflow-hidden"
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  galleryTouchStartX.current = e.touches[0].clientX;
                }
              }}
              onTouchEnd={(e) => {
                if (galleryTouchStartX.current !== null && images.length > 1) {
                  const dx = e.changedTouches[0].clientX - galleryTouchStartX.current;
                  if (Math.abs(dx) > 45) {
                    setActiveIdx((prev) =>
                      dx < 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
                    );
                  }
                }
                galleryTouchStartX.current = null;
              }}
            >
              {images.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setViewerOpen(true)}
                  aria-label="Open full-screen image viewer"
                  className="w-full h-full flex items-center justify-center focus:outline-none"
                >
                  <img
                    src={images[safeIdx]}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </button>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                  <Layers className="w-12 h-12 mb-2" />
                  <span className="text-xs font-medium">No product image available</span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((prev) => (prev - 1 + images.length) % images.length)}
                    aria-label="Previous image"
                    className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/65 hover:bg-slate-900/85 text-white transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((prev) => (prev + 1) % images.length)}
                    aria-label="Next image"
                    className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/65 hover:bg-slate-900/85 text-white transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Counter e.g. "2/5" */}
              {images.length > 0 && (
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-xs font-semibold">
                  {safeIdx + 1}/{images.length}
                </span>
              )}

              {/* Dot indicators */}
              {images.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/45 backdrop-blur-sm">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`rounded-full transition-all ${
                        safeIdx === idx ? 'w-2.5 h-2.5 bg-[#1E6FEB]' : 'w-1.5 h-1.5 bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 3. Thumbnail strip (up to 5) */}
            {thumbnails.length > 0 && (
              <div className="px-4 sm:px-6 pt-3 pb-1 flex items-center gap-2.5 overflow-x-auto">
                {thumbnails.map((src, idx) => {
                  const selected = safeIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-label={`Select thumbnail ${idx + 1}`}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border-2 transition-all ${
                        selected
                          ? 'border-[#1E6FEB] ring-2 ring-[#1E6FEB]/30'
                          : 'border-slate-700 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* 5. Product name (large), price (large, blue), section chip, product ID, and full caption */}
            <div className="px-4 sm:px-6 pt-4 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {product.name}
              </h2>

              <p className="text-2xl sm:text-3xl font-black text-[#1E6FEB]">
                <PriceText price={product.price} />
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-200">
                  {product.category || 'Uncategorized'}
                </span>
                {productIdLabel && (
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-300">
                    {productIdLabel}
                  </span>
                )}
              </div>

              {product.description && (
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line pt-1">
                  {product.description}
                </p>
              )}
            </div>
          </main>

          {/* 6. Sticky Bottom Bar: "Add to order note" (cart icon) + Share */}
          <div className="fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur border-t border-slate-800">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onAddToOrderNote(product)}
                className="flex-1 min-h-[48px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1E6FEB] hover:bg-blue-600 text-white font-bold text-sm transition-colors shadow-lg shadow-blue-500/20 active:scale-[0.98]"
              >
                <ShoppingCart className="w-5 h-5" />
                <span>Add to order note</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(product)}
                className="min-h-[48px] flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition-colors active:scale-[0.98]"
              >
                <Share2 className="w-5 h-5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Delete confirmation dialog */}
          {confirmDelete && (
            <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
                <h3 className="text-base font-bold text-white">
                  Delete {productIdLabel ? `${productIdLabel} - ${product.name}` : product.name}?
                </h3>
                <p className="text-sm text-slate-300">
                  This will permanently delete the product and all its images.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete(product);
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. Full-screen Image Viewer (pinch-to-zoom, double-tap zoom, swipe between images) */}
          {viewerOpen && images.length > 0 && (
            <div className="fixed inset-0 z-50 bg-black flex flex-col select-none">
              <div className="flex items-center justify-between px-4 py-3 z-10">
                <span className="px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                  {safeIdx + 1}/{images.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(1, Number((zoom - 0.5).toFixed(2)));
                      setZoom(next);
                      if (next <= 1) setPan({ x: 0, y: 0 });
                    }}
                    aria-label="Zoom out"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerOpen(false)}
                    aria-label="Close image viewer"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div
                className="relative flex-1 flex items-center justify-center overflow-hidden touch-none"
                onDoubleClick={toggleDoubleTapZoom}
                onMouseDown={(e) => {
                  if (zoom <= 1.05) return;
                  dragStartRef.current = {
                    x: e.clientX,
                    y: e.clientY,
                    panX: pan.x,
                    panY: pan.y,
                  };
                }}
                onMouseMove={(e) => {
                  if (!dragStartRef.current || zoom <= 1.05) return;
                  setPan({
                    x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
                    y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
                  });
                }}
                onMouseUp={() => {
                  dragStartRef.current = null;
                }}
                onMouseLeave={() => {
                  dragStartRef.current = null;
                }}
                onTouchStart={(e) => {
                  if (e.touches.length === 2) {
                    pinchStartDistance.current = getTouchDistance(e.touches);
                    pinchStartZoom.current = zoom;
                    viewerSwipeStartX.current = null;
                  } else if (e.touches.length === 1) {
                    const now = Date.now();
                    if (now - lastTapTimeRef.current < 280) {
                      toggleDoubleTapZoom();
                      lastTapTimeRef.current = 0;
                      return;
                    }
                    lastTapTimeRef.current = now;
                    if (zoom > 1.05) {
                      dragStartRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                        panX: pan.x,
                        panY: pan.y,
                      };
                    } else {
                      viewerSwipeStartX.current = e.touches[0].clientX;
                    }
                  }
                }}
                onTouchMove={(e) => {
                  if (e.touches.length === 2 && pinchStartDistance.current) {
                    const dist = getTouchDistance(e.touches);
                    const nextZoom = Math.min(
                      4,
                      Math.max(1, pinchStartZoom.current * (dist / pinchStartDistance.current))
                    );
                    setZoom(nextZoom);
                    if (nextZoom <= 1.01) setPan({ x: 0, y: 0 });
                  } else if (e.touches.length === 1 && dragStartRef.current && zoom > 1.05) {
                    setPan({
                      x: dragStartRef.current.panX + (e.touches[0].clientX - dragStartRef.current.x),
                      y: dragStartRef.current.panY + (e.touches[0].clientY - dragStartRef.current.y),
                    });
                  }
                }}
                onTouchEnd={(e) => {
                  pinchStartDistance.current = null;
                  dragStartRef.current = null;
                  if (viewerSwipeStartX.current !== null && zoom <= 1.05 && images.length > 1) {
                    const dx = e.changedTouches[0].clientX - viewerSwipeStartX.current;
                    if (Math.abs(dx) > 50) {
                      setActiveIdx((prev) =>
                        dx < 0
                          ? (prev + 1) % images.length
                          : (prev - 1 + images.length) % images.length
                      );
                    }
                  }
                  viewerSwipeStartX.current = null;
                }}
              >
                <img
                  src={images[safeIdx]}
                  alt={product.name}
                  draggable={false}
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  }}
                  className="max-w-full max-h-full object-contain transition-transform duration-75"
                />

                {images.length > 1 && zoom <= 1.05 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((prev) => (prev - 1 + images.length) % images.length)}
                      aria-label="Previous image"
                      className="hidden sm:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIdx((prev) => (prev + 1) % images.length)}
                      aria-label="Next image"
                      className="hidden sm:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
