export const MAX_RULES = 8;
export const MAX_DIM = 2400;
export const MAX_BYTES = 10_000_000;
export const FORMATS = ['image/jpeg', 'image/png'];
export const popcount = (n) => {
  let count = 0;
  for (; n; n &= n - 1) count++;
  return count;
};
export const members = (mask, rules) => rules.filter((_, i) => mask & (1 << i));
export const formatName = (f) => (f === 'image/jpeg' ? 'JPG' : 'PNG');
export const kb = (bytes) =>
  (bytes / 1000).toLocaleString('en-IN', { maximumFractionDigits: 3 }) + ' kB';

export function validateRules(rules) {
  const errors = [];
  if (!Array.isArray(rules) || !rules.length || rules.length > MAX_RULES)
    return ['Add between 1 and 8 destinations.'];
  const ids = new Set(),
    names = new Set();
  rules.forEach((r, i) => {
    const p = 'Destination ' + (i + 1) + ': ';
    if (!r || typeof r !== 'object') {
      errors.push(p + 'Invalid rule.');
      return;
    }
    if (typeof r.id !== 'string' || !r.id || r.id.length > 80 || ids.has(r.id))
      errors.push(p + 'IDs must be unique.');
    ids.add(r.id);
    if (typeof r.name !== 'string' || !r.name.trim() || r.name.length > 80)
      errors.push(p + 'Name must contain 1–80 characters.');
    else {
      const key = r.name.trim().toLowerCase();
      if (names.has(key)) errors.push(p + 'Use distinct names for routing.');
      names.add(key);
    }
    if (
      !Array.isArray(r.formats) ||
      !r.formats.length ||
      new Set(r.formats).size !== r.formats.length ||
      r.formats.some((f) => !FORMATS.includes(f))
    )
      errors.push(p + 'Choose JPG or PNG.');
    for (const [min, max, low, high, label] of [
      ['minW', 'maxW', 1, MAX_DIM, 'width'],
      ['minH', 'maxH', 1, MAX_DIM, 'height'],
      ['minB', 'maxB', 0, MAX_BYTES, 'size'],
    ]) {
      if (
        !Number.isInteger(r[min]) ||
        !Number.isInteger(r[max]) ||
        r[min] < low ||
        r[max] > high ||
        r[max] < r[min] ||
        r[max] === 0
      )
        errors.push(p + 'Invalid ' + label + ' window.');
    }
  });
  return errors;
}

export function intersect(rules) {
  if (!rules.length) return null;
  const window = { formats: FORMATS.filter((f) => rules.every((r) => r.formats.includes(f))) };
  for (const key of ['W', 'H', 'B']) {
    window['min' + key] = Math.max(...rules.map((r) => r['min' + key]));
    window['max' + key] = Math.min(...rules.map((r) => r['max' + key]));
  }
  return window;
}
export function conflicts(window) {
  if (!window) return ['No rules'];
  const out = [];
  if (!window.formats.length) out.push('No shared image format');
  for (const [k, label] of [
    ['W', 'Width'],
    ['H', 'Height'],
    ['B', 'File size'],
  ]) {
    if (window['min' + k] > window['max' + k])
      out.push(
        label +
          ' windows do not overlap (' +
          (k === 'B' ? kb(window['min' + k]) : window['min' + k] + ' px') +
          ' > ' +
          (k === 'B' ? kb(window['max' + k]) : window['max' + k] + ' px') +
          ')',
      );
  }
  return out;
}
export const feasible = (window) => conflicts(window).length === 0;
export function checks(meta, rule) {
  return [
    { label: 'Format', pass: rule.formats.includes(meta.format) },
    { label: 'Width', pass: meta.width >= rule.minW && meta.width <= rule.maxW },
    { label: 'Height', pass: meta.height >= rule.minH && meta.height <= rule.maxH },
    { label: 'File size', pass: meta.bytes >= rule.minB && meta.bytes <= rule.maxB },
  ];
}
export const passes = (meta, rule) => checks(meta, rule).every((c) => c.pass);
export const coverage = (meta, rules) =>
  rules.reduce((m, r, i) => (passes(meta, r) ? m | (1 << i) : m), 0);

export function subsets(rules) {
  const errors = validateRules(rules);
  if (errors.length) throw Error(errors.join(' '));
  return Array.from({ length: (1 << rules.length) - 1 }, (_, i) => i + 1)
    .map((mask) => ({ mask, window: intersect(members(mask, rules)) }))
    .filter((c) => feasible(c.window))
    .sort((a, b) => popcount(b.mask) - popcount(a.mask) || a.mask - b.mask);
}
// Exact minimum partition; every feasible group must contain the first uncovered bit.
export function minPartition(rules) {
  const items = subsets(rules),
    memo = new Map([[0, []]]);
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    const bit = mask & -mask;
    let best = null;
    for (const item of items) {
      if (!(item.mask & bit) || (item.mask & mask) !== item.mask) continue;
      const rest = solve(mask ^ item.mask);
      if (rest && (!best || rest.length + 1 < best.length)) best = [item, ...rest];
    }
    memo.set(mask, best);
    return best;
  }
  return solve((1 << rules.length) - 1);
}
// Exact minimum number of actual candidates to cover every reachable destination.
export function minCover(candidates, n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_RULES) throw Error('Invalid destination count');
  const full = (1 << n) - 1;
  if (
    candidates.some(
      (c) => !Number.isInteger(c.mask) || c.mask < 0 || c.mask > full || (c.mask & ~full) !== 0,
    )
  )
    throw Error('Invalid candidate mask');
  const reachable = candidates.reduce((acc, c) => acc | c.mask, 0);
  const memo = new Map([[0, []]]);
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    const bit = mask & -mask;
    let best = null;
    for (const item of candidates) {
      if (!(item.mask & bit)) continue;
      const rest = solve(mask & ~item.mask);
      if (rest && (!best || rest.length + 1 < best.length)) best = [item, ...rest];
    }
    memo.set(mask, best);
    return best;
  }
  return { variants: solve(reachable) || [], reachable, complete: reachable === full };
}
export function demoRules() {
  return [
    {
      id: 'r1',
      name: 'Campus scholarship',
      formats: ['image/jpeg'],
      minW: 320,
      maxW: 440,
      minH: 400,
      maxH: 540,
      minB: 0,
      maxB: 65_000,
    },
    {
      id: 'r2',
      name: 'Internship portal',
      formats: ['image/jpeg'],
      minW: 360,
      maxW: 360,
      minH: 480,
      maxH: 480,
      minB: 0,
      maxB: 55_000,
    },
    {
      id: 'r3',
      name: 'Research fellowship',
      formats: ['image/jpeg', 'image/png'],
      minW: 600,
      maxW: 600,
      minH: 600,
      maxH: 600,
      minB: 0,
      maxB: 110_000,
    },
    {
      id: 'r4',
      name: 'Graduate application',
      formats: ['image/jpeg', 'image/png'],
      minW: 580,
      maxW: 650,
      minH: 580,
      maxH: 650,
      minB: 0,
      maxB: 150_000,
    },
  ];
}
