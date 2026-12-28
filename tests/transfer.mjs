import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(path.join(tmpdir(), 'packetweave-'));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const url = pathToFileURL('dist/PacketWeave.html').href;
const issues = [],
  requests = [];
const observe = async (p) => {
  p.setDefaultTimeout(6500);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
};
const upload = (name, buffer) => ({
  name,
  buffer,
  mimeType: name.endsWith('json')
    ? 'application/json'
    : name.endsWith('jpg')
      ? 'image/jpeg'
      : 'image/png',
});
const extract = (zip, name) => execFileSync('unzip', ['-p', zip, name], { maxBuffer: 5_000_000 });
const download = async (p, id) => {
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click(id)]);
  return dl.path();
};
const digest = (buf) => createHash('sha256').update(buf).digest('hex');
function decodePNG(file) {
  assert.equal(file.subarray(1, 4).toString(), 'PNG');
  const w = file.readUInt32BE(16),
    h = file.readUInt32BE(20);
  assert.deepEqual([w, h], [144, 180]);
  assert.equal(file.subarray(37, 41).toString(), 'IDAT');
  const bytes = file.subarray(41, 41 + file.readUInt32BE(33));
  const raw = inflateSync(bytes);
  assert.equal(raw.length, (w * 3 + 1) * h);
  for (let i = 0; i < h; i++) assert.equal(raw[i * (w * 3 + 1)], 0);
  return raw;
}
try {
  const p = await browser.newPage();
  await observe(p);
  await p.goto(url);
  await p.waitForSelector('#status.good');
  const archive = await download(p, '#export');
  const receipt = extract(archive, 'receipt.json');
  const checker = extract(archive, 'check.html');
  const left = extract(archive, 'variant-01.jpg'),
    right = extract(archive, 'variant-02.jpg');
  assert.ok(!checker.toString().includes('sample-portrait'));
  const fresh = path.join(dir, 'check.html');
  writeFileSync(fresh, checker);
  await p.click('#trySwap');
  await p.waitForSelector('#repair');
  assert.match(await p.innerText('#experiment'), /Different bytes/);
  const testZip = await download(p, '#exportTrial');
  const expected = extract(testZip, 'expected.png'),
    wrong = extract(testZip, 'selected.png');
  const measurements = JSON.parse(extract(testZip, 'measurements.json'));
  assert.equal(expected.length, wrong.length);
  assert.equal(measurements[0].name, measurements[1].name);
  assert.equal(digest(expected), measurements[0].sha256);
  assert.equal(digest(wrong), measurements[1].sha256);
  const decoded = decodePNG(expected),
    other = decodePNG(wrong);
  assert.notDeepEqual(decoded, other);
  console.log(
    'Independent zlib decode',
    expected.length,
    'bytes per PNG,',
    decoded.filter((b, i) => b !== other[i]).length,
    'different raw RGB channel values',
  );
  await p.click('#repair');
  await p.waitForSelector('#experiment .passed');
  await p.click('#repair');
  await p.waitForSelector('#experiment .failed');
  await p.click('#goPrepare');
  await p.click('#paste');
  await p.fill('#instructions', 'Centre: JPG 3 x 4 cm max 20 KB');
  await p.click('#parse');
  assert.match(await p.innerText('#parsed'), /px/);
  await p.click('#fillExample');
  await p.click('#parse');
  assert.equal(await p.locator('#parsed .review').count(), 4);
  await p.click('#apply');
  await p.waitForSelector('#status.good');
  await p.click('#clearAll');
  assert.equal(await p.locator('.row').count(), 0);
  await p.close();
  const q = await browser.newPage();
  await observe(q);
  await q.goto(pathToFileURL(fresh).href);
  const renamed = upload('renamed.jpg', left),
    square = upload('variant-02.jpg', right),
    mixed = upload('variant-01.jpg', wrong);
  await q.setInputFiles('#pick', [renamed, square]);
  await q.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Complete match'),
  );
  assert.match(await q.innerText('#files'), /Renamed/);
  await q.setInputFiles('#pick', [mixed, square]);
  await q.waitForFunction(() => document.querySelector('#status').textContent.includes('Review needed'));
  assert.match(await q.innerText('#files'), /Changed/);
  await q.click('#clear');
  assert.doesNotMatch(await q.innerText('#files'), /renamed.jpg/);
  await q.close();
  const v = await browser.newPage();
  await observe(v);
  await v.goto(url);
  await v.waitForSelector('#status.good');
  await v.click('#clearAll');
  await v.click('[data-page=verify]');
  await v.setInputFiles('#refFile', upload('receipt.json', receipt));
  await v.waitForSelector('.tag');
  await v.setInputFiles('#batchFile', [renamed, square]);
  await v.waitForSelector('#report .passed');
  await v.setInputFiles('#batchFile', [renamed, renamed]);
  await v.waitForSelector('#report .failed');
  assert.match(await v.innerText('#report'), /Duplicate/);
  assert.match(await v.innerText('#report'), /Missing/);
  const bad = JSON.parse(receipt);
  bad.variants[1].sha256 = 'x';
  await v.setInputFiles('#refFile', upload('wrong.json', Buffer.from(JSON.stringify(bad))));
  await v.waitForSelector('#report .warn');
  assert.ok(await v.isDisabled('#batch'));
  await v.click('#clearAll');
  await v.click('#reset');
  await v.waitForSelector('#status.good');
  for (const width of [320, 390, 768, 1024, 1366]) {
    await v.setViewportSize({ width, height: 880 });
    for (const name of ['prepare', 'verify', 'swap']) {
      await v.click('[data-page=' + name + ']');
      if (name === 'swap') await v.waitForSelector('#repair');
      assert.ok(
        await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        name + ' overflow ' + width,
      );
    }
  }
  assert.deepEqual(issues, []);
  assert.deepEqual(requests, []);
  console.log(
    'PASS portable checker, fresh receipt, substitution, rename, duplicates, malformed reference, reviewed text, 15 layouts, zero HTTP requests',
  );
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
