import { portableHTML } from './handoff.js';
import { members, formatName } from './solver.js';
const encoder = new TextEncoder();
const u16 = (v, o, n) => v.setUint16(o, n, true),
  u32 = (v, o, n) => v.setUint32(o, n, true);
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
export async function zipFiles(files) {
  const parts = [],
    dir = [];
  let offset = 0,
    dirSize = 0;
  for (const f of files) {
    if (!/^[a-zA-Z0-9._-]+$/.test(f.name)) throw Error('Unsafe archive filename');
    const name = encoder.encode(f.name),
      data = new Uint8Array(await f.blob.arrayBuffer()),
      crc = crc32(data);
    const lh = new Uint8Array(30 + name.length),
      lv = new DataView(lh.buffer);
    u32(lv, 0, 0x04034b50);
    u16(lv, 4, 20);
    u16(lv, 12, 33);
    u32(lv, 14, crc);
    u32(lv, 18, data.length);
    u32(lv, 22, data.length);
    u16(lv, 26, name.length);
    lh.set(name, 30);
    const ch = new Uint8Array(46 + name.length),
      cv = new DataView(ch.buffer);
    u32(cv, 0, 0x02014b50);
    u16(cv, 4, 20);
    u16(cv, 6, 20);
    u16(cv, 14, 33);
    u32(cv, 16, crc);
    u32(cv, 20, data.length);
    u32(cv, 24, data.length);
    u16(cv, 28, name.length);
    u32(cv, 42, offset);
    ch.set(name, 46);
    parts.push(lh, data);
    dir.push(ch);
    offset += lh.length + data.length;
    dirSize += ch.length;
  }
  const end = new Uint8Array(22),
    v = new DataView(end.buffer);
  u32(v, 0, 0x06054b50);
  u16(v, 8, files.length);
  u16(v, 10, files.length);
  u32(v, 12, dirSize);
  u32(v, 16, offset);
  return new Blob([...parts, ...dir, end], { type: 'application/zip' });
}
export const variantName = (variant, i) =>
  'variant-' +
  String(i + 1).padStart(2, '0') +
  '.' +
  (variant.meta.format === 'image/jpeg' ? 'jpg' : 'png');
const csvCell = (v) =>
  '"' +
  String(v)
    .replace(/^\s*[=+\-@\t\r\n]/, "'$&")
    .replace(/"/g, '""') +
  '"';
export function receiptFor(result, rules) {
  if (!result.complete) throw Error('Cannot export an incomplete pack.');
  const route = rules.map((r, i) => {
    const idx = result.variants.findIndex((v) => v.mask & (1 << i));
    if (idx < 0) throw Error('Missing verified route.');
    return { destination: r.name, rule: r, filename: variantName(result.variants[idx], idx) };
  });
  const manifest = {
    schema: 'packetweave/receipt-v1',
    notice:
      'Technical checks only; review content and actual portal rules before submission. This archive contains personal images if you supplied them.',
    theoreticalMinimum: result.lowerBound,
    verifiedCount: result.variants.length,
    optimal: result.optimal,
    attempted: result.attempted,
    routes: route,
    variants: result.variants.map((v, i) => ({
      filename: variantName(v, i),
      ...v.meta,
      sha256: v.sha256,
      padded: v.padded,
      upscaled: v.upscaled,
      destinations: members(v.mask, rules).map((r) => r.name),
    })),
  };
  return manifest;
}
export async function packExport(result, rules) {
  const manifest = receiptFor(result, rules),
    route = manifest.routes;
  const text = JSON.stringify(manifest, null, 2);
  const checker = await portableHTML(text);
  const csv = [
    ['Destination', 'Filename', 'Format', 'Width', 'Height', 'Bytes', 'SHA-256'],
    ...route.map((r) => {
      const i = result.variants.findIndex((v, j) => variantName(v, j) === r.filename);
      const v = result.variants[i];
      return [
        r.destination,
        r.filename,
        formatName(v.meta.format),
        v.meta.width,
        v.meta.height,
        v.meta.bytes,
        v.sha256,
      ];
    }),
  ]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');
  return zipFiles([
    ...result.variants.map((v, i) => ({ name: variantName(v, i), blob: v.blob })),
    {
      name: 'receipt.json',
      blob: new Blob([text], { type: 'application/json' }),
    },
    { name: 'check.html', blob: new Blob([checker], { type: 'text/html' }) },
    { name: 'routing.csv', blob: new Blob([csv], { type: 'text/csv' }) },
  ]);
}
