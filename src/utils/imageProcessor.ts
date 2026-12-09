import type { DocumentSlotSpec } from '../data/exams';
import { removePhotoBackgroundToWhite } from './bgRemover';

export interface EditSettings {
  zoom: number; // 0.5 to 4.0 (1 = cover crop box)
  panX: number; // normalized fraction of frame width (-1 to 1+)
  panY: number; // normalized fraction of frame height (-1 to 1+)
  rot90: number; // 0, 1, 2, 3 (90-degree increments)
  tiltDeg: number; // -15 to 15 fine straighten
  flipH: boolean;
  brightness: number; // -40 to 40
  contrast: number; // -40 to 60
  paperClean: number; // 0 to 100 (for signatures/thumbs/white bg)
  bgRemoveStrength: number; // 0 to 100 (on-device passport wall-to-white removal)
  pureInkBW: boolean; // convert cleaned signature/thumb to crisp B&W
  whiteBorder: boolean;
  nameDateEnabled: boolean;
  candidateName: string;
  photoDate: string; // e.g. "08/12/2026"
  targetKB: number; // desired target KB inside [minKB, maxKB]
}

export interface ProcessedResult {
  blob: Blob;
  previewUrl: string;
  sizeBytes: number;
  sizeKB: number;
  widthPx: number;
  heightPx: number;
  qualityUsed: number;
  paddedToMin: boolean;
  scaledToFitMax: boolean;
}

export const SLATE_RATIO = 0.145; // Bottom 14.5% reserved for Name & Date slate

/**
 * Patches or sets the JFIF APP0 DPI density bytes in a JPEG Uint8Array.
 * This ensures Windows/macOS and exam portals see the exact DPI (e.g. 200 or 300 DPI).
 */
function patchJpegDpi(bytes: Uint8Array<ArrayBuffer>, dpi: number): Uint8Array<ArrayBuffer> {
  // Standard browser canvas JPEG begins with FF D8 FF E0 <len:2> "JFIF\0" <ver:2> <units:1> <xDen:2> <yDen:2>
  if (
    bytes.length > 20 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[3] === 0xe0 &&
    bytes[6] === 0x4a && // J
    bytes[7] === 0x46 && // F
    bytes[8] === 0x49 && // I
    bytes[9] === 0x46 && // F
    bytes[10] === 0x00
  ) {
    const out = new Uint8Array(bytes);
    out[13] = 1; // units = pixels per inch
    out[14] = (dpi >> 8) & 0xff;
    out[15] = dpi & 0xff;
    out[16] = (dpi >> 8) & 0xff;
    out[17] = dpi & 0xff;
    return out;
  }
  return bytes;
}

/**
 * Safely pads a JPEG with a standard JFIF COM (0xFF 0xFE) comment segment
 * when an ultra-clean white image (like a signature) compresses smaller than minKB.
 */
function padJpegToMinBytes(bytes: Uint8Array<ArrayBuffer>, minBytes: number): Uint8Array<ArrayBuffer> {
  if (bytes.length >= minBytes || bytes.length < 4) return bytes;

  const needed = minBytes - bytes.length;
  // Insert COM markers right before EOI (FF D9) or after SOI (FF D8)
  const segments: Uint8Array<ArrayBuffer>[] = [];
  let remaining = needed;

  while (remaining > 0) {
    // Each COM marker has 2 bytes marker (FF FE) + 2 bytes length (including itself) + payload
    const maxPayload = 65500;
    const payloadLen = Math.min(maxPayload, Math.max(1, remaining - 4));
    const segLen = payloadLen + 2;
    const seg = new Uint8Array(payloadLen + 4);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.fill(0x20, 4); // spaces
    segments.push(seg);
    remaining -= seg.length;
  }

  const totalExtra = segments.reduce((acc, s) => acc + s.length, 0);
  const out = new Uint8Array(bytes.length + totalExtra);
  // Copy everything before trailing FF D9
  const hasEoi = bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  const bodyEnd = hasEoi ? bytes.length - 2 : bytes.length;
  out.set(bytes.subarray(0, bodyEnd), 0);

  let offset = bodyEnd;
  for (const seg of segments) {
    out.set(seg, offset);
    offset += seg.length;
  }
  if (hasEoi) {
    out[offset] = 0xff;
    out[offset + 1] = 0xd9;
  }
  return out;
}

/**
 * Applies pixel-level brightness, contrast, paper-whitener, and optional B&W ink mode.
 */
