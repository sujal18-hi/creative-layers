import React, { useState } from 'react';
import { Image as ImageIcon, ShieldCheck, Cpu, HardDrive, CheckCircle, ArrowLeft, RefreshCw, Trash2, Lock } from 'lucide-react';

interface ImageStorageInspectorScreenProps {
  onBackToCatalogue: () => void;
}

export const ImageStorageInspectorScreen: React.FC<ImageStorageInspectorScreenProps> = ({ onBackToCatalogue }) => {
  const [sampleImages, setSampleImages] = useState([
    { id: 'img-1', name: 'product_gearbox_01.jpg', size: '142 KB', resolution: '1600x1200', path: '/data/data/com.creativelayers.catalogue/files/images/product_gearbox_01.jpg' },
    { id: 'img-2', name: 'product_dragon_02.jpg', size: '198 KB', resolution: '1600x1067', path: '/data/data/com.creativelayers.catalogue/files/images/product_dragon_02.jpg' },
    { id: 'img-3', name: 'business_logo.jpg', size: '64 KB', resolution: '800x800', path: '/data/data/com.creativelayers.catalogue/files/logo/business_logo.jpg' }
  ]);

  const [processingStatus, setProcessingStatus] = useState<string | null>(null);

  const simulateProcessing = () => {
    setProcessingStatus('Processing image on Dispatchers.IO: decoding, downscaling to max 1600px, correcting EXIF, compressing to JPEG @ 85%...');
    setTimeout(() => {
      setProcessingStatus('Success! Image safely stored in app-private internal storage (filesDir/images/). Gallery URI discarded.');
    }, 1500);
  };

  const handleDelete = (id: string) => {
    setSampleImages(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div className="space-y-6 pb-16 text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Private Image Storage Inspector</h1>
            <p className="text-xs text-slate-400">App-private internal storage (filesDir/images/), downscaling, EXIF rotation & JPEG compression</p>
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

      {/* Security Guarantee card */}
      <div className="bg-gradient-to-r from-cyan-950/40 via-slate-900 to-slate-900 border border-cyan-500/30 p-6 rounded-3xl space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
          <span>Never store raw gallery URIs</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          When users pick an image via Photo Picker, <code className="text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded font-mono">ImageStorage.kt</code> copies the stream to <code className="text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded font-mono">filesDir/images/</code> with a unique UUID filename, downscales to max 1600px on the longest side, compresses to JPEG at 85% on <code className="text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded font-mono">Dispatchers.IO</code>, and fixes EXIF orientation.
        </p>
      </div>

      {/* Interactive Simulator */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <span>Test Image Processing Pipeline</span>
        </h3>
        <p className="text-xs text-slate-400">Simulate picking a high-res gallery photo and running the background optimization worker.</p>
        
        <div className="flex items-center space-x-4">
          <button
            onClick={simulateProcessing}
            className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Simulate Image Pick & Save</span>
          </button>
        </div>

        {processingStatus && (
          <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 text-xs text-cyan-300 font-mono animate-fadeIn">
            {processingStatus}
          </div>
        )}
      </div>

      {/* Stored Files List */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2">
          <HardDrive className="w-4 h-4 text-cyan-400" />
          <span>Internal Storage Directory (<code className="font-mono text-xs text-cyan-300">filesDir/images/</code> & <code className="font-mono text-xs text-cyan-300">logo/</code>)</span>
        </h3>

        <div className="space-y-3">
          {sampleImages.map(img => (
            <div key={img.id} className="flex items-center justify-between p-4 bg-slate-950/60 border border-slate-800 rounded-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-400">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">{img.name}</h4>
                  <p className="text-xs font-mono text-slate-400">{img.path}</p>
                </div>
              </div>
              <div className="flex items-center space-x-4 text-xs">
                <span className="text-emerald-400 font-semibold">{img.size}</span>
                <span className="text-slate-400">{img.resolution}</span>
                <button
                  onClick={() => handleDelete(img.id)}
                  className="p-2 bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-400 rounded-xl transition-all"
                  title="Delete file"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {sampleImages.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-xs">
              No images currently stored in internal private storage.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
