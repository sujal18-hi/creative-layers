import React, { useState } from 'react';
import {
  X,
  MessageCircle,
  Building2,
  Copy,
  Check,
  ShieldCheck,
  Image as ImageIcon,
  AlertTriangle,
  Smartphone,
} from 'lucide-react';
import { BusinessProfile, Product } from '../types';
import {
  buildProductWhatsAppMessage,
  formatIndianRupees,
  getProductShareImages,
} from '../utils/whatsappShare';

interface WhatsAppShareModalProps {
  product: Product | null;
  businessProfile: BusinessProfile;
  onClose: () => void;
  onShareSuccess?: (message: string) => void;
}

type ShareTarget = 'whatsapp' | 'whatsapp_business' | 'system_chooser';

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  product,
  businessProfile,
  onClose,
  onShareSuccess,
}) => {
  const [simulateWhatsAppMissing, setSimulateWhatsAppMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dispatchNotice, setDispatchNotice] = useState<{
    type: 'success' | 'fallback';
    text: string;
  } | null>(null);

  if (!product) return null;

  const images = getProductShareImages(product);
  const shareMessage = buildProductWhatsAppMessage(product, businessProfile);
  const intentAction =
    images.length > 1 ? 'Intent.ACTION_SEND_MULTIPLE' : 'Intent.ACTION_SEND';

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleDispatchShare = async (target: ShareTarget) => {
    await handleCopyText();

    if (
      (target === 'whatsapp' || target === 'whatsapp_business') &&
      simulateWhatsAppMissing
    ) {
      const msg =
        'WhatsApp is not installed. Falling back to system share sheet with granted FileProvider URIs.';
      setDispatchNotice({ type: 'fallback', text: msg });
      onShareSuccess?.(msg);
      return;
    }

    if (target === 'system_chooser' && typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: shareMessage,
        });
        const msg = `Shared "${product.name}" via system share sheet`;
        setDispatchNotice({ type: 'success', text: msg });
        onShareSuccess?.(msg);
        return;
      } catch {
        // User cancelled or frame blocked Web Share API; keep inline confirmation
      }
    }

    const label =
      target === 'whatsapp'
        ? 'WhatsApp (com.whatsapp)'
        : target === 'whatsapp_business'
        ? 'WhatsApp Business (com.whatsapp.w4b)'
        : 'System Share Sheet';

    const msg = `Prepared ${intentAction} for ${label} with ${images.length} FileProvider image URI${
      images.length === 1 ? '' : 's'
    } + message copied.`;
    setDispatchNotice({ type: 'success', text: msg });
    onShareSuccess?.(msg);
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
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Share Product to WhatsApp
              </h2>
              <p className="text-xs text-slate-400">
                FileProvider multi-image share • {product.name} ({formatIndianRupees(product.price)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
            aria-label="Close share sheet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-200">
          {/* Attached Images via FileProvider */}
          <div className="bg-slate-800/50 border border-slate-700/80 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <ImageIcon className="w-4 h-4 text-blue-400" />
                <span>Attached Images ({images.length})</span>
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-lg bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  {intentAction}
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>FLAG_GRANT_READ_URI_PERMISSION</span>
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-3 overflow-x-auto pb-1">
              {images.map((src, idx) => (
                <div
                  key={`${src}-${idx}`}
                  className="flex-shrink-0 w-24 space-y-1.5"
                >
                  <div className="w-24 h-20 rounded-xl overflow-hidden bg-slate-950 border border-slate-700 relative">
                    <img
                      src={src}
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-950/85 text-slate-200">
                      {idx === 0 ? 'Cover' : `#${idx + 1}`}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-400 truncate">
                    content://.../product_{idx + 1}.jpg
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Formatted WhatsApp Caption Preview */}
          <div className="bg-emerald-950/25 border border-emerald-500/35 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Message Payload (Name, ₹ Price, Caption, Business Name & Phone)
              </span>
              <button
                type="button"
                onClick={handleCopyText}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="text-xs text-slate-100 whitespace-pre-wrap font-sans bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 leading-relaxed">
              {shareMessage}
            </pre>
          </div>

          {/* Missing WhatsApp Simulation Toggle */}
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 cursor-pointer">
            <div className="flex items-center space-x-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-white">Simulate WhatsApp Not Installed</p>
                <p className="text-[11px] text-slate-400">
                  Verifies graceful fallback to Android System Share Sheet
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={simulateWhatsAppMissing}
              onChange={(e) => {
                setSimulateWhatsAppMissing(e.target.checked);
                setDispatchNotice(null);
              }}
              className="w-4 h-4 accent-[#1E6FEB] rounded cursor-pointer"
            />
          </label>

          {dispatchNotice && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center space-x-2 animate-fadeIn ${
                dispatchNotice.type === 'fallback'
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                  : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              }`}
            >
              {dispatchNotice.type === 'fallback' ? (
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              ) : (
                <Check className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{dispatchNotice.text}</span>
            </div>
          )}

          {/* Share Targets */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleDispatchShare('whatsapp')}
              className="flex items-center justify-center space-x-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-900/30 transition-all active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatchShare('whatsapp_business')}
              className="flex items-center justify-center space-x-2 px-4 py-3 bg-teal-700 hover:bg-teal-600 text-white rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95"
            >
              <Building2 className="w-4 h-4" />
              <span>WhatsApp Business</span>
            </button>
            <button
              type="button"
              onClick={() => handleDispatchShare('system_chooser')}
              className="flex items-center justify-center space-x-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl font-bold text-xs transition-all active:scale-95"
            >
              <Smartphone className="w-4 h-4 text-blue-400" />
              <span>System Share Sheet</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
