import type { ImageSegmenter as MediaPipeImageSegmenter } from '@mediapipe/tasks-vision';

let segmenterPromise: Promise<MediaPipeImageSegmenter> | null = null;

async function getSegmenter(): Promise<MediaPipeImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/mediapipe/selfie_segmenter.tflite',
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      }).catch(async () => {
        // Fallback to CPU delegate if WebGL/GPU delegate is unavailable
        return ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/selfie_segmenter.tflite',
            delegate: 'CPU',
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      });
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Runs on-device MediaPipe Selfie Segmentation and composites the subject onto
 * pure #FFFFFF white, returning a ready-to-crop HTMLImageElement.
 */
export async function aiCutoutToWhite(
  sourceImage: HTMLImageElement
): Promise<{ image: HTMLImageElement; dataUrl: string }> {
  const segmenter = await getSegmenter();

  const natW = sourceImage.naturalWidth || sourceImage.width;
  const natH = sourceImage.naturalHeight || sourceImage.height;
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const workCtx = workCanvas.getContext('2d');
  if (!workCtx) {
    throw new Error('Unable to initialize canvas for AI Cutout.');
  }

  workCtx.drawImage(sourceImage, 0, 0, w, h);
  const result = segmenter.segment(workCanvas);
  const confidenceMask = result.confidenceMasks?.[0];
  if (!confidenceMask) {
    result.close();
    throw new Error('AI Cutout could not detect a person in this photo.');
  }

  const maskData = confidenceMask.getAsFloat32Array();
  const srcImgData = workCtx.getImageData(0, 0, w, h);
  const srcPixels = srcImgData.data;

  // 1. Build tightened alpha mask canvas (trims outer halo before feathering)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const maskCtx = maskCanvas.getContext('2d');
  if (!maskCtx) {
    result.close();
    throw new Error('Unable to initialize mask canvas.');
  }

  const rawMaskImg = maskCtx.createImageData(w, h);
  const rawMaskData = rawMaskImg.data;
  for (let i = 0; i < w * h; i++) {
    const conf = maskData[i] ?? 0;
    const a = Math.round(smoothstep(0.42, 0.80, conf) * 255);
    const p = i * 4;
    rawMaskData[p] = 255;
    rawMaskData[p + 1] = 255;
    rawMaskData[p + 2] = 255;
    rawMaskData[p + 3] = a;
  }
  maskCtx.putImageData(rawMaskImg, 0, 0);
  result.close();

  // 2. Spatially feather the upscaled 256x256 mask so edges are silky smooth
  const featherPx = Math.max(2, Math.min(5, Math.round(Math.min(w, h) * 0.0045)));
  const featheredCanvas = document.createElement('canvas');
  featheredCanvas.width = w;
  featheredCanvas.height = h;
  const featheredCtx = featheredCanvas.getContext('2d');
  if (!featheredCtx) {
    throw new Error('Unable to initialize feather canvas.');
  }
  featheredCtx.filter = `blur(${featherPx}px)`;
  featheredCtx.drawImage(maskCanvas, 0, 0);
  featheredCtx.filter = 'none';
  const featheredAlpha = featheredCtx.getImageData(0, 0, w, h).data;

  // 3. Build a clean interior-foreground color reference to defringe edge pixels
  const interiorMaskCanvas = document.createElement('canvas');
  interiorMaskCanvas.width = w;
  interiorMaskCanvas.height = h;
  const interiorMaskCtx = interiorMaskCanvas.getContext('2d');
  const fgRefCanvas = document.createElement('canvas');
  fgRefCanvas.width = w;
  fgRefCanvas.height = h;
  const fgRefCtx = fgRefCanvas.getContext('2d');

  let fgRefData: Uint8ClampedArray | null = null;
  if (interiorMaskCtx && fgRefCtx) {
    const solidImg = interiorMaskCtx.createImageData(w, h);
    const solidData = solidImg.data;
    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      const a = featheredAlpha[p + 3];
      solidData[p] = 255;
      solidData[p + 1] = 255;
      solidData[p + 2] = 255;
      solidData[p + 3] = a >= 195 ? 255 : 0;
    }
    interiorMaskCtx.putImageData(solidImg, 0, 0);

    // Draw interior foreground and blur outward so edge pixels inherit clean shirt/hair color
    const tmpFg = document.createElement('canvas');
    tmpFg.width = w;
    tmpFg.height = h;
    const tmpCtx = tmpFg.getContext('2d');
    if (tmpCtx) {
      tmpCtx.drawImage(workCanvas, 0, 0);
      tmpCtx.globalCompositeOperation = 'destination-in';
      tmpCtx.drawImage(interiorMaskCanvas, 0, 0);
      fgRefCtx.filter = `blur(${featherPx * 2}px)`;
      fgRefCtx.drawImage(tmpFg, 0, 0);
      fgRefCtx.filter = 'none';
      fgRefData = fgRefCtx.getImageData(0, 0, w, h).data;
    }
  }

  // 4. Composite defringed foreground onto pure #FFFFFF white
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const rawA = featheredAlpha[p + 3] / 255;
    // Slight contrast curve on feathered alpha to keep subject crisp while softening edge
    const alpha = rawA <= 0.02 ? 0 : rawA >= 0.98 ? 1 : smoothstep(0.04, 0.94, rawA);

    let r = srcPixels[p];
    let g = srcPixels[p + 1];
    let b = srcPixels[p + 2];

    // Defringe semi-transparent boundary pixels using interior foreground reference
    if (fgRefData && alpha > 0.02 && alpha < 0.92 && fgRefData[p + 3] > 32) {
      const defringeMix = (1 - alpha) * 0.65;
      r = Math.round(r * (1 - defringeMix) + fgRefData[p] * defringeMix);
      g = Math.round(g * (1 - defringeMix) + fgRefData[p + 1] * defringeMix);
      b = Math.round(b * (1 - defringeMix) + fgRefData[p + 2] * defringeMix);
    }

    srcPixels[p] = Math.round(r * alpha + 255 * (1 - alpha));
    srcPixels[p + 1] = Math.round(g * alpha + 255 * (1 - alpha));
    srcPixels[p + 2] = Math.round(b * alpha + 255 * (1 - alpha));
    srcPixels[p + 3] = 255;
  }

  workCtx.putImageData(srcImgData, 0, 0);

  const dataUrl = workCanvas.toDataURL('image/png');
  const outImage = new Image();
  await new Promise<void>((resolve, reject) => {
    outImage.onload = () => resolve();
    outImage.onerror = () => reject(new Error('Failed to load AI Cutout result.'));
    outImage.src = dataUrl;
  });

  return { image: outImage, dataUrl };
}
