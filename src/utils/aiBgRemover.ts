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
  const imgData = workCtx.getImageData(0, 0, w, h);
  const pixels = imgData.data;

  for (let i = 0; i < w * h; i++) {
    const conf = maskData[i] ?? 0;
    // Soft alpha ramp for natural hair & shoulder transitions onto pure #FFFFFF
    const alpha = smoothstep(0.32, 0.72, conf);
    const p = i * 4;
    pixels[p] = Math.round(pixels[p] * alpha + 255 * (1 - alpha));
    pixels[p + 1] = Math.round(pixels[p + 1] * alpha + 255 * (1 - alpha));
    pixels[p + 2] = Math.round(pixels[p + 2] * alpha + 255 * (1 - alpha));
    pixels[p + 3] = 255;
  }

  workCtx.putImageData(imgData, 0, 0);
  result.close();

  const dataUrl = workCanvas.toDataURL('image/png');
  const outImage = new Image();
  await new Promise<void>((resolve, reject) => {
    outImage.onload = () => resolve();
    outImage.onerror = () => reject(new Error('Failed to load AI Cutout result.'));
    outImage.src = dataUrl;
  });

  return { image: outImage, dataUrl };
}
