import { BusinessProfile, Product } from '../types';

export function formatIndianRupees(num?: number | null): string {
  if (num == null || isNaN(num)) return '₹0';
  const rounded = Math.round(num);
  const nStr = rounded.toString();
  if (nStr.length <= 3) return `₹${nStr}`;
  const lastThree = nStr.substring(nStr.length - 3);
  const otherNumbers = nStr.substring(0, nStr.length - 3);
  const formattedOther = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `₹${formattedOther},${lastThree}`;
}

export function validateIndianPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null; // optional when left empty
  const cleaned = trimmed.replace(/[\s\-()]/g, '');
  const indianPhoneRegex = /^(\+91|91|0)?[6-9]\d{9}$/;
  if (!indianPhoneRegex.test(cleaned)) {
    return 'Enter a valid 10-digit Indian phone number (e.g. +91 98765 43210)';
  }
  return null;
}

export function getProductShareImages(product: Product): string[] {
  const list = [product.imageUrl, ...(product.secondaryImages ?? [])].filter(
    (url): url is string => Boolean(url && url.trim())
  );
  return Array.from(new Set(list));
}

export function buildWhatsAppShareFooter(profile: BusinessProfile): string {
  const brandName = profile.name.trim() || 'Creative Layers';
  const phone = profile.phone.trim();
  const lines = [phone ? `— *${brandName}* (${phone})` : `— *${brandName}*`];
  if (profile.address.trim()) {
    lines.push(`Address: ${profile.address.trim()}`);
  }
  return lines.join('\n');
}

export function buildProductWhatsAppMessage(
  product: Product,
  profile: BusinessProfile
): string {
  const safeNum = typeof product.productNumber === 'number' && product.productNumber > 0 ? product.productNumber : 0;
  const parts = [
    `*${product.name}*`,
    ...(safeNum > 0 ? [`ID: PD ${String(safeNum).padStart(3, '0')}`] : []),
    `Price: ${formatIndianRupees(product.price)}`,
  ];
  if (product.description.trim()) {
    parts.push('', product.description.trim());
  }
  parts.push('', buildWhatsAppShareFooter(profile));
  return parts.join('\n');
}
