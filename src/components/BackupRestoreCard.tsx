import React, { useRef, useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  Share2,
  AlertTriangle,
  CheckCircle2,
  FileArchive,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  BackupAppPayload,
  BackupExportResult,
  BackupInspectionResult,
  createBackupArchive,
  inspectBackupArchive,
} from '../utils/backupRestore';

interface BackupRestoreCardProps {
  payload: BackupAppPayload;
  onRestoreBackup: (restored: BackupAppPayload) => void;
  onShowFeedback?: (message: string) => void;
}

export const BackupRestoreCard: React.FC<BackupRestoreCardProps> = ({
  payload,
  onRestoreBackup,
  onShowFeedback,
}) => {
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [lastExport, setLastExport] = useState<BackupExportResult | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupInspectionResult | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const downloadZipFallback = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCreateBackup = async () => {
    if (isWorking) return;
    setIsWorking(true);
    setErrorBanner(null);

    try {
      const exported = createBackupArchive(payload);
      setLastExport(exported);

      // Use browser File System Access API (mirrors Android SAF CreateDocument) if available
      const win = window as unknown as {
        showSaveFilePicker?: (opts: {
          suggestedName: string;
          types: { description: string; accept: Record<string, string[]> }[];
        }) => Promise<{
          createWritable: () => Promise<{
            write: (data: Blob) => Promise<void>;
            close: () => Promise<void>;
          }>;
        }>;
      };

      let savedViaPicker = false;
      if (typeof win.showSaveFilePicker === 'function') {
        try {
          const handle = await win.showSaveFilePicker({
            suggestedName: exported.filename,
            types: [
              {
                description: 'Creative Layers Backup ZIP',
                accept: { 'application/zip': ['.zip'] },
              },
            ],
          });
          const writable = await handle.createWritable();
          await writable.write(exported.blob);
          await writable.close();
          savedViaPicker = true;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            setIsWorking(false);
            return;
          }
          // Fall back cleanly if restricted inside iframe
        }
      }

      if (!savedViaPicker) {
        downloadZipFallback(exported.blob, exported.filename);
      }

      onShowFeedback?.(
        `Backup exported (${exported.manifest.counts.products} products, ${exported.manifest.counts.images} images)`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to create backup ZIP archive.'
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleShareLastBackup = async () => {
    if (!lastExport) return;
    const file = new File([lastExport.blob], lastExport.filename, {
      type: 'application/zip',
    });

    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      navigator.canShare?.({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: 'Creative Layers Backup',
          text: `Backup archive (${lastExport.manifest.counts.products} products, ${lastExport.manifest.counts.orderNotes} order notes)`,
          files: [file],
        });
        onShowFeedback?.('Shared backup ZIP');
        return;
      } catch {
        // Fallback to download below
      }
    }

    downloadZipFallback(lastExport.blob, lastExport.filename);
    onShowFeedback?.(`Downloaded ${lastExport.filename} for sharing`);
  };

  const handlePickRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsWorking(true);
    setErrorBanner(null);

    try {
      const inspection = await inspectBackupArchive(file);
      setPendingRestore(inspection);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Could not read backup ZIP. The file may be corrupted or invalid.'
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const restored = pendingRestore.payload;
    setPendingRestore(null);
    onRestoreBackup(restored);
  };

  return (
    <div
      id="settings-backup-restore"
      className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Settings • Backup & Restore</h2>
            <p className="text-xs text-slate-400">
              Checkpoints Room DB and bundles database, product images, logo, and manifest.json into a single ZIP.
            </p>
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="p-4 bg-rose-950/50 border border-rose-500/50 rounded-2xl text-rose-200 text-xs font-semibold flex items-start space-x-2.5 animate-fadeIn">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-rose-300">Backup / Restore Error</p>
            <p className="mt-0.5 text-rose-200/90">{errorBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={isWorking}
          onClick={handleCreateBackup}
          className="flex items-center justify-center space-x-2 px-5 py-3.5 bg-[#1E6FEB] hover:bg-blue-600 disabled:opacity-50 text-white rounded-2xl font-bold text-xs shadow-lg shadow-blue-500/20 transition-all active:scale-95"
        >
          <Download className="w-4 h-4" />
          <span>{isWorking ? 'Working...' : 'Backup / Export ZIP'}</span>
        </button>

        <button
          type="button"
          disabled={isWorking}
          onClick={() => restoreInputRef.current?.click()}
          className="flex items-center justify-center space-x-2 px-5 py-3.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 rounded-2xl font-bold text-xs transition-all active:scale-95"
        >
          <Upload className="w-4 h-4 text-emerald-400" />
          <span>Restore from ZIP</span>
        </button>

        <input
          ref={restoreInputRef}
          type="file"
          accept=".zip,application/zip"
          onChange={handlePickRestoreFile}
          className="hidden"
        />
      </div>

      {/* Last Backup Summary + Share Option */}
      {lastExport && (
        <div className="bg-emerald-950/25 border border-emerald-500/35 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fadeIn">
          <div className="flex items-start space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-emerald-300">{lastExport.filename}</p>
              <p className="text-slate-300">
                manifest.json • v{lastExport.manifest.appVersion} •{' '}
                {lastExport.manifest.counts.products} products,{' '}
                {lastExport.manifest.counts.categories} sections,{' '}
                {lastExport.manifest.counts.orderNotes} order notes,{' '}
                {lastExport.manifest.counts.images} image(s)
                {lastExport.manifest.counts.hasLogo ? ' + logo' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleShareLastBackup}
            className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all flex-shrink-0 self-start sm:self-auto"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share ZIP</span>
          </button>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      {pendingRestore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setPendingRestore(null)}
        >
          <div
            className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl shadow-2xl p-6 space-y-5 text-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <FileArchive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Confirm Backup Restore</h3>
                <p className="text-xs text-amber-300">This replaces all current app data</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Restoring from this archive will overwrite your current products, sections, order notes,
              stored images, and business profile, then refresh the app state.
            </p>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Backup Date:</span>
                <span className="font-semibold text-white">
                  {new Date(pendingRestore.manifest.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">App Version:</span>
                <span className="font-semibold text-white">
                  v{pendingRestore.manifest.appVersion} (DB v{pendingRestore.manifest.schemaVersion})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Products / Images:</span>
                <span className="font-semibold text-blue-400">
                  {pendingRestore.manifest.counts.products} products •{' '}
                  {pendingRestore.manifest.counts.images} images
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sections / Order Notes:</span>
                <span className="font-semibold text-emerald-400">
                  {pendingRestore.manifest.counts.categories} sections •{' '}
                  {pendingRestore.manifest.counts.orderNotes} notes
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="flex items-center space-x-1.5 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-900/30 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace & Restart State</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
