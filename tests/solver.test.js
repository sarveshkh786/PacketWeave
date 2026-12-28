import test from 'node:test';
import assert from 'node:assert/strict';
import {
  minPartition,
  minCover,
  passes,
  demoRules,
  validateRules,
  intersect,
  conflicts,
} from '../src/solver.js';
import { crc32, packExport, zipFiles } from '../src/archive.js';
let seed = 20261227;
const int = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
test('demo requires two variants and explains conflict', () => {
  const r = demoRules();
  assert.equal(minPartition(r).length, 2);
  assert.match(conflicts(intersect([r[1], r[2]])).join(), /Width.*Height/);
});
test('reject malformed and ambiguous routes', () => {
  const r = demoRules()[0];
  for (const rules of [
    [],
    null,
    [r, r],
    [r, { ...r, id: 'x', name: r.name.toUpperCase() }],
    ...[
      { maxB: 0 },
      { minH: 0 },
      { minW: 1.5 },
      { maxW: 2401 },
      { formats: ['image/gif'] },
      { minB: 90000 },
      { name: ' ' },
      { formats: [] },
    ].map((p) => [{ ...r, ...p }]),
  ])
    assert.ok(validateRules(rules).length);
});
test('inclusive edges and one-byte failure', () => {
  const m = { format: 'image/jpeg', width: 320, height: 540, bytes: 65000 };
  assert.ok(passes(m, demoRules()[0]));
  assert.ok(!passes({ ...m, bytes: 65001 }, demoRules()[0]));
});
test('300 random partitions vs exhaustive bucket assignment', () => {
  // Independent feasibility oracle: test each possible format and integer width.
  for (let t = 0; t < 300; t++) {
    const rs = Array.from({ length: 1 + int(8) }, (_, i) => {
      const w = int(6) + 1;
      return {
        ...demoRules()[0],
        id: String(i),
        name: String(i),
        minW: w,
        maxW: w + int(4),
        formats: [['image/png'], ['image/jpeg'], ['image/jpeg', 'image/png']][int(3)],
      };
    });
    let best = rs.length;
    function place(i, buckets) {
      if (buckets.length >= best) return;
      if (i === rs.length) {
        best = buckets.length;
        return;
      }
      for (let j = 0; j <= buckets.length; j++) {
        const group = [...(buckets[j] || []), rs[i]];
        const possible = ['image/png', 'image/jpeg'].some((f) =>
          Array.from({ length: 9 }, (_, k) => k + 1).some((w) =>
            group.every((r) => r.formats.includes(f) && w >= r.minW && w <= r.maxW),
          ),
        );
        if (possible) {
          const copy = buckets.slice();
          copy[j] = group;
          place(i + 1, copy);
        }
      }
    }
    place(0, []);
    assert.equal(minPartition(rs).length, best);
  }
});
test('300 random covers vs all candidate combinations', () => {
  for (let t = 0; t < 300; t++) {
    const n = 1 + int(8),
      items = Array.from({ length: int(10) }, () => ({ mask: int(1 << n) }));
    const target = items.reduce((m, c) => m | c.mask, 0);
    let best = items.length;
    for (let k = 0; k < 2 ** items.length; k++) {
      const picked = items.filter((_, i) => k & (1 << i));
      if (picked.reduce((m, c) => m | c.mask, 0) === target) best = Math.min(best, picked.length);
    }
    const result = minCover(items, n);
    assert.equal(result.variants.length, best);
    assert.equal(result.complete, target === (1 << n) - 1);
  }
});
test('standard CRC vector and export guards', async () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  await assert.rejects(zipFiles([{ name: '../image' }]), /Unsafe/);
  await assert.rejects(packExport({ complete: false }, []), /incomplete/);
});
test('reject candidate masks outside the eight-bit universe', () => {
  assert.throws(() => minCover([{ mask: 2 ** 32 }], 8), /Invalid candidate/);
});
test('a greedy largest-first grouping can lose', () => {
  const r = [
    [1, 2],
    [2, 3],
    [3, 4],
    [1, 1],
  ].map(([minW, maxW], i) => ({ ...demoRules()[0], id: String(i), name: String(i), minW, maxW }));
  assert.equal(minPartition(r).length, 2);
});
