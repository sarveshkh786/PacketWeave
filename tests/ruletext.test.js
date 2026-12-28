import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleText, parseRules } from '../src/ruletext.js';
import { demoRules } from '../src/solver.js';
test('four reviewed instruction lines match hand-entered constraints', () => {
  const skipId = ({ id, ...r }) => r;
  assert.deepEqual(parseRules(sampleText).map(skipId), demoRules().map(skipId));
});
test('exact units, decimals and ranges', () => {
  for (const [size, min, max] of [
    ['1–2 KiB', 1024, 2048],
    ['max 0.05 MB', 0, 50000],
    ['1.1 to 2.8 bytes', 2, 2],
    ['<= 80 KB', 0, 80000],
  ]) {
    const [r] = parseRules('Example: png 250 x 320 px, ' + size);
    assert.deepEqual([r.minB, r.maxB], [min, max]);
  }
});
test('ambiguous, extra, duplicate and out-of-bounds instructions stop import', () => {
  for (const item of [
    'A: JPG 300 x 300 px 50 KB',
    'A: JPG 200 dpi 360x480 px max 40 KB',
    'A: PNG 3 x 5 cm 20-40 kb',
    'A: JPG 300 x 300 px 10–20 KB face centred',
    'A: PNG 3000 x 400 px max 30 KB',
    sampleText + '\n' + sampleText,
    '',
    'x'.repeat(4100),
  ]) {
    assert.throws(() => parseRules(item));
  }
});