function applyPixelEnhancements(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: EditSettings
): void {
  const { brightness, contrast, paperClean, pureInkBW } = settings;
  if (brightness === 0 && contrast === 0 && paperClean === 0 && !pureInkBW) {
    return;
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const brightOffset = brightness * 2.1;
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  // Paper clean threshold: higher paperClean moves mid-light grays smoothly to pure white
  const whitePoint = 248 - paperClean * 0.92; // 248 down to ~156
  const darkBoost = 1 + (paperClean / 100) * 0.65;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (brightness !== 0) {
      r += brightOffset;
      g += brightOffset;
      b += brightOffset;
    }

    if (contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    if (paperClean > 0 || pureInkBW) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (pureInkBW) {
        const bwThreshold = paperClean > 0 ? whitePoint - 12 : 165;
        if (lum >= bwThreshold) {
          r = 255;
          g = 255;
          b = 255;
        } else {
          // Deep crisp ink anti-aliased near threshold
          const inkStrength = Math.max(0, Math.min(1, lum / bwThreshold));
          const val = Math.round(inkStrength * inkStrength * 110);
          r = val;
          g = val;
          b = val;
        }
      } else if (paperClean > 0) {
        if (lum >= whitePoint) {
          r = 255;
          g = 255;
          b = 255;
        } else {
          // Soft ramp near whitePoint to avoid jagged edges, while deepening ink
          const rampStart = whitePoint - 32;
          if (lum > rampStart) {
            const t = (lum - rampStart) / 32;
            const smooth = t * t * (3 - 2 * t);
            r = r + (255 - r) * smooth;
            g = g + (255 - g) * smooth;
            b = b + (255 - b) * smooth;
          } else {
            // Preserve ink hue (blue/black) while deepening contrast
            r = Math.max(0, r / darkBoost);
            g = Math.max(0, g / darkBoost);
            b = Math.max(0, b / darkBoost);
          }
        }
      }
    }

    data[i] = Math.round(r);
    data[i + 1] = Math.round(g);
    data[i + 2] = Math.round(b);
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Draws the Name & Date slate at the bottom of the canvas (AIIMS INI-CET / NEET UG / UPSC CMS).
 */
function drawNameDateSlate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  candidateName: string,
  photoDate: string
): void {
  const slateH = Math.max(26, Math.round(height * SLATE_RATIO));
  const yStart = height - slateH;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, yStart, width, slateH);

  // Subtle top separator line
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, yStart, width, Math.max(1, Math.round(height * 0.0025)));

  const cleanName = (candidateName.trim() || 'CANDIDATE NAME').toUpperCase();
  const cleanDate = photoDate.trim() ? `DOP: ${photoDate.trim()}` : '';

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const maxTextW = width * 0.92;
  let nameFontSize = Math.max(10, Math.round(slateH * (cleanDate ? 0.34 : 0.44)));
  ctx.font = `700 ${nameFontSize}px Inter, Arial, sans-serif`;

  while (ctx.measureText(cleanName).width > maxTextW && nameFontSize > 8) {
    nameFontSize -= 1;
    ctx.font = `700 ${nameFontSize}px Inter, Arial, sans-serif`;
  }

  if (cleanDate) {
    ctx.fillText(cleanName, width / 2, yStart + slateH * 0.34);
    const dateFontSize = Math.max(8, Math.round(slateH * 0.28));
    ctx.font = `600 ${dateFontSize}px Inter, Arial, sans-serif`;
    ctx.fillStyle = '#1e293b';
    ctx.fillText(cleanDate, width / 2, yStart + slateH * 0.72);
  } else {
    ctx.fillText(cleanName, width / 2, yStart + slateH * 0.52);
  }
}

/**
 * Renders the source image with all transforms, enhancements, and overlays to an offscreen canvas.
 */
