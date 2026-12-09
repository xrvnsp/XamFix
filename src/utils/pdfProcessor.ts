import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfCompressResult {
  blob: Blob;
  filename: string;
  sizeBytes: number;
  sizeKB: number;
  pageCount: number;
  originalKB: number;
  qualityUsed: number;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode PDF page'));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      'image/jpeg',
      quality
    );
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

async function buildPdfFromCanvases(
  canvases: HTMLCanvasElement[],
  quality: number
): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create();
  for (const canvas of canvases) {
    const jpgBytes = await canvasToJpegBytes(canvas, quality);
    const embedded = await doc.embedJpg(jpgBytes);
    // Keep crisp readable page dimensions (A4-ish points scaled cleanly)
    const maxPt = 842;
    const scale = Math.min(1, maxPt / Math.max(canvas.width, canvas.height));
    const pageW = Math.max(100, Math.round(canvas.width * scale));
    const pageH = Math.max(100, Math.round(canvas.height * scale));
    const page = doc.addPage([pageW, pageH]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
    });
  }
  const saved = await doc.save();
  return new Uint8Array(saved);
}

async function compressCanvasesToTarget(
  canvases: HTMLCanvasElement[],
  targetMaxKB: number
): Promise<{ pdfBytes: Uint8Array<ArrayBuffer>; qualityUsed: number }> {
  const maxBytes = Math.max(20, targetMaxKB) * 1024;
  let workingCanvases = canvases;

  for (let pass = 0; pass < 4; pass++) {
    // Check high quality first
    const highBytes = await buildPdfFromCanvases(workingCanvases, 0.88);
    if (highBytes.length <= maxBytes) {
      return { pdfBytes: highBytes, qualityUsed: 88 };
    }

    // Binary search quality 0.25 -> 0.88
    let low = 0.25;
    let high = 0.88;
    let best: Uint8Array<ArrayBuffer> | null = null;
    let bestQ = 0.5;

    for (let i = 0; i < 6; i++) {
      const mid = (low + high) / 2;
      const attempt = await buildPdfFromCanvases(workingCanvases, mid);
      if (attempt.length <= maxBytes) {
        best = attempt;
        bestQ = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    if (best) {
      return { pdfBytes: best, qualityUsed: Math.round(bestQ * 100) };
    }

    // Downscale pages by 0.78x for next pass if even Q25% exceeded targetMaxKB
    workingCanvases = workingCanvases.map((src) => {
      const next = document.createElement('canvas');
      next.width = Math.max(320, Math.round(src.width * 0.78));
      next.height = Math.max(320, Math.round(src.height * 0.78));
      const ctx = next.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, next.width, next.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(src, 0, 0, next.width, next.height);
      }
      return next;
    });
  }

  const fallback = await buildPdfFromCanvases(workingCanvases, 0.25);
  return { pdfBytes: fallback, qualityUsed: 25 };
}

/**
 * Compresses an uploaded PDF file by rendering pages locally and re-encoding under targetMaxKB.
 */
export async function compressExistingPdf(
  file: File,
  targetMaxKB: number,
  onProgress?: (msg: string) => void
): Promise<PdfCompressResult> {
  const originalKB = Number((file.size / 1024).toFixed(1));
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pageCount = pdf.numPages;

  const baseScale = pageCount > 6 ? 1.15 : 1.5;
  const canvases: HTMLCanvasElement[] = [];

  for (let p = 1; p <= pageCount; p++) {
    onProgress?.(`Rendering page ${p} of ${pageCount}…`);
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: baseScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    canvases.push(canvas);
  }

  onProgress?.('Optimizing PDF size…');
  const { pdfBytes, qualityUsed } = await compressCanvasesToTarget(canvases, targetMaxKB);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const baseName = file.name.replace(/\.pdf$/i, '') || 'Certificate';

  return {
    blob,
    filename: `${baseName}_compressed.pdf`,
    sizeBytes: blob.size,
    sizeKB: Number((blob.size / 1024).toFixed(1)),
    pageCount,
    originalKB,
    qualityUsed,
  };
}

/**
 * Converts one or more JPG/PNG certificate photos into a single compressed PDF under targetMaxKB.
 */
export async function imagesToCompressedPdf(
  files: File[],
  targetMaxKB: number,
  outputName = 'Counselling_Certificate',
  onProgress?: (msg: string) => void
): Promise<PdfCompressResult> {
  const totalBytes = files.reduce((s, f) => s + f.size, 0);
  const originalKB = Number((totalBytes / 1024).toFixed(1));
  const canvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < files.length; i++) {
    onProgress?.(`Preparing page ${i + 1} of ${files.length}…`);
    const img = await loadImageFromFile(files[i]);
    const maxDim = files.length > 4 ? 1200 : 1500;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(100, Math.round(img.naturalWidth * scale));
    const h = Math.max(100, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
    }
    canvases.push(canvas);
  }

  onProgress?.('Building compressed PDF…');
  const { pdfBytes, qualityUsed } = await compressCanvasesToTarget(canvases, targetMaxKB);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const cleanName = outputName.trim().replace(/\.pdf$/i, '') || 'Counselling_Certificate';

  return {
    blob,
    filename: `${cleanName}.pdf`,
    sizeBytes: blob.size,
    sizeKB: Number((blob.size / 1024).toFixed(1)),
    pageCount: canvases.length,
    originalKB,
    qualityUsed,
  };
}

/**
 * Generates a realistic high-size synthetic MBBS/Counselling certificate PDF locally for 1-click testing.
 */
export async function generateDemoCertificatePdf(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper grain so raw uncompressed PDF is > 400 KB before compression
    for (let y = 0; y < canvas.height; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(148,163,184,0.06)' : 'rgba(255,255,255,0.2)';
      ctx.fillRect(0, y, canvas.width, 4);
    }

    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 10;
    ctx.strokeRect(60, 60, 1120, 1634);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('SAMPLE MEDICAL COUNSELLING CERTIFICATE', 620, 220);

    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('INTERNSHIP / PROVISIONAL REGISTRATION DEMO', 620, 290);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#334155';
    ctx.font = '26px Arial, sans-serif';
    const lines = [
      'Candidate Name: DR. SURYA PRAKASH / DR. KAYALVIZHI PRAKASH',
      'Roll / Reg No.: 2666019482   ·   Quota: All India / State Counselling',
      'Purpose: Demo certificate for testing XamFix PDF KB Compression',
      'Target Portals: MCC AIQ (50-300 KB), MahaCET (300-500 KB), KEA',
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, 120, 440 + idx * 70);
    });

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(120, 760, 1000, 560);
    ctx.fillStyle = '#64748b';
    ctx.font = '24px Arial, sans-serif';
    ctx.fillText('Official Seal & Verification Block (Simulated High-Res Scan)', 160, 830);
  }

  const jpgBytes = await canvasToJpegBytes(canvas, 0.96);
  const doc = await PDFDocument.create();
  const img = await doc.embedJpg(jpgBytes);
  const page = doc.addPage([595, 842]);
  page.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  const saved = await doc.save();
  return new File([new Uint8Array(saved)], 'Sample_Counselling_Certificate.pdf', {
    type: 'application/pdf',
  });
}
