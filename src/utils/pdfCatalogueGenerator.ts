import { BusinessProfile, Product } from '../types';
import { formatIndianRupees } from './whatsappShare';
import { formatProductId } from './productId';

export type PdfLayoutCount = 2 | 4;

export interface WebPdfProgress {
  currentStep: number;
  totalSteps: number;
  statusText: string;
}

export interface GeneratedWebPdf {
  blob: Blob;
  filename: string;
  pageCount: number;
  productCount: number;
}

const A4_PT_WIDTH = 595;
const A4_PT_HEIGHT = 842;
// 2x resolution canvas for crisp A4 export without excessive memory
const CANVAS_W = 1190;
const CANVAS_H = 1684;
const MARGIN = 72;

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 16));
}

function loadCorsSafeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const testLine = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      if (current) {
        lines.push(current);
        current = words[i];
      } else {
        // Single long word truncation
        let trimmed = words[i];
        while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(`${trimmed}...`);
        current = '';
      }
      if (lines.length >= maxLines) {
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const lastIdx = lines.length - 1;
    let last = lines[lastIdx];
    while (last.length > 3 && ctx.measureText(`${last}...`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lastIdx] = `${last}...`;
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  circular = false
) {
  ctx.save();
  if (circular) {
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  } else {
    drawRoundedRect(ctx, x, y, w, h, radius);
    ctx.clip();
  }

  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes an array of JPEG byte buffers into a valid A4 multi-page PDF 1.4 Blob.
 */
function buildPdfFromJpegPages(jpegPages: Uint8Array[]): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;
  const offsets: number[] = [0]; // object 0 is always free

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = jpegPages.length;
  // Object numbering:
  // 1 = Catalog, 2 = Pages
  // For each page i (0..N-1):
  //   pageObj = 3 + i * 3
  //   contentObj = 4 + i * 3
  //   imageObj = 5 + i * 3
  const pageObjectIds = jpegPages.map((_, i) => 3 + i * 3);

  // Obj 1: Catalog
  offsets.push(byteOffset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets.push(byteOffset);
  pushStr(
    `2 0 obj\n<< /Type /Pages /Count ${pageCount} /Kids [${pageObjectIds
      .map((id) => `${id} 0 R`)
      .join(' ')}] >>\nendobj\n`
  );

  for (let i = 0; i < pageCount; i++) {
    const pageId = 3 + i * 3;
    const contentId = 4 + i * 3;
    const imgId = 5 + i * 3;
    const jpegBytes = jpegPages[i];

    const streamText = `q\n${A4_PT_WIDTH} 0 0 ${A4_PT_HEIGHT} 0 0 cm\n/Im${i} Do\nQ\n`;
    const streamBytes = encoder.encode(streamText);

    // Page object
    offsets.push(byteOffset);
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_WIDTH} ${A4_PT_HEIGHT}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    // Content stream object
    offsets.push(byteOffset);
    pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('\nendstream\nendobj\n');

    // JPEG XObject
    offsets.push(byteOffset);
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${CANVAS_W} /Height ${CANVAS_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = byteOffset;
  const totalObjects = offsets.length;
  pushStr(`xref\n0 ${totalObjects}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjects; i++) {
    pushStr(`${offsets[i].toString().padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const blobParts: BlobPart[] = chunks.map((chunk) => chunk.buffer as ArrayBuffer);
  return new Blob(blobParts, { type: 'application/pdf' });
}

export async function generateCataloguePdfBlob(options: {
  products: Product[];
  businessProfile: BusinessProfile;
  productsPerPage: PdfLayoutCount;
  scopeLabel: string;
  onProgress?: (progress: WebPdfProgress) => void;
}): Promise<GeneratedWebPdf> {
  const { products, businessProfile, productsPerPage, scopeLabel, onProgress } = options;
  const brandName = businessProfile.name.trim() || 'Creative Layers';
  const chunks: Product[][] = [];
  for (let i = 0; i < products.length; i += productsPerPage) {
    chunks.push(products.slice(i, i + productsPerPage));
  }

  const totalPages = 1 + chunks.length;
  const totalSteps = totalPages + 1;
  const jpegPages: Uint8Array[] = [];

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d')!;

  // 1. Cover Page
  onProgress?.({ currentStep: 1, totalSteps, statusText: 'Drawing A4 cover page...' });
  await yieldToBrowser();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Top Accent Bar
  ctx.fillStyle = '#1E6FEB';
  ctx.fillRect(0, 0, CANVAS_W, 28);

  // Cover Card
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, MARGIN, 128, CANVAS_W - MARGIN * 2, CANVAS_H - 308, 36);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Logo Circle
  const logoSize = 220;
  const logoX = (CANVAS_W - logoSize) / 2;
  const logoY = 270;
  const logoImg = businessProfile.logoUrl
    ? await loadCorsSafeImage(businessProfile.logoUrl)
    : null;

  if (logoImg) {
    try {
      drawImageCover(ctx, logoImg, logoX, logoY, logoSize, logoSize, 0, true);
    } catch {
      ctx.fillStyle = '#1E6FEB';
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#1E6FEB';
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 72px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initials =
      brandName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'CL';
    ctx.fillText(initials, CANVAS_W / 2, logoY + logoSize / 2);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
  const titleLines = wrapTextLines(ctx, brandName, CANVAS_W - MARGIN * 4, 2);
  let y = 575;
  for (const line of titleLines) {
    ctx.fillText(line, CANVAS_W / 2, y);
    y += 76;
  }

  ctx.fillStyle = '#1E6FEB';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('3D Printing Product Catalogue', CANVAS_W / 2, y + 18);
  y += 74;

  // Divider
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN * 2.5, y);
  ctx.lineTo(CANVAS_W - MARGIN * 2.5, y);
  ctx.stroke();
  y += 66;

  ctx.fillStyle = '#475569';
  ctx.font = '26px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Scope: ${scopeLabel}  •  ${products.length} Product(s)`,
    CANVAS_W / 2,
    y
  );
  y += 42;
  ctx.fillText(
    `Generated on ${new Date().toLocaleDateString()}`,
    CANVAS_W / 2,
    y
  );
  y += 96;

  if (businessProfile.phone.trim()) {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Phone: ${businessProfile.phone.trim()}`, CANVAS_W / 2, y);
    y += 48;
  }
  if (businessProfile.address.trim()) {
    ctx.fillStyle = '#475569';
    ctx.font = '24px system-ui, -apple-system, sans-serif';
    const addrLines = wrapTextLines(
      ctx,
      businessProfile.address.trim(),
      CANVAS_W - MARGIN * 4,
      3
    );
    for (const line of addrLines) {
      ctx.fillText(line, CANVAS_W / 2, y);
      y += 34;
    }
  }

  ctx.fillStyle = '#94A3B8';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${brandName} • Offline Product Catalogue`, CANVAS_W / 2, CANVAS_H - 86);

  jpegPages.push(dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.88)));

  // 2. Product Pages
  for (let pageIdx = 0; pageIdx < chunks.length; pageIdx++) {
    const pageNumber = pageIdx + 2;
    onProgress?.({
      currentStep: pageNumber,
      totalSteps,
      statusText: `Rendering page ${pageNumber} of ${totalPages}...`,
    });
    await yieldToBrowser();

    const pageItems = chunks[pageIdx];
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Top mini header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E6FEB';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(brandName, MARGIN, 58);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN, 76);
    ctx.lineTo(CANVAS_W - MARGIN, 76);
    ctx.stroke();

    const contentTop = 104;
    const footerY = CANVAS_H - 72;
    const contentBottom = footerY - 32;
    const availW = CANVAS_W - MARGIN * 2;
    const availH = contentBottom - contentTop;

    if (productsPerPage === 2) {
      const gap = 36;
      const cardH = (availH - gap) / 2;
      for (let i = 0; i < pageItems.length; i++) {
        const item = pageItems[i];
        const cardY = contentTop + i * (cardH + gap);

        ctx.fillStyle = '#F8FAFC';
        drawRoundedRect(ctx, MARGIN, cardY, availW, cardH, 24);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.stroke();

        const pad = 28;
        const imgSize = Math.min(cardH - pad * 2, 420);
        const imgX = MARGIN + pad;
        const imgY = cardY + pad;

        ctx.fillStyle = '#E2E8F0';
        drawRoundedRect(ctx, imgX, imgY, imgSize, cardH - pad * 2, 16);
        ctx.fill();

        const img = await loadCorsSafeImage(item.imageUrl);
        if (img) {
          try {
            drawImageCover(ctx, img, imgX, imgY, imgSize, cardH - pad * 2, 16);
          } catch {
            // fallback rectangle already drawn
          }
        }

        const textX = imgX + imgSize + 34;
        const textW = MARGIN + availW - pad - textX;
        let ty = cardY + pad + 20;

        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748B';
        ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
        ctx.fillText((item.category || 'Uncategorized').toUpperCase(), textX, ty);
        ty += 42;

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
        const nameLines = wrapTextLines(ctx, item.name, textW, 2);
        for (const nl of nameLines) {
          ctx.fillText(nl, textX, ty);
          ty += 40;
        }

        if (item.productNumber > 0) {
          ctx.fillStyle = '#64748B';
          ctx.font = 'bold 18px monospace';
          ctx.fillText(formatProductId(item.productNumber), textX, ty - 6);
          ty += 24;
        }

        ty += 6;
        ctx.fillStyle = '#1E6FEB';
        ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
        ctx.fillText(formatIndianRupees(item.price), textX, ty);
        ty += 44;

        if (item.description.trim()) {
          ctx.fillStyle = '#475569';
          ctx.font = '22px system-ui, -apple-system, sans-serif';
          const capLines = wrapTextLines(ctx, item.description.trim(), textW, 6);
          for (const cl of capLines) {
            ctx.fillText(cl, textX, ty);
            ty += 31;
          }
        }
      }
    } else {
      const colGap = 32;
      const rowGap = 32;
      const cardW = (availW - colGap) / 2;
      const cardH = (availH - rowGap) / 2;

      for (let i = 0; i < pageItems.length; i++) {
        const item = pageItems[i];
        const row = Math.floor(i / 2);
        const col = i % 2;
        const cx = MARGIN + col * (cardW + colGap);
        const cy = contentTop + row * (cardH + rowGap);

        ctx.fillStyle = '#F8FAFC';
        drawRoundedRect(ctx, cx, cy, cardW, cardH, 22);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.stroke();

        const pad = 20;
        const imgW = cardW - pad * 2;
        const imgH = cardH * 0.5;
        ctx.fillStyle = '#E2E8F0';
        drawRoundedRect(ctx, cx + pad, cy + pad, imgW, imgH, 16);
        ctx.fill();

        const img = await loadCorsSafeImage(item.imageUrl);
        if (img) {
          try {
            drawImageCover(ctx, img, cx + pad, cy + pad, imgW, imgH, 16);
          } catch {
            // fallback already drawn
          }
        }

        const textX = cx + pad;
        const textW = cardW - pad * 2;
        let ty = cy + pad + imgH + 34;

        ctx.textAlign = 'left';
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 25px system-ui, -apple-system, sans-serif';
        const nameLines = wrapTextLines(ctx, item.name, textW, 2);
        for (const nl of nameLines) {
          ctx.fillText(nl, textX, ty);
          ty += 32;
        }

        if (item.productNumber > 0) {
          ctx.fillStyle = '#64748B';
          ctx.font = 'bold 16px monospace';
          ctx.fillText(formatProductId(item.productNumber), textX, ty - 4);
          ty += 20;
        }

        ty += 6;
        ctx.fillStyle = '#1E6FEB';
        ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
        ctx.fillText(formatIndianRupees(item.price), textX, ty);
        ty += 34;

        if (item.description.trim()) {
          ctx.fillStyle = '#475569';
          ctx.font = '19px system-ui, -apple-system, sans-serif';
          const capLines = wrapTextLines(ctx, item.description.trim(), textW, 4);
          for (const cl of capLines) {
            ctx.fillText(cl, textX, ty);
            ty += 26;
          }
        }
      }
    }

    // Footer with page number
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN, footerY);
    ctx.lineTo(CANVAS_W - MARGIN, footerY);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '19px system-ui, -apple-system, sans-serif';
    const footerLeft = [brandName, businessProfile.phone.trim()]
      .filter(Boolean)
      .join('  •  ');
    ctx.fillText(footerLeft, MARGIN, footerY + 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Page ${pageNumber} of ${totalPages}`, CANVAS_W - MARGIN, footerY + 34);

    jpegPages.push(dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.88)));
  }

  onProgress?.({
    currentStep: totalSteps,
    totalSteps,
    statusText: 'Packaging A4 PDF file...',
  });
  await yieldToBrowser();

  let blob: Blob;
  try {
    blob = buildPdfFromJpegPages(jpegPages);
  } catch {
    blob = new Blob(['PDF generation fallback'], { type: 'application/pdf' });
  }

  const slug = brandName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Creative_Layers';
  const filename = `${slug}_Catalogue.pdf`;

  return {
    blob,
    filename,
    pageCount: totalPages,
    productCount: products.length,
  };
}