export function renderToCanvas(
  img: HTMLImageElement,
  outWidth: number,
  outHeight: number,
  settings: EditSettings,
  includeNameDate: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Always paint pure white background first
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outWidth, outHeight);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isRotatedOdd = Math.abs(settings.rot90) % 2 === 1;
  const effW = isRotatedOdd ? img.naturalHeight : img.naturalWidth;
  const effH = isRotatedOdd ? img.naturalWidth : img.naturalHeight;

  const coverScale = Math.max(outWidth / effW, outHeight / effH);
  const drawScale = coverScale * settings.zoom;

  const totalAngleRad = ((settings.rot90 * 90 + settings.tiltDeg) * Math.PI) / 180;

  ctx.save();
  ctx.translate(
    outWidth / 2 + settings.panX * outWidth,
    outHeight / 2 + settings.panY * outHeight
  );
  ctx.rotate(totalAngleRad);
  if (settings.flipH) {
    ctx.scale(-1, 1);
  }
  ctx.scale(drawScale, drawScale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();

  // On-device passport photo wall-to-white background removal (edge-seeded)
  if (settings.bgRemoveStrength > 0) {
    removePhotoBackgroundToWhite(ctx, outWidth, outHeight, settings.bgRemoveStrength);
  }

  // Apply paper-clean / brightness / contrast before drawing crisp text slate
  applyPixelEnhancements(ctx, outWidth, outHeight, settings);

  if (includeNameDate) {
    drawNameDateSlate(ctx, outWidth, outHeight, settings.candidateName, settings.photoDate);
  }

  if (settings.whiteBorder) {
    const borderPx = Math.max(2, Math.round(Math.min(outWidth, outHeight) * 0.012));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = borderPx * 2;
    ctx.strokeRect(0, 0, outWidth, outHeight);
  }

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Failed to encode image blob'));
        else resolve(blob);
      },
      mime,
      quality
    );
  });
}

/**
 * Compresses the rendered canvas to meet exact [minKB, maxKB] portal rules,
 * aiming near targetKB when possible without exceeding maxKB.
 */
