/**
 * Pure client-side edge-seeded background whitening for passport portraits.
 * Samples outer wall color along the top/left/right margins, runs a gradient-aware
 * BFS flood-fill from image borders (so internal face/shirt details stay intact),
 * and softly feathers boundary pixels onto pure #FFFFFF white.
 */
export function removePhotoBackgroundToWhite(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strength: number // 0 to 100
): void {
  if (strength <= 0) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const total = width * height;

  // 1. Sample background color from top, top-left, and top-right perimeter
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sampleCount = 0;

  const samplePixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
    sampleCount++;
  };

  for (let x = 0; x < width; x += 2) {
    samplePixel(x, 0);
    if (height > 2) samplePixel(x, 2);
  }
  for (let y = 0; y < Math.floor(height * 0.45); y += 2) {
    samplePixel(0, y);
    if (width > 2) samplePixel(width - 1, y);
  }

  const bgR = sumR / Math.max(1, sampleCount);
  const bgG = sumG / Math.max(1, sampleCount);
  const bgB = sumB / Math.max(1, sampleCount);

  // Color distance tolerance scales with strength (from strict ~24 to generous ~82)
  const colorTol = 22 + (strength / 100) * 64;
  const edgeStopGrad = 28 + (strength / 100) * 35;

  // Precompute simple edge gradient magnitude on luminance
  const lum = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  const isBgMask = new Uint8Array(total); // 1 = background, 0 = foreground
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const colorDist = (idx4: number) => {
    const dr = data[idx4] - bgR;
    const dg = data[idx4 + 1] - bgG;
    const db = data[idx4 + 2] - bgB;
    return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.7;
  };

  const trySeed = (x: number, y: number) => {
    const pos = y * width + x;
    if (visited[pos]) return;
    const d = colorDist(pos * 4);
    if (d <= colorTol * 1.15) {
      visited[pos] = 1;
      isBgMask[pos] = 1;
      queue[tail++] = pos;
    }
  };

  // Seed along top, left, and right edges (leave bottom edge unseeded to protect white coats/shirts)
  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
  }
  for (let y = 0; y < Math.floor(height * 0.78); y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  // BFS flood-fill constrained by color tolerance & edge gradient barrier
  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;

    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < width - 1 ? curr + 1 : -1,
      cy > 0 ? curr - width : -1,
      cy < height - 1 ? curr + width : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const next = neighbors[k];
      if (next < 0 || visited[next]) continue;
      visited[next] = 1;

      const nx = next % width;
      const ny = (next - nx) / width;

      // Protect lower-center torso area (helps prevent white lab coats from bleeding)
      if (ny > height * 0.62 && nx > width * 0.24 && nx < width * 0.76) {
        continue;
      }

      const d = colorDist(next * 4);
      const grad = Math.abs(lum[next] - lum[curr]);

      if (d <= colorTol && grad <= edgeStopGrad) {
        isBgMask[next] = 1;
        queue[tail++] = next;
      }
    }
  }

  // Soft 1-pixel feather on boundary pixels between background & foreground
  const alphaBg = new Float32Array(total);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pos = y * width + x;
      if (!isBgMask[pos]) continue;

      let fgNeighbors = 0;
      if (x > 0 && !isBgMask[pos - 1]) fgNeighbors++;
      if (x < width - 1 && !isBgMask[pos + 1]) fgNeighbors++;
      if (y > 0 && !isBgMask[pos - width]) fgNeighbors++;
      if (y < height - 1 && !isBgMask[pos + width]) fgNeighbors++;

      alphaBg[pos] = fgNeighbors > 0 ? Math.max(0.45, 1 - fgNeighbors * 0.18) : 1;
    }
  }

  // Composite background mask smoothly onto pure #FFFFFF
  for (let i = 0; i < total; i++) {
    const a = alphaBg[i];
    if (a <= 0) continue;
    const p = i * 4;
    if (a >= 0.99) {
      data[p] = 255;
      data[p + 1] = 255;
      data[p + 2] = 255;
    } else {
      data[p] = Math.round(data[p] * (1 - a) + 255 * a);
      data[p + 1] = Math.round(data[p + 1] * (1 - a) + 255 * a);
      data[p + 2] = Math.round(data[p + 2] * (1 - a) + 255 * a);
    }
    data[p + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
}
