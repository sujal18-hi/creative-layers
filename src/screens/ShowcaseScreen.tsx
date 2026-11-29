import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Layers,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  AlertCircle,
} from 'lucide-react';
import { BusinessProfile, CategorySection, Product } from '../types';
import { formatIndianRupees, getProductShareImages } from '../utils/whatsappShare';
import { formatProductId, matchesProductIdQuery } from '../utils/productId';

interface ShowcaseScreenProps {
  products: Product[];
  categories: CategorySection[];
  businessProfile: BusinessProfile;
  onExitShowcase: () => void;
}

const LONG_PRESS_MS = 700;

interface ShowcaseCardProps {
  product: Product;
  onOpenZoom: (images: string[], startIndex: number, title: string) => void;
}

const ShowcaseProductCard: React.FC<ShowcaseCardProps> = ({ product, onOpenZoom }) => {
  const images = useMemo(() => {
    const list = getProductShareImages(product);
    return list.length > 0 ? list : [product.imageUrl];
  }, [product]);

  const [imgIdx, setImgIdx] = useState(0);
  const swipeStartX = useRef<number | null>(null);

  const safeIdx = imgIdx < images.length ? imgIdx : 0;

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setImgIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setImgIdx((prev) => (prev + 1) % images.length);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (swipeStartX.current === null || images.length <= 1) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <article className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
      {/* Swipeable Large Image Stage */}
      <div
        className="relative h-72 sm:h-80 w-full bg-slate-950 overflow-hidden select-none touch-pan-y cursor-pointer group"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={() => onOpenZoom(images, safeIdx, product.name)}
      >
        <img
          src={images[safeIdx]}
          alt={`${product.name} image ${safeIdx + 1}`}
          draggable={false}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />

        {/* Category & Product ID labels */}
        <div className="absolute top-4 left-4 flex items-center space-x-2">
          {product.productNumber > 0 && (
            <span className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl bg-[#1E6FEB]/90 backdrop-blur-md text-white">
              {formatProductId(product.productNumber)}
            </span>
          )}
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md text-slate-100 border border-slate-700/80">
            {product.category || 'Uncategorized'}
          </span>
        </div>

        {/* Tap to enlarge hint */}
        <span className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950/75 backdrop-blur-md text-slate-200 border border-slate-700/80">
          <Maximize2 className="w-4 h-4" />
        </span>

        {/* Swipe arrows for multi-image products */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-slate-700 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-slate-700 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Dot indicators */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImgIdx(i);
                  }}
                  aria-label={`Image ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === safeIdx ? 'w-6 bg-[#1E6FEB]' : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Product Title, Price & Caption (Zero admin controls) */}
      <div className="p-6 sm:p-7 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {product.name}
            </h2>
            <span className="text-xl sm:text-2xl font-black text-[#1E6FEB] flex-shrink-0">
              {formatIndianRupees(product.price)}
            </span>
          </div>
          {product.description.trim() && (
            <p className="text-sm text-slate-300 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span>Material: <strong className="text-slate-200">{product.material}</strong></span>
          <span>•</span>
          <span>Dimensions: <strong className="text-slate-200">{product.dimensions}</strong></span>
        </div>
      </div>
    </article>
  );
};

export const ShowcaseScreen: React.FC<ShowcaseScreenProps> = ({
  products,
  categories,
  businessProfile,
  onExitShowcase,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [zoomGallery, setZoomGallery] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const brandName = businessProfile.name.trim() || 'Creative Layers';

  // Keep screen awake while Showcase mode is active (Screen Wake Lock API)
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const requestWakeLock = async () => {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock) return;
      try {
        const lock = await nav.wakeLock.request('screen');
        if (cancelled) {
          await lock.release();
        } else {
          wakeLock = lock;
        }
      } catch {
        // Silently ignore if iframe policy or battery saver blocks Wake Lock
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    void requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock) {
        void wakeLock.release().catch(() => {});
      }
    };
  }, []);

  // Block browser Back navigation from returning to admin screens while in Showcase mode
  useEffect(() => {
    window.history.pushState({ showcaseLocked: true }, '');
    const handlePopState = () => {
      window.history.pushState({ showcaseLocked: true }, '');
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const clearHoldTimers = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => clearHoldTimers();
  }, []);

  const startLogoLongPress = () => {
    clearHoldTimers();
    holdStartRef.current = Date.now();
    holdIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      setHoldProgress(Math.min(100, Math.round((elapsed / LONG_PRESS_MS) * 100)));
    }, 30);
    holdTimerRef.current = window.setTimeout(() => {
      clearHoldTimers();
      setShowExitConfirm(true);
    }, LONG_PRESS_MS);
  };

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const hasUncategorized = useMemo(
    () =>
      products.some(
        (p) =>
          !p.category ||
          p.category === 'Uncategorized' ||
          !sortedCategories.some((c) => c.name === p.category)
      ),
    [products, sortedCategories]
  );

  const sectionChips = useMemo(
    () => [
      'All',
      ...sortedCategories.map((c) => c.name),
      ...(hasUncategorized ? ['Uncategorized'] : []),
    ],
    [sortedCategories, hasUncategorized]
  );

  const effectiveCategory = sectionChips.includes(selectedCategory)
    ? selectedCategory
    : 'All';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const productCat = p.category || 'Uncategorized';
      const matchesCat = effectiveCategory === 'All' || productCat === effectiveCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        matchesProductIdQuery(p.productNumber, q);
      return matchesCat && matchesSearch;
    });
  }, [products, effectiveCategory, searchQuery]);

  const [headerVisible, setHeaderVisible] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dismiss keyboard and scroll header away on scroll down, bring back on scroll up
  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const curY = window.scrollY;
      const diff = curY - lastScrollY;

      if (Math.abs(diff) > 4) {
        searchInputRef.current?.blur();
      }

      if (curY <= 15) {
        setHeaderVisible(true);
      } else if (diff > 8) {
        setHeaderVisible(false);
      } else if (diff < -8) {
        setHeaderVisible(true);
      }
      lastScrollY = curY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Pressing back while search has text clears it first
  useEffect(() => {
    if (searchQuery) {
      window.history.pushState({ showcaseSearch: true }, '');
      const onPopState = () => {
        if (searchQuery) {
          setSearchQuery('');
        }
      };
      window.addEventListener('popstate', onPopState, { once: true });
      return () => window.removeEventListener('popstate', onPopState);
    }
  }, [searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && searchQuery) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header: Row 1 (logo, name), Row 2 (search bar below), Row 3 (section chips) */}
      <header
        className={`sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-900 transition-transform duration-300 ease-in-out ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="max-w-7xl mx-auto py-2 flex flex-col">
          {/* Row 1: 40dp circular logo + "Creative Layers" (20sp semi-bold) */}
          <div className="flex items-center justify-between gap-3 px-4 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {/* Long-press target on logo */}
              <button
                type="button"
                onPointerDown={startLogoLongPress}
                onPointerUp={clearHoldTimers}
                onPointerLeave={clearHoldTimers}
                onPointerCancel={clearHoldTimers}
                onContextMenu={(e) => e.preventDefault()}
                title="Hold logo to exit Showcase Mode"
                aria-label={`${brandName} logo (long press to exit showcase mode)`}
                className="relative w-10 h-10 rounded-full overflow-hidden bg-[#1E6FEB] flex items-center justify-center shadow-lg shadow-blue-500/20 select-none flex-shrink-0 focus:outline-none"
              >
                {businessProfile.logoUrl ? (
                  <img
                    src={businessProfile.logoUrl}
                    alt={brandName}
                    draggable={false}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Layers className="w-5 h-5 text-white" />
                )}
                {holdProgress > 0 && (
                  <div
                    className="absolute inset-0 rounded-full border-4 border-white/90 animate-pulse"
                    style={{ opacity: Math.max(0.35, holdProgress / 100) }}
                  />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-[20px] font-semibold text-white tracking-tight truncate leading-tight">
                  {brandName}
                </h1>
                <p className="text-[11px] text-slate-400 font-medium truncate">Customer Showcase • Hold logo to exit</p>
              </div>
            </div>
          </div>

          {/* Row 2: Full-width search bar below Row 1 (16dp horiz padding, 48dp height, 24dp rounded corners, light blue-grey fill) */}
          <div className="px-4 py-2">
            <div className="relative w-full h-12 rounded-[24px] bg-[#E8EEF5] flex items-center px-4 shadow-inner">
              <Search className="w-5 h-5 text-slate-500 flex-shrink-0 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    searchInputRef.current?.blur();
                  }
                }}
                placeholder="Search by name or PD number"
                aria-label="Search by name or PD number"
                className="w-full h-full bg-transparent pl-3 pr-2 text-slate-900 placeholder:text-slate-500 text-sm font-medium focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="p-1 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-300/60 transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Row 3: Section Filter Chips */}
          <div className="px-4 py-1">
            <div className="flex overflow-x-auto space-x-2 py-0.5 scrollbar-none">
              {sectionChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedCategory(chip)}
                  className={`whitespace-nowrap px-4 py-1.5 rounded-xl text-xs font-semibold transition-all flex-shrink-0 ${
                    effectiveCategory === chip
                      ? 'bg-[#1E6FEB] text-white shadow-lg shadow-blue-500/20'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Large Customer Cards */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-24 bg-slate-900/50 border border-slate-800 rounded-3xl p-8 space-y-3">
            <Layers className="w-12 h-12 text-slate-600 mx-auto" />
            <h2 className="text-lg font-bold text-white">No matching products</h2>
            <p className="text-sm text-slate-400">
              Try another search term or select a different category chip.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filteredProducts.map((product) => (
              <ShowcaseProductCard
                key={product.id}
                product={product}
                onOpenZoom={(imgs, idx, title) =>
                  setZoomGallery({ images: imgs, index: idx, title })
                }
              />
            ))}
          </div>
        )}
      </main>

      {/* Customer-Only Full-Screen Swipeable Image Lightbox */}
      {zoomGallery && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fadeIn"
          onClick={() => setZoomGallery(null)}
        >
          <div
            className="relative max-w-5xl w-full h-[82vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomGallery.images[zoomGallery.index]}
              alt={zoomGallery.title}
              className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setZoomGallery(null)}
              className="absolute top-2 right-2 p-2.5 bg-slate-900/90 border border-slate-700 text-white rounded-full"
              aria-label="Close full screen view"
            >
              <X className="w-5 h-5" />
            </button>
            {zoomGallery.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setZoomGallery((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.images.length) % prev.images.length,
                          }
                        : null
                    )
                  }
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 border border-slate-700 text-white"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoomGallery((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.images.length,
                          }
                        : null
                    )
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-3 rounded-full bg-slate-900/90 border border-slate-700 text-white"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
          <p className="text-sm font-bold text-slate-300 mt-3">{zoomGallery.title}</p>
        </div>
      )}

      {/* Owner Long-Press Exit Confirmation */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Exit Showcase Mode?</h3>
                <p className="text-xs text-slate-400">
                  Returns to the full management catalogue
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Stay in Showcase
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onExitShowcase();
                }}
                className="px-5 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20"
              >
                Exit Showcase
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