export async function processAndCompressImage(
  img: HTMLImageElement,
  slot: DocumentSlotSpec,
  customWidth: number,
  customHeight: number,
  customMinKB: number,
  customMaxKB: number,
  settings: EditSettings
): Promise<ProcessedResult> {
  let width = Math.max(32, Math.round(customWidth));
  let height = Math.max(32, Math.round(customHeight));
  const minBytes = Math.max(1, customMinKB) * 1024;
  const maxBytes = Math.max(minBytes + 1024, customMaxKB * 1024);
  const desiredBytes = Math.max(
    minBytes,
    Math.min(maxBytes, Math.round(settings.targetKB * 1024))
  );

  const includeNameDate = slot.supportsNameDate && settings.nameDateEnabled;
  let canvas = renderToCanvas(img, width, height, settings, includeNameDate);

  let bestBlob: Blob | null = null;
  let bestQuality = 0.92;
  let scaledToFitMax = false;

  if (slot.format === 'image/png') {
    bestBlob = await canvasToBlob(canvas, 'image/png', 1);
  } else {
    // Check if even max quality is <= desiredBytes
    const highBlob = await canvasToBlob(canvas, 'image/jpeg', 0.98);
    if (highBlob.size <= desiredBytes) {
      bestBlob = highBlob;
      bestQuality = 0.98;
    } else {
      // Binary search quality between 0.12 and 0.98 to land <= desiredBytes (highest quality)
      let low = 0.12;
      let high = 0.98;
      let candidate: Blob | null = null;
      let candidateQ = 0.75;

      for (let i = 0; i < 10; i++) {
        const mid = (low + high) / 2;
        const b = await canvasToBlob(canvas, 'image/jpeg', mid);
        if (b.size <= desiredBytes) {
          candidate = b;
          candidateQ = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      if (candidate) {
        bestBlob = candidate;
        bestQuality = candidateQ;
      } else {
        // Check against hard maxBytes at low quality
        const lowBlob = await canvasToBlob(canvas, 'image/jpeg', 0.12);
        if (lowBlob.size <= maxBytes) {
          bestBlob = lowBlob;
          bestQuality = 0.12;
        } else {
          // Gently downscale dimensions until <= maxBytes
          scaledToFitMax = true;
          let factor = 0.88;
          let fitted: Blob = lowBlob;
          for (let step = 0; step < 6; step++) {
            const w = Math.max(64, Math.round(width * factor));
            const h = Math.max(64, Math.round(height * factor));
            canvas = renderToCanvas(img, w, h, settings, includeNameDate);
            const attempt = await canvasToBlob(canvas, 'image/jpeg', 0.55);
            if (attempt.size <= maxBytes) {
              width = w;
              height = h;
              fitted = attempt;
              bestQuality = 0.55;
              break;
            }
            const attemptLow = await canvasToBlob(canvas, 'image/jpeg', 0.2);
            if (attemptLow.size <= maxBytes) {
              width = w;
              height = h;
              fitted = attemptLow;
              bestQuality = 0.2;
              break;
            }
            width = w;
            height = h;
            fitted = attemptLow;
            factor *= 0.85;
          }
          bestBlob = fitted;
        }
      }
    }
  }

  let finalBytes: Uint8Array<ArrayBuffer> = new Uint8Array(await bestBlob.arrayBuffer());
  let paddedToMin = false;

  if (slot.format === 'image/jpeg') {
    finalBytes = patchJpegDpi(finalBytes, slot.dpi);
    if (finalBytes.length < minBytes) {
      // Try quality 1.0 first before padding
      const maxQBlob = await canvasToBlob(canvas, 'image/jpeg', 1.0);
      const maxQBytes = patchJpegDpi(new Uint8Array(await maxQBlob.arrayBuffer()), slot.dpi);
      if (maxQBytes.length <= maxBytes && maxQBytes.length > finalBytes.length) {
        finalBytes = maxQBytes;
        bestQuality = 1.0;
      }
      if (finalBytes.length < minBytes) {
        finalBytes = padJpegToMinBytes(finalBytes, minBytes);
        paddedToMin = true;
      }
    }
  }

  const outputBlob = new Blob([finalBytes], { type: slot.format });
  const previewUrl = URL.createObjectURL(outputBlob);

  return {
    blob: outputBlob,
    previewUrl,
    sizeBytes: outputBlob.size,
    sizeKB: Number((outputBlob.size / 1024).toFixed(1)),
    widthPx: width,
    heightPx: height,
    qualityUsed: Math.round(bestQuality * 100),
    paddedToMin,
    scaledToFitMax,
  };
}

/**
 * Analyzes an uploaded signature or thumb impression image to find the tight
 * ink bounding box and computes exact zoom, panX, and panY so the ink sits
 * centered inside the target crop box with clean margins.
 */
export function autoTrimInkTransform(
  img: HTMLImageElement,
  outWidth: number,
  outHeight: number,
  rot90: number,
  flipH: boolean
): { zoom: number; panX: number; panY: number } {
  const isRotatedOdd = Math.abs(rot90) % 2 === 1;
  const effW = isRotatedOdd ? img.naturalHeight : img.naturalWidth;
  const effH = isRotatedOdd ? img.naturalWidth : img.naturalHeight;

  const maxSide = 480;
  const scale = Math.min(1, maxSide / Math.max(effW, effH));
  const w = Math.max(20, Math.round(effW * scale));
  const h = Math.max(20, Math.round(effH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { zoom: 1, panX: 0, panY: 0 };

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((rot90 * 90 * Math.PI) / 180);
  if (flipH) ctx.scale(-1, 1);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();

  const data = ctx.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);

  // Estimate paper background brightness using outer border samples
  const borderLums: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      lum[i] = l;
      if (x < 4 || x >= w - 4 || y < 4 || y >= h - 4) {
        borderLums.push(l);
      }
    }
  }

  borderLums.sort((a, b) => a - b);
  const bgLum = borderLums[Math.floor(borderLums.length * 0.65)] ?? 235;
  const threshold = Math.max(40, bgLum - 26);

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let inkCount = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (lum[i] < threshold) {
        // Require at least 1 dark neighbor to ignore 1px dust noise
        const hasNeighbor =
          lum[i - 1] < threshold ||
          lum[i + 1] < threshold ||
          lum[i - w] < threshold ||
          lum[i + w] < threshold;
        if (hasNeighbor) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          inkCount++;
        }
      }
    }
  }

  if (inkCount < 12 || maxX <= minX || maxY <= minY) {
    return { zoom: 1, panX: 0, panY: 0 };
  }

  // Convert back to effective source pixel coordinates with 10% padding
  const rawBoxW = (maxX - minX) / scale;
  const rawBoxH = (maxY - minY) / scale;
  const boxW = Math.max(10, rawBoxW * 1.14);
  const boxH = Math.max(10, rawBoxH * 1.18);
  const cx = ((minX + maxX) / 2) / scale;
  const cy = ((minY + maxY) / 2) / scale;

  const coverScale = Math.max(outWidth / effW, outHeight / effH);
  const targetDrawScale = Math.min((outWidth * 0.86) / boxW, (outHeight * 0.82) / boxH);
  const zoom = Math.max(0.35, Math.min(4.0, Number((targetDrawScale / coverScale).toFixed(2))));
  const actualDrawScale = coverScale * zoom;

  const panX = Number(((-((cx - effW / 2) * actualDrawScale)) / outWidth).toFixed(4));
  const panY = Number(((-((cy - effH / 2) * actualDrawScale)) / outHeight).toFixed(4));

  return { zoom, panX, panY };
}
