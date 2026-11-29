import { Product } from '../types';

/**
 * Formats a permanent numeric product ID:
 * - 1 -> "PD 001"
 * - 12 -> "PD 012"
 * - 105 -> "PD 105"
 * - 999 -> "PD 999"
 * - 1000 -> "PD 1000"
 */
export function formatProductId(number: number): string {
  const safe = Math.max(1, Math.floor(Number.isFinite(number) ? number : 1));
  return `PD ${String(safe).padStart(3, '0')}`;
}

/**
 * Matches a product's numeric ID against search input such as:
 * "pd 003", "PD 003", "pd003", "pd 3", "003", or "3".
 */
export function matchesProductIdQuery(productNumber: number, rawQuery: string): boolean {
  if (!Number.isFinite(productNumber) || productNumber <= 0) return false;
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const formatted = formatProductId(productNumber).toLowerCase(); // e.g. "pd 003"
  const compactFormatted = formatted.replace(/\s+/g, ''); // e.g. "pd003"
  const compactQuery = q.replace(/\s+/g, '');
  const numericStr = String(Math.floor(productNumber)); // e.g. "3"
  const unpaddedWithPrefix = `pd ${numericStr}`;
  const unpaddedCompact = `pd${numericStr}`;

  return (
    formatted.includes(q) ||
    compactFormatted.includes(compactQuery) ||
    numericStr.includes(q) ||
    unpaddedWithPrefix.includes(q) ||
    unpaddedCompact.includes(compactQuery)
  );
}

/**
 * Non-destructive migration helper for existing product lists & old backups:
 * - Preserves any valid existing positive productNumber values.
 * - Assigns sequential productNumbers in ascending `createdAt` order (oldest = PD 001)
 *   to products lacking a productNumber.
 * - Returns updated products plus `lastUsedProductNumber = max(storedCounter, highestAssigned)`
 *   so deleted product IDs are never reused.
 */
export function migrateProductsWithIds(
  products: Partial<Product>[],
  storedCounter = 0
): { products: Product[]; lastUsedProductNumber: number } {
  const normalizedBase = products.map((raw, idx) => ({
    raw,
    idx,
    createdAt: typeof raw.createdAt === 'number' && !Number.isNaN(raw.createdAt) ? raw.createdAt : Date.now() + idx,
    existingNumber:
      typeof raw.productNumber === 'number' && Number.isInteger(raw.productNumber) && raw.productNumber > 0
        ? raw.productNumber
        : 0,
  }));

  const usedNumbers = new Set<number>();
  let highestAssigned = 0;

  for (const item of normalizedBase) {
    if (item.existingNumber > 0 && !usedNumbers.has(item.existingNumber)) {
      usedNumbers.add(item.existingNumber);
      if (item.existingNumber > highestAssigned) {
        highestAssigned = item.existingNumber;
      }
    } else {
      item.existingNumber = 0;
    }
  }

  let nextCursor = Math.max(highestAssigned, Math.max(0, Math.floor(storedCounter)));
  // Assign missing productNumbers in createdAt ascending order (oldest first)
  const missingSorted = normalizedBase
    .filter((item) => item.existingNumber === 0)
    .sort((a, b) => a.createdAt - b.createdAt || a.idx - b.idx);

  for (const item of missingSorted) {
    // If migrating a completely unnumbered set (highestAssigned == 0 && storedCounter == 0), starts at 1 (PD 001)
    nextCursor += 1;
    while (usedNumbers.has(nextCursor)) {
      nextCursor += 1;
    }
    item.existingNumber = nextCursor;
    usedNumbers.add(nextCursor);
    if (nextCursor > highestAssigned) {
      highestAssigned = nextCursor;
    }
  }

  const migrated: Product[] = normalizedBase.map(({ raw, existingNumber, createdAt }) => ({
    id: raw.id || `prod-${createdAt}`,
    productNumber: existingNumber,
    name: raw.name || 'Untitled Product',
    category: raw.category || 'Uncategorized',
    description: raw.description ?? '',
    material: raw.material || 'PLA',
    layerHeight: raw.layerHeight ?? '0.2mm',
    infill: raw.infill ?? '20%',
    printTime: raw.printTime ?? '—',
    dimensions: raw.dimensions ?? '—',
    weight: raw.weight ?? '—',
    nozzleTemp: raw.nozzleTemp ?? '—',
    bedTemp: raw.bedTemp ?? '—',
    supportNeeded: Boolean(raw.supportNeeded),
    postProcessing: raw.postProcessing ?? '',
    imageUrl: raw.imageUrl ?? '',
    secondaryImages: Array.isArray(raw.secondaryImages) ? raw.secondaryImages : [],
    featured: Boolean(raw.featured),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    price: typeof raw.price === 'number' && !Number.isNaN(raw.price) ? raw.price : Number(raw.price) || 0,
    createdAt,
  }));

  const lastUsedProductNumber = Math.max(storedCounter, highestAssigned);
  return { products: migrated, lastUsedProductNumber };
}
