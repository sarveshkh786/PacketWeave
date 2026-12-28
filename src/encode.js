import {
  MAX_BYTES,
  MAX_DIM,
  coverage,
  minCover,
  minPartition,
  subsets,
  popcount,
  passes,
} from './solver.js';
export const SOURCE_LIMIT = 20_000_000;
const PIXEL_LIMIT = 20_000_000;
export async function sniff(blob) {
  const a = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  if (a[0] === 255 && a[1] === 216 && a[2] === 255) return 'image/jpeg';
  if (a.length === 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => a[i] === v))
    return 'image/png';
  throw Error('Only genuine JPG and PNG files are supported.');
}
export async function inspect(blob) {
  if (!blob?.size || blob.size > SOURCE_LIMIT) throw Error('Select a nonempty JPG/PNG up to 20 MB.');
  const format = await sniff(blob);
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw Error('The image bytes could not be decoded.');
  }
  if (bitmap.width * bitmap.height > PIXEL_LIMIT) {
    bitmap.close();
    throw Error('Image exceeds 20 megapixels. Use a smaller original.');
  }
  return { format, width: bitmap.width, height: bitmap.height, bytes: blob.size, bitmap };
}
export async function sha256(blob) {
  const bytes = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function dims(w, src) {
  const clamp = (n, a, b) => Math.max(a, Math.min(b, Math.round(n)));
  const ratio = src.width / src.height;
  const result = [];
  for (const [x, y] of [
    [w.maxW, clamp(w.maxW / ratio, w.minH, w.maxH)],
    [clamp(w.maxH * ratio, w.minW, w.maxW), w.maxH],
    [w.maxW, w.maxH],
    [w.minW, w.minH],
    [Math.round((w.minW + w.maxW) / 2), Math.round((w.minH + w.maxH) / 2)],
  ]) {
    if (x <= MAX_DIM && y <= MAX_DIM && !result.some((d) => d[0] === x && d[1] === y))
      result.push([x, y]);
  }
  return result;
}
const toBlob = (c, type, q) => new Promise((resolve) => c.toBlob(resolve, type, q));
export async function encodeWindow(source, w, isCancelled = () => false) {
  for (const [width, height] of dims(w, source)) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / source.width, height / source.height);
    const sw = source.width * scale,
      sh = source.height * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source.bitmap, (width - sw) / 2, (height - sh) / 2, sw, sh);
    for (const format of w.formats) {
      // Sample a bounded grid; avoid assuming JPEG byte size is perfectly monotone.
      const qualities =
        format === 'image/jpeg'
          ? [0.96, 0.9, 0.82, 0.74, 0.64, 0.52, 0.4, 0.28, 0.16, 0.08]
          : [undefined];
      for (const quality of qualities) {
        if (isCancelled()) throw Error('Generation cancelled.');
        const blob = await toBlob(canvas, format, quality);
        if (!blob || blob.size < w.minB || blob.size > w.maxB || blob.size > MAX_BYTES) continue;
        const meta = await inspect(blob);
        meta.bitmap.close();
        delete meta.bitmap;
        if (!passes(meta, w)) continue;
        return {
          blob,
          meta,
          quality: quality ?? null,
          upscaled: scale > 1,
          padded: Math.abs(width - sw) > 0.5 || Math.abs(height - sh) > 0.5,
        };
      }
    }
  }
  return null;
}
export async function generateVariants(source, rules, onProgress = () => {}, isCancelled = () => false) {
  const partition = minPartition(rules),
    lowerBound = partition.length;
  const groups = [...partition, ...subsets(rules)],
    tried = new Set(),
    candidates = [];
  let attempted = 0,
    failed = 0;
  // Reserve singleton attempts regardless of the group budget.
  const maxGroupAttempts = 32;
  const run = async (item) => {
    if (isCancelled()) throw Error('Generation cancelled.');
    const key = JSON.stringify(item.window);
    if (tried.has(key) || candidates.some((c) => (c.mask & item.mask) === item.mask)) return;
    tried.add(key);
    attempted++;
    onProgress({ attempted, candidates: candidates.length, groupSize: popcount(item.mask) });
    const candidate = await encodeWindow(source, item.window, isCancelled);
    if (!candidate) {
      failed++;
      return;
    }
    candidate.mask = coverage(candidate.meta, rules);
    if (candidate.mask) {
      candidate.sha256 = await sha256(candidate.blob);
      candidates.push(candidate);
    }
  };
  for (const group of groups) {
    if (attempted >= maxGroupAttempts) break;
    await run(group);
    const cover = minCover(candidates, rules.length);
    if (cover.complete && cover.variants.length === lowerBound)
      return { ...cover, lowerBound, attempted, failed, optimal: true };
  }
  for (const group of groups.filter((g) => popcount(g.mask) === 1)) await run(group);
  const cover = minCover(candidates, rules.length);
  return {
    ...cover,
    lowerBound,
    attempted,
    failed,
    optimal: cover.complete && cover.variants.length === lowerBound,
  };
}
export async function demoImage() {
  // Original landscape specimen, generated entirely offline.
  const c = document.createElement('canvas');
  c.width = 840;
  c.height = 1080;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 690);
  g.addColorStop(0, '#ff7954');
  g.addColorStop(1, '#ffe5a2');
  x.fillStyle = g;
  x.fillRect(0, 0, 840, 1080);
  x.fillStyle = '#fff6be';
  x.beginPath();
  x.arc(508, 345, 183, 0, 7);
  x.fill();
  function ridge(color, points) {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, 1080);
    for (const [a, b] of points) x.lineTo(a, b);
    x.lineTo(840, 1080);
    x.fill();
  }
  ridge('#8371cf', [
    [0, 370],
    [207, 566],
    [402, 365],
    [510, 457],
    [666, 303],
    [840, 460],
  ]);
  ridge('#4555be', [
    [0, 530],
    [216, 360],
    [537, 680],
    [840, 485],
  ]);
  ridge('#192f80', [
    [0, 472],
    [290, 680],
    [840, 382],
  ]);
  ridge('#101e4e', [
    [0, 756],
    [425, 853],
    [840, 613],
  ]);
  x.fillStyle = '#ffa077';
  x.fillRect(0, 843, 840, 237);
  ridge('#223486', [
    [0, 695],
    [530, 896],
    [0, 959],
    [0, 1080],
  ]);
  ridge('#101e4e', [
    [0, 1080],
    [840, 880],
  ]);
  const b = await toBlob(c, 'image/png');
  return new File([b], 'sunset.png', { type: 'image/png' });
}
