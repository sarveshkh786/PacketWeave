// Adversarial fixtures, deliberately balanced. This is not a population estimate.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { subsets, minPartition } from '../src/solver.js';
let seed = 24601;
const next = (size) => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((size * seed) / 2 ** 32);
};
const totals = { seed, sets: 300, onePerForm: 0, greedy: 0, exactBound: 0, strictWins: 0 };
for (let t = 0; t < totals.sets; t++) {
  const rules = Array.from({ length: 4 + next(5) }, (_, i) => {
    const w = 200 + 40 * next(9),
      h = 280 + 40 * next(7);
    return {
      id: String(i),
      name: String(i),
      minW: w,
      maxW: w + 40 * next(6),
      minH: h,
      maxH: h + 40 * next(5),
      minB: 0,
      maxB: 90000,
      formats: [['image/jpeg'], ['image/png'], ['image/png', 'image/jpeg']][next(3)],
    };
  });
  const items = subsets(rules);
  let remaining = 2 ** rules.length - 1,
    greedy = 0;
  while (remaining) {
    const w = items.find((c) => (remaining & c.mask) === c.mask);
    remaining ^= w.mask;
    greedy++;
  }
  const exact = minPartition(rules).length;
  assert.ok(exact <= greedy);
  totals.onePerForm += rules.length;
  totals.greedy += greedy;
  totals.exactBound += exact;
  if (exact < greedy) totals.strictWins++;
}
const api = createServer(async (req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Fixture lab</title>');
    return;
  }
  if (!/^\/src\/[a-z]+\.js$/.test(req.url)) return res.writeHead(404).end();
  try {
    res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(await readFile('.' + req.url));
  } catch {
    res.end();
  }
});
api.listen(0, '127.0.0.1');
await once(api, 'listening');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + api.address().port);
  const cases = await page.evaluate(async () => {
    const { inspect } = await import('/src/encode.js');
    const { portrait, storedPNG } = await import('/src/specimen.js');
    const { fingerprint, comparePack } = await import('/src/handoff.js');
    const rows = [];
    for (let i = 0; i < 24; i++) {
      const w = 100 + 4 * i,
        h = 130 + 3 * i;
      const a = storedPNG(portrait(false, w, h)),
        b = storedPNG(portrait(true, w, h));
      const known = (await fingerprint([a]))[0];
      const expected = [{ ...known, filename: a.name }];
      const rename = (f) => new File([f], 'renamed.png', { type: 'image/png' });
      for (const [label, file, correct] of [
        ['original', a, true],
        ['renamed original', rename(a), true],
        ['substitution', b, false],
        ['renamed substitution', rename(b), false],
      ]) {
        const meta = await inspect(file);
        meta.bitmap.close();
        const properties =
          meta.width === w && meta.height === h && meta.format === 'image/png' && meta.bytes === a.size;
        const name = file.name === a.name;
        const digest = comparePack(expected, await fingerprint([file])).clean;
        rows.push({
          label,
          w,
          h,
          bytes: file.size,
          correct,
          name,
          properties,
          both: name && properties,
          digest,
        });
      }
    }
    return rows;
  });
  const counts = {};
  for (const key of ['name', 'properties', 'both', 'digest']) {
    const bucket = { trueAccept: 0, falseAccept: 0, trueReject: 0, falseReject: 0 };
    for (const trial of cases)
      bucket[
        trial[key]
          ? trial.correct
            ? 'trueAccept'
            : 'falseAccept'
          : trial.correct
            ? 'falseReject'
            : 'trueReject'
      ]++;
    counts[key] = bucket;
  }
  assert.deepEqual(counts.digest, { trueAccept: 48, falseAccept: 0, trueReject: 48, falseReject: 0 });
  assert.equal(counts.both.falseAccept, 24);
  assert.equal(counts.properties.falseAccept, 48);
  console.log(
    JSON.stringify(
      { chromium: browser.version(), rulePlanning: totals, transferCases: cases.length, counts },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  api.close();
}
