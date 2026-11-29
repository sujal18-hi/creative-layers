import React, { useState, useRef, useEffect } from 'react';
import { BusinessProfile } from '../types';
import {
  Store,
  Camera,
  Trash2,
  Save,
  Phone,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Info,
  MessageCircle,
  FileText,
  Layers,
  Presentation,
  Settings,
} from 'lucide-react';
import { validateIndianPhone, buildWhatsAppShareFooter } from '../utils/whatsappShare';
import { BackupRestoreCard } from '../components/BackupRestoreCard';
import { BackupAppPayload } from '../utils/backupRestore';

interface ProfileScreenProps {
  profile: BusinessProfile;
  backupPayload: BackupAppPayload;
  onSaveProfile: (updated: BusinessProfile) => void;
  onRestoreBackup: (restored: BackupAppPayload) => void;
  onShowFeedback?: (message: string) => void;
  onOpenPdfBuilder?: () => void;
  onEnterShowcase?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  backupPayload,
  onSaveProfile,
  onRestoreBackup,
  onShowFeedback,
  onOpenPdfBuilder,
  onEnterShowcase,
}) => {
  const [name, setName] = useState(profile.name || 'Creative Layers');
  const [logoUrl, setLogoUrl] = useState<string | null>(profile.logoUrl);
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState(profile.address || '');

  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(profile.name || 'Creative Layers');
    setLogoUrl(profile.logoUrl);
    setPhone(profile.phone || '');
    setAddress(profile.address || '');
  }, [profile]);

  // Copies & downscales picked logo image locally (simulating ImageStorage private storage copy)
  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = width / height;
          if (ratio > 1) {
            width = maxDim;
            height = Math.round(maxDim / ratio);
          } else {
            height = maxDim;
            width = Math.round(maxDim * ratio);
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setLogoUrl(dataUrl);
          setLogoStatus('Logo copied to app private storage');
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const nErr = trimmedName ? null : 'Business name is required.';
    const pErr = validateIndianPhone(phone);

    setNameError(nErr);
    setPhoneError(pErr);

    if (nErr || pErr) return;

    onSaveProfile({
      name: trimmedName,
      logoUrl,
      phone: phone.trim(),
      address: address.trim(),
    });
    setLogoStatus(null);
  };

  const previewProfile: BusinessProfile = {
    name: name.trim() || 'Creative Layers',
    logoUrl,
    phone: phone.trim(),
    address: address.trim(),
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1E6FEB]/20 border border-[#1E6FEB]/40 flex items-center justify-center text-blue-400">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Business Profile</h1>
            <p className="text-xs text-slate-400">
              Stored offline in Room / local storage and applied automatically to the Home top bar, PDF headers, and WhatsApp share footers.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('settings-backup-restore')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="flex items-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl transition-all"
          >
            <Settings className="w-4 h-4 text-indigo-400" />
            <span>Settings & Backup</span>
          </button>
          {onEnterShowcase && (
            <button
              type="button"
              onClick={onEnterShowcase}
              className="flex items-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 text-xs font-bold rounded-xl transition-all active:scale-95"
            >
              <Presentation className="w-4 h-4" />
              <span>Showcase Mode</span>
            </button>
          )}
          {onOpenPdfBuilder && (
            <button
              type="button"
              onClick={onOpenPdfBuilder}
              className="flex items-center space-x-2 px-4 py-2.5 bg-[#1E6FEB] hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all active:scale-95"
            >
              <FileText className="w-4 h-4" />
              <span>Generate PDF Catalogue</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl"
        >
          {/* Circular Logo Picker */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-slate-800">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative w-24 h-24 rounded-full overflow-hidden bg-gradient-to-tr from-[#1E6FEB] via-blue-600 to-indigo-600 flex items-center justify-center border-2 border-slate-700 hover:border-blue-400 shadow-lg transition-all group flex-shrink-0"
              title="Pick business logo"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={previewProfile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Layers className="w-10 h-10 text-white" />
              )}
              <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoFileChange}
              className="hidden"
            />

            <div className="space-y-2 text-center sm:text-left">
              <h3 className="text-sm font-bold text-white">Business Logo (Circular Preview)</h3>
              <p className="text-xs text-slate-400">
                Image is resized and copied directly to private app storage (filesDir/logo).
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{logoUrl ? 'Change Logo' : 'Pick Logo'}</span>
                </button>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoUrl(null);
                      setLogoStatus(null);
                    }}
                    className="px-3 py-2 bg-slate-800 hover:bg-rose-950/60 text-rose-400 text-xs font-semibold rounded-xl border border-slate-700 flex items-center space-x-1.5 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {logoStatus && (
                <p className="text-[11px] text-emerald-400 flex items-center justify-center sm:justify-start space-x-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{logoStatus}</span>
                </p>
              )}
            </div>
          </div>

          {/* Business Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Business Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder="Creative Layers"
              className={`w-full px-4 py-3 bg-slate-950 border rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB] ${
                nameError ? 'border-rose-500' : 'border-slate-800'
              }`}
            />
            {nameError && (
              <p className="text-xs text-rose-400 mt-1.5 flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{nameError}</span>
              </p>
            )}
          </div>

          {/* Phone Number (India validation) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Phone Number (India)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  const val = e.target.value;
                  setPhone(val);
                  if (phoneError) {
                    setPhoneError(validateIndianPhone(val));
                  }
                }}
                placeholder="+91 98765 43210"
                className={`w-full pl-10 pr-4 py-3 bg-slate-950 border rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB] ${
                  phoneError ? 'border-rose-500' : 'border-slate-800'
                }`}
              />
            </div>
            {phoneError ? (
              <p className="text-xs text-rose-400 mt-1.5 flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{phoneError}</span>
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">
                Accepts 10-digit Indian mobile numbers (optional +91, 91, or 0 prefix).
              </p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Business Address
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 12, Maker Studio Complex, Pune, Maharashtra 411004"
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#1E6FEB]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-[#1E6FEB] hover:bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Business Profile</span>
          </button>
        </form>

        {/* Live Previews + About / How to use */}
        <div className="space-y-6">
          {/* Live Branding Preview */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-lg">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Where This Profile Appears
            </h3>

            {/* PDF Header Preview */}
            <div className="bg-white text-slate-900 p-3.5 rounded-2xl space-y-1.5 border border-slate-200">
              <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <FileText className="w-3 h-3" />
                <span>PDF Header Preview</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-900 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {previewProfile.logoUrl ? (
                    <img
                      src={previewProfile.logoUrl}
                      alt={previewProfile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    previewProfile.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-extrabold text-xs text-slate-900 truncate">
                    {previewProfile.name}
                  </p>
                  {previewProfile.phone && (
                    <p className="text-[10px] text-slate-600 truncate">{previewProfile.phone}</p>
                  )}
                </div>
              </div>
            </div>

            {/* WhatsApp Share Footer Preview */}
            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3.5 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Share Footer</span>
              </div>
              <pre className="text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                {buildWhatsAppShareFooter(previewProfile)}
              </pre>
            </div>
          </div>

          {/* About / How to use short card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-lg">
            <div className="flex items-center space-x-2 text-blue-400">
              <Info className="w-4 h-4" />
              <h3 className="text-sm font-bold text-white">About / How to use</h3>
            </div>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">1. Catalogue:</strong> Add 3D print models with photos, materials, and prices in ₹.
              </li>
              <li>
                <strong className="text-white">2. Categories:</strong> Create, rename, reorder, or remove sections safely.
              </li>
              <li>
                <strong className="text-white">3. Order Notes:</strong> Tap the cart icon on products to build customer order notes offline.
              </li>
              <li>
                <strong className="text-white">4. Share & PDF:</strong> Export branded PDF catalogues and copy WhatsApp product messages with your saved footer.
              </li>
            </ul>
            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">
              Offline-first Room database storage — no cloud sync or payment tracking.
            </p>
          </div>
        </div>
      </div>

      {/* Settings: Backup & Restore ZIP */}
      <BackupRestoreCard
        payload={backupPayload}
        onRestoreBackup={onRestoreBackup}
        onShowFeedback={onShowFeedback}
      />
    </div>
  );
};
