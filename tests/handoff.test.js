import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readReceipt,
  comparePack,
  portableHTML,
  verifiedReference,
  fingerprint,
} from '../src/handoff.js';
import { demoRules } from '../src/solver.js';
import { receiptFor } from '../src/archive.js';

const make = (rules = demoRules()) =>
  receiptFor(
    {
      complete: true,
      optimal: true,
      lowerBound: 2,
      variants: [
        {
          mask: 3,
          sha256: 'a'.repeat(64),
          meta: { bytes: 9000, format: 'image/jpeg', width: 360, height: 480 },
        },
        {
          mask: 12,
          sha256: 'b'.repeat(64),
          meta: { bytes: 9900, format: 'image/jpeg', width: 600, height: 600 },
        },
      ],
    },
    rules,
  );
const source = JSON.stringify(make());
const ref = readReceipt(source);
const selection = ref.map((v) => ({ ...v, name: v.filename }));
test('trust the bytes after rename, reject a same-name substitution', () => {
  assert.ok(
    comparePack(
      ref,
      selection.map((v, i) => ({ ...v, name: 'scan ' + i })),
    ).clean,
  );
  const sameName = comparePack(ref, [{ ...selection[0], sha256: 'b'.repeat(64) }, selection[1]]);
  assert.equal(sameName.rows[0].state, 'Changed');
  assert.equal(sameName.missing.length, 1);
  assert.ok(!sameName.clean);
});
test('duplicate and extra file do not count towards readiness', () => {
  assert.equal(comparePack(ref, [selection[0], selection[0]]).found, 1);
  for (const extra of [selection[1], { name: 'other.jpg' }, { name: 'broken.jpg', error: true }]) {
    assert.ok(!comparePack(ref, [...selection, extra]).clean);
  }
  assert.ok(!comparePack(ref, []).clean);
});
test('two correct files in reversed names still need attention', () => {
  const report = comparePack(
    ref,
    selection.map((v, i) => ({ ...v, name: selection[1 - i].name })),
  );
  assert.equal(report.found, 2);
  assert.equal(report.rows[0].state, 'Swapped name');
  assert.ok(!report.clean);
});
test('malformed or internally inconsistent receipts fail closed', () => {
  const bad = [
    (m) => m.routes.pop(),
    (m) => (m.variants[0].sha256 = 'bad'),
    (m) => (m.variants[0].sha256 = m.variants[1].sha256),
    (m) => (m.routes[0].rule.minW = 420),
    (m) => (m.routes[0].filename = 'missing'),
    (m) => (m.routes[0].destination = 'false'),
    (m) => (m.variants[0].bytes = -1),
    (m) => (m.variants[0].width = 360.1),
    (m) => (m.optimal = false),
    (m) => (m.schema = 'wrong'),
    (m) => (m.variants[0].filename = '../bad'),
  ];
  for (const mutate of bad) {
    const m = make();
    mutate(m);
    assert.throws(() => readReceipt(JSON.stringify(m)), /Invalid/);
  }
  for (const text of ['', '{}', 'null', 'x'.repeat(64001)]) assert.throws(() => readReceipt(text));
});
test('standalone checker escapes markup in destination labels', async () => {
  const rules = demoRules();
  rules[0].name = '</script><img src=x>';
  const html = await portableHTML(JSON.stringify(make(rules)));
  assert.equal(html.match(/<\/script>/g).length, 1);
  assert.ok(!html.includes('<img src=x>'));
  assert.ok(!html.includes('data:image/'));
});
test('ID stable for identical receipt bytes and changes with edit', async () => {
  assert.equal(await verifiedReference(source), await verifiedReference(source));
  assert.notEqual(await verifiedReference(source), await verifiedReference(source + ' '));
});
test('multi-file bounds checked before reads', async () => {
  for (const files of [
    [],
    Array(17).fill({ size: 1 }),
    [{ size: 10000001 }],
    Array(9).fill({ size: 10000000 }),
  ])
    await assert.rejects(fingerprint(files), /Choose/);
});
