import { BusinessProfile, CategorySection, OrderNote, Product } from '../types';
import { migrateProductsWithIds } from './productId';
import { createZipBlob, readZipEntries, ZipEntryInput } from './zipArchive';

export const BACKUP_APP_ID = 'com.creativelayers.catalogue';
export const BACKUP_APP_VERSION = '1.0.0';
export const BACKUP_SCHEMA_VERSION = 2;

export interface WebBackupManifest {
  appId: string;
  appVersion: string;
  schemaVersion: number;
  createdAt: string;
  counts: {
    products: number;
    categories: number;
    images: number;
    orderNotes: number;
    hasLogo: boolean;
  };
}

export interface BackupAppPayload {
  products: Product[];
  categories: CategorySection[];
  orderNotes: OrderNote[];
  businessProfile: BusinessProfile;
  favorites: string[];
  pdfList: string[];
  lastUsedProductNumber?: number;
}

export interface BackupExportResult {
  blob: Blob;
  filename: string;
  manifest: WebBackupManifest;
}

export interface BackupInspectionResult {
  manifest: WebBackupManifest;
  payload: BackupAppPayload;
}

function dataUrlToBytes(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { mime, bytes };
}

function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function mimeToExt(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
}

function extToMime(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function createBackupArchive(payload: BackupAppPayload): BackupExportResult {
  const encoder = new TextEncoder();
  const entries: ZipEntryInput[] = [];
  let imageFileCount = 0;

  // Extract inline data-URL images into ZIP `images/` folder and keep relative refs in DB snapshot
  const serializedProducts = payload.products.map((product) => {
    const coverInfo = dataUrlToBytes(product.imageUrl);
    let imageRef = product.imageUrl;
    if (coverInfo) {
      const ext = mimeToExt(coverInfo.mime);
      const entryName = `images/${product.id}_cover.${ext}`;
      entries.push({ name: entryName, data: coverInfo.bytes });
      imageRef = entryName;
    }
    if (product.imageUrl) imageFileCount++;

    const secondaryRefs = (product.secondaryImages ?? []).map((sec, idx) => {
      const secInfo = dataUrlToBytes(sec);
      if (sec) imageFileCount++;
      if (secInfo) {
        const ext = mimeToExt(secInfo.mime);
        const entryName = `images/${product.id}_${idx + 1}.${ext}`;
        entries.push({ name: entryName, data: secInfo.bytes });
        return entryName;
      }
      return sec;
    });

    return {
      ...product,
      imageUrl: imageRef,
      secondaryImages: secondaryRefs,
    };
  });

  // Extract business logo into `logo/`
  let logoRef = payload.businessProfile.logoUrl;
  let hasLogo = false;
  if (payload.businessProfile.logoUrl) {
    hasLogo = true;
    const logoInfo = dataUrlToBytes(payload.businessProfile.logoUrl);
    if (logoInfo) {
      const ext = mimeToExt(logoInfo.mime);
      const logoEntry = `logo/business_logo.${ext}`;
      entries.push({ name: logoEntry, data: logoInfo.bytes });
      logoRef = logoEntry;
    }
  }

  const dbSnapshot: BackupAppPayload = {
    products: serializedProducts,
    categories: payload.categories,
    orderNotes: payload.orderNotes,
    businessProfile: {
      ...payload.businessProfile,
      logoUrl: logoRef,
    },
    favorites: payload.favorites,
    pdfList: payload.pdfList,
    lastUsedProductNumber: payload.lastUsedProductNumber,
  };

  const manifest: WebBackupManifest = {
    appId: BACKUP_APP_ID,
    appVersion: BACKUP_APP_VERSION,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    counts: {
      products: payload.products.length,
      categories: payload.categories.length,
      images: imageFileCount,
      orderNotes: payload.orderNotes.length,
      hasLogo,
    },
  };

  entries.unshift({
    name: 'database/creative_layers_catalogue.json',
    data: encoder.encode(JSON.stringify(dbSnapshot, null, 2)),
  });

  entries.unshift({
    name: 'manifest.json',
    data: encoder.encode(JSON.stringify(manifest, null, 2)),
  });

  const blob = createZipBlob(entries);
  const stamp = new Date()
    .toISOString()
    .replace(/[-:T]/g, '')
    .slice(0, 14);
  const filename = `CreativeLayers_Backup_${stamp}.zip`;

  return { blob, filename, manifest };
}

export async function inspectBackupArchive(file: File): Promise<BackupInspectionResult> {
  if (!file || file.size === 0) {
    throw new Error('Selected file is empty.');
  }

  const buffer = await file.arrayBuffer();
  const entries = readZipEntries(buffer);
  const decoder = new TextDecoder('utf-8');

  const manifestBytes = entries.get('manifest.json');
  if (!manifestBytes) {
    throw new Error('Missing manifest.json. This is not a Creative Layers backup file.');
  }

  let manifest: WebBackupManifest;
  try {
    manifest = JSON.parse(decoder.decode(manifestBytes));
  } catch {
    throw new Error('Corrupt manifest.json inside the backup archive.');
  }

  if (manifest.appId !== BACKUP_APP_ID) {
    throw new Error(
      `Wrong backup file: expected "${BACKUP_APP_ID}", found "${manifest.appId || 'unknown'}".`
    );
  }
  if (
    typeof manifest.schemaVersion !== 'number' ||
    manifest.schemaVersion <= 0 ||
    manifest.schemaVersion > BACKUP_SCHEMA_VERSION
  ) {
    throw new Error(`Unsupported backup schema version (${manifest.schemaVersion}).`);
  }

  const dbBytes = entries.get('database/creative_layers_catalogue.json');
  if (!dbBytes) {
    throw new Error('Missing database snapshot inside the backup ZIP.');
  }

  let rawDb: Partial<BackupAppPayload>;
  try {
    rawDb = JSON.parse(decoder.decode(dbBytes));
  } catch {
    throw new Error('Corrupt database JSON inside the backup ZIP.');
  }

  if (!Array.isArray(rawDb.products) || !Array.isArray(rawDb.categories) || !Array.isArray(rawDb.orderNotes)) {
    throw new Error('Backup database structure is incomplete or damaged.');
  }

  // Rehydrate image and logo paths from the ZIP entries so every path remains valid after restore
  const rehydratePath = (ref: string | null | undefined): string => {
    if (!ref) return '';
    if (ref.startsWith('images/') || ref.startsWith('logo/')) {
      const archivedBytes = entries.get(ref);
      if (archivedBytes) {
        return bytesToDataUrl(archivedBytes, extToMime(ref));
      }
      return '';
    }
    return ref;
  };

  const rawProductsWithPaths = rawDb.products.map((p) => ({
    ...p,
    imageUrl: rehydratePath(p.imageUrl),
    secondaryImages: (p.secondaryImages ?? [])
      .map((sec) => rehydratePath(sec))
      .filter(Boolean),
  }));

  const migrated = migrateProductsWithIds(
    rawProductsWithPaths,
    typeof rawDb.lastUsedProductNumber === 'number' ? rawDb.lastUsedProductNumber : 0
  );

  const rawProfile = rawDb.businessProfile ?? {
    name: 'Creative Layers',
    logoUrl: null,
    phone: '',
    address: '',
  };

  const restoredLogo = rawProfile.logoUrl ? rehydratePath(rawProfile.logoUrl) || null : null;

  const payload: BackupAppPayload = {
    products: migrated.products,
    categories: rawDb.categories,
    orderNotes: rawDb.orderNotes,
    businessProfile: {
      name: rawProfile.name || 'Creative Layers',
      logoUrl: restoredLogo,
      phone: rawProfile.phone || '',
      address: rawProfile.address || '',
    },
    favorites: Array.isArray(rawDb.favorites) ? rawDb.favorites : [],
    pdfList: Array.isArray(rawDb.pdfList) ? rawDb.pdfList : [],
    lastUsedProductNumber: migrated.lastUsedProductNumber,
  };

  return { manifest, payload };
}
