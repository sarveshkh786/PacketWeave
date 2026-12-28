import { validateRules, FORMATS } from './solver.js';
// A small, auditable grammar. No guessing omitted conditions or unsupported units.
export const sampleText = `Campus scholarship: JPG, 320–440 x 400–540 px, up to 65 KB
Internship portal: JPEG 360 x 480 px, 0–55 KB
Research fellowship: JPG or PNG, 600 × 600 px, max 110 KB
Graduate application: JPG/PNG, 580–650 × 580–650 px, ≤150 KB`;
export function parseRules(text) {
  if (typeof text !== 'string' || text.length > 4096) throw Error('Use up to 4,096 characters.');
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!lines.length || lines.length > 8) throw Error('Use one line per destination, up to eight lines.');
  const rules = lines.map((line, i) => {
    const fail = (message) => {
      throw Error('Line ' + (i + 1) + ' · ' + message);
    };
    const normal = line.replace(/[–—−]/g, '-').replaceAll('×', 'x').replace(/\s+/g, ' ');
    const split = normal.indexOf(':');
    const name = normal.slice(0, split).trim();
    if (split < 1 || !name) fail('Start with a destination name followed by a colon.');
    const rest = normal.slice(split + 1).trim();
    const format = /^(jpe?g|png)(?:\s*(?:\/|or)\s*(png|jpe?g))?\s*[,; ]\s*/i.exec(rest);
    if (!format) fail('Use JPG, PNG or JPG/PNG before the dimensions.');
    const dims =
      /^(\d{1,4})(?:\s*-\s*(\d{1,4}))?\s*x\s*(\d{1,4})(?:\s*-\s*(\d{1,4}))?\s*px\s*[,; ]\s*/i.exec(
        rest.slice(format[0].length),
      );
    if (!dims) fail('Give width × height in px. Use a dash for ranges.');
    const size = rest.slice(format[0].length + dims[0].length);
    const sizeMatch =
      /^(?:(?:up to|max(?:imum)?|≤|<=)\s*|(\d{1,8}(?:\.\d{1,3})?)\s*(?:-|to)\s*)(\d{1,8}(?:\.\d{1,3})?)\s*(kib|kb|bytes|b|mb)\.?$/i.exec(
        size,
      );
    if (!sizeMatch)
      fail(
        'Use a range or upper limit like 20–50 KB or max 1 MB. Remove any extra conditions and review them yourself.',
      );
    const factor = { kb: 1000, kib: 1024, mb: 1000000, bytes: 1, b: 1 }[sizeMatch[3].toLowerCase()];
    const type = (t) => (t.toLowerCase() === 'png' ? FORMATS[1] : FORMATS[0]);
    return {
      id: 'line-' + (i + 1),
      name,
      formats: format.slice(1).filter(Boolean).map(type),
      minW: +dims[1],
      maxW: +(dims[2] || dims[1]),
      minH: +dims[3],
      maxH: +(dims[4] || dims[3]),
      minB: Math.ceil((Math.round(Number(sizeMatch[1] || 0) * 1000) * factor) / 1000),
      maxB: Math.floor((Math.round(Number(sizeMatch[2]) * 1000) * factor) / 1000),
    };
  });
  const errors = validateRules(rules);
  if (errors.length) throw Error(errors[0]);
  return rules;
}
