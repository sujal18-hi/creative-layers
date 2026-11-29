import React, { useState, useMemo } from 'react';
import { BusinessProfile, CategorySection, Product } from '../types';
import {
  FileText,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  Loader2,
  LayoutGrid,
  Rows2,
  Layers,
  X,
} from 'lucide-react';
import { formatIndianRupees } from '../utils/whatsappShare';
import {
  generateCataloguePdfBlob,
  GeneratedWebPdf,
  PdfLayoutCount,
  WebPdfProgress,
} from '../utils/pdfCatalogueGenerator';

interface PdfBuilderScreenProps {
  products: Product[];
  categories: CategorySection[];
  pdfList: string[];
  businessProfile: BusinessProfile;
  onRemoveFromPdfList: (id: string) => void;
  onClearPdfList: () => void;
  onAddAllToPdf: () => void;
  onShowFeedback?: (message: string) => void;
}

type ExportScope = 'all' | 'sections' | 'queue';

export const PdfBuilderScreen: React.FC<PdfBuilderScreenProps> = ({
  products,
  categories,
  pdfList,
  businessProfile,
  onAddAllToPdf,
  onShowFeedback,
}) => {
  const brandName = businessProfile.name.trim() || 'Creative Layers';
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

  const availableSectionNames = useMemo(
    () => [
      ...sortedCategories.map((c) => c.name),
      ...(hasUncategorized ? ['Uncategorized'] : []),
    ],
    [sortedCategories, hasUncategorized]
  );

  const [scope, setScope] = useState<ExportScope>('all');
  const [selectedSections, setSelectedSections] = useState<string[]>(() =>
    sortedCategories.map((c) => c.name)
  );
  const [productsPerPage, setProductsPerPage] = useState<PdfLayoutCount>(4);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<WebPdfProgress | null>(null);
  const [generatedPdf, setGeneratedPdf] = useState<GeneratedWebPdf | null>(null);

  const effectiveSelectedSections = useMemo(
    () => selectedSections.filter((s) => availableSectionNames.includes(s)),
    [selectedSections, availableSectionNames]
  );

  const includedProducts = useMemo(() => {
    if (scope === 'all') return products;
    if (scope === 'queue') return products.filter((p) => pdfList.includes(p.id));
    return products.filter((p) => {
      const cat = p.category || 'Uncategorized';
      return effectiveSelectedSections.includes(cat);
    });
  }, [scope, products, pdfList, effectiveSelectedSections]);

  const scopeLabel = useMemo(() => {
    if (scope === 'all') return 'All Products';
    if (scope === 'queue') return 'Custom PDF Queue';
    if (effectiveSelectedSections.length === 0) return 'No sections selected';
    return effectiveSelectedSections.join(', ');
  }, [scope, effectiveSelectedSections]);

  const productPages = useMemo(() => {
    const pages: Product[][] = [];
    for (let i = 0; i < includedProducts.length; i += productsPerPage) {
      pages.push(includedProducts.slice(i, i + productsPerPage));
    }
    return pages;
  }, [includedProducts, productsPerPage]);

  const totalPages = 1 + productPages.length;

  const toggleSection = (name: string) => {
    setSelectedSections((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleGeneratePdf = async () => {
    if (includedProducts.length === 0 || isGenerating) return;
    setIsGenerating(true);
    setProgress({ currentStep: 1, totalSteps: totalPages + 1, statusText: 'Starting PDF generator...' });
    setGeneratedPdf(null);

    try {
      const result = await generateCataloguePdfBlob({
        products: includedProducts,
        businessProfile,
        productsPerPage,
        scopeLabel,
        onProgress: setProgress,
      });
      setGeneratedPdf(result);
    } finally {
      setIsGenerating(false);
    }
  };

  const triggerDownload = (pdf: GeneratedWebPdf) => {
    const url = URL.createObjectURL(pdf.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = pdf.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onShowFeedback?.(`Saved ${pdf.filename} to Downloads`);
  };

  const handleSharePdf = async (pdf: GeneratedWebPdf) => {
    const file = new File([pdf.blob], pdf.filename, { type: 'application/pdf' });
    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `${brandName} Product Catalogue`,
          text: `${brandName} PDF Catalogue (${pdf.productCount} products)`,
          files: [file],
        });
        onShowFeedback?.('Shared PDF catalogue');
        return;
      } catch {
        // Fallback to direct download if browser blocks file share in frame
      }
    }
    triggerDownload(pdf);
  };

  const brandInitials =
    brandName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'CL';

  return (
    <div className="space-y-6 pb-16">
      {/* Header Controls (hidden on print) */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1E6FEB] to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">A4 PDF Catalogue Generator</h1>
            <p className="text-xs text-slate-400">
              Offline PdfDocument layout: A4 cover page, 2 or 4 products/page, wrapped captions, page numbers & footer
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Print A4</span>
          </button>
          <button
            type="button"
            disabled={includedProducts.length === 0 || isGenerating}
            onClick={handleGeneratePdf}
            className="px-5 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/25 flex items-center space-x-2 transition-all active:scale-95"
          >
            <FileText className="w-4 h-4" />
            <span>Generate PDF ({includedProducts.length})</span>
          </button>
        </div>
      </div>

      {/* Selection & Layout Options (hidden on print) */}
      <div className="print:hidden bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-5 shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Scope Picker */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Products to Include
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  scope === 'all'
                    ? 'bg-[#1E6FEB] text-white shadow'
                    : 'bg-slate-800 text-slate-300 border border-slate-700 hover:text-white'
                }`}
              >
                All Products ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('sections')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  scope === 'sections'
                    ? 'bg-[#1E6FEB] text-white shadow'
                    : 'bg-slate-800 text-slate-300 border border-slate-700 hover:text-white'
                }`}
              >
                Selected Sections
              </button>
              <button
                type="button"
                onClick={() => setScope('queue')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  scope === 'queue'
                    ? 'bg-[#1E6FEB] text-white shadow'
                    : 'bg-slate-800 text-slate-300 border border-slate-700 hover:text-white'
                }`}
              >
                Saved Queue ({pdfList.length})
              </button>
            </div>

            {scope === 'sections' && (
              <div className="flex flex-wrap gap-2 pt-2">
                {availableSectionNames.map((secName) => {
                  const active = effectiveSelectedSections.includes(secName);
                  return (
                    <button
                      key={secName}
                      type="button"
                      onClick={() => toggleSection(secName)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-blue-500/20 border-blue-500/50 text-blue-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {secName}
                    </button>
                  );
                })}
              </div>
            )}

            {scope === 'queue' && pdfList.length === 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onAddAllToPdf}
                  className="text-xs font-semibold text-blue-400 hover:underline"
                >
                  Queue is empty — Add all catalogue products
                </button>
              </div>
            )}
          </div>

          {/* Layout Per Page Picker */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              2. A4 Product Layout
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProductsPerPage(2)}
                className={`flex items-center justify-center space-x-2 px-4 py-3 rounded-2xl text-xs font-bold border transition-all ${
                  productsPerPage === 2
                    ? 'bg-[#1E6FEB]/20 border-[#1E6FEB] text-white shadow'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Rows2 className="w-4 h-4 text-blue-400" />
                <span>2 Products / Page</span>
              </button>
              <button
                type="button"
                onClick={() => setProductsPerPage(4)}
                className={`flex items-center justify-center space-x-2 px-4 py-3 rounded-2xl text-xs font-bold border transition-all ${
                  productsPerPage === 4
                    ? 'bg-[#1E6FEB]/20 border-[#1E6FEB] text-white shadow'
                    : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4 text-blue-400" />
                <span>4 Products / Page</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Previewing <strong className="text-white">{totalPages}</strong> A4 pages ({includedProducts.length} products) • Images downscaled for OOM safety
            </p>
          </div>
        </div>
      </div>

      {/* Live A4 Pages Preview */}
      {includedProducts.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/50 border border-slate-800 rounded-3xl p-8 space-y-3">
          <Layers className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No products selected for PDF</h3>
          <p className="text-xs text-slate-400">
            Select at least one section or switch to All Products to preview and generate your A4 PDF catalogue.
          </p>
        </div>
      ) : (
        <div className="space-y-8 max-w-4xl mx-auto">
          {/* Page 1: A4 Cover Page */}
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:rounded-none print:border-none print:break-after-page">
            <div className="h-3 bg-[#1E6FEB]" />
            <div className="p-10 sm:p-16 flex flex-col items-center text-center space-y-6 bg-slate-50/70 m-6 sm:m-10 rounded-3xl border border-slate-200">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-[#1E6FEB] text-white flex items-center justify-center text-2xl font-black shadow-lg">
                {businessProfile.logoUrl ? (
                  <img
                    src={businessProfile.logoUrl}
                    alt={brandName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  brandInitials
                )}
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {brandName}
                </h2>
                <p className="text-sm font-bold uppercase tracking-widest text-[#1E6FEB]">
                  3D Printing Product Catalogue
                </p>
              </div>

              <div className="w-40 h-px bg-slate-300" />

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  Scope: <strong className="text-slate-900">{scopeLabel}</strong> •{' '}
                  <strong className="text-slate-900">{includedProducts.length}</strong> Product(s)
                </p>
                <p>Generated on {new Date().toLocaleDateString()}</p>
              </div>

              {(businessProfile.phone || businessProfile.address) && (
                <div className="pt-4 space-y-1 text-sm text-slate-700 max-w-md">
                  {businessProfile.phone && (
                    <p className="font-bold text-slate-900">Phone: {businessProfile.phone}</p>
                  )}
                  {businessProfile.address && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {businessProfile.address}
                    </p>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-400 pt-6">
                Page 1 of {totalPages} • Cover Page
              </p>
            </div>
          </div>

          {/* Product Pages (Pages 2..N) */}
          {productPages.map((pageItems, pageIdx) => {
            const pageNum = pageIdx + 2;
            return (
              <div
                key={pageNum}
                className="bg-white text-slate-900 p-8 sm:p-10 rounded-3xl shadow-2xl border border-slate-200 flex flex-col justify-between space-y-6 print:shadow-none print:rounded-none print:border-none print:break-after-page"
              >
                {/* Mini Top Header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="text-xs font-extrabold text-[#1E6FEB] tracking-wide">
                    {brandName}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    A4 Catalogue ({productsPerPage} per page)
                  </span>
                </div>

                {/* Products Layout (2 or 4 per page) */}
                {productsPerPage === 2 ? (
                  <div className="space-y-5">
                    {pageItems.map((p) => (
                      <div
                        key={p.id}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row gap-5"
                      >
                        <div className="w-full sm:w-52 h-44 rounded-xl overflow-hidden bg-slate-200 flex-shrink-0">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {p.category || 'Uncategorized'}
                          </span>
                          <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
                          <p className="text-xl font-black text-[#1E6FEB]">
                            {formatIndianRupees(p.price)}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-normal break-words">
                            {p.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {pageItems.map((p) => (
                      <div
                        key={p.id}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col space-y-3"
                      >
                        <div className="w-full h-40 rounded-xl overflow-hidden bg-slate-200">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-1.5 flex-1">
                          <h3 className="text-sm font-extrabold text-slate-900 line-clamp-2">
                            {p.name}
                          </h3>
                          <p className="text-base font-black text-[#1E6FEB]">
                            {formatIndianRupees(p.price)}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-normal break-words line-clamp-4">
                            {p.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer & Page Numbers */}
                <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {[brandName, businessProfile.phone].filter(Boolean).join(' • ')}
                  </span>
                  <span className="font-bold text-slate-800">
                    Page {pageNum} of {totalPages}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Progress / Ready Modal */}
      {(isGenerating || generatedPdf) && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => {
            if (!isGenerating) setGeneratedPdf(null);
          }}
        >
          <div
            className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl shadow-2xl p-6 space-y-5 text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
                  {isGenerating ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    {isGenerating ? 'Generating A4 PDF Catalogue...' : 'PDF Catalogue Ready'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {isGenerating
                      ? 'Rendering offline on background thread'
                      : `${generatedPdf?.filename} (${generatedPdf?.pageCount} pages)`}
                  </p>
                </div>
              </div>
              {!isGenerating && (
                <button
                  type="button"
                  onClick={() => setGeneratedPdf(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {isGenerating && progress && (
              <div className="space-y-2">
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1E6FEB] transition-all duration-200"
                    style={{
                      width: `${Math.round(
                        (progress.currentStep / Math.max(1, progress.totalSteps)) * 100
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-slate-300 font-medium">{progress.statusText}</p>
              </div>
            )}

            {!isGenerating && generatedPdf && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => handleSharePdf(generatedPdf)}
                  className="w-full py-3 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 flex items-center justify-center space-x-2 transition-all"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share PDF (FileProvider / Sheet)</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerDownload(generatedPdf)}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition-all"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Save to Downloads</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
