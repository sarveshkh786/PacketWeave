import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { demoRules } from '../src/solver.js';
execFileSync(process.execPath, ['scripts/release.mjs']);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 950 } });
  p.setDefaultTimeout(5000);
  const errors = [],
    requests = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await p.goto(pathToFileURL('dist/PacketWeave.html').href);
  const ready = () => p.waitForSelector('#status.good');
  await ready();
  assert.equal(await p.locator('.variant').count(), 2);
  assert.equal(await p.locator('.wires path').count(), 4);
  await p.click('#why');
  assert.match(await p.innerText('dialog'), /Width windows/);
  await p.keyboard.press('Escape');
  await p.locator('.variant').first().click();
  await p.waitForSelector('#single');
  await p.click('#close');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#export')]);
  const zip = await dl.path();
  execFileSync('unzip', ['-t', zip]);
  const extract = (name) => execFileSync('unzip', ['-p', zip, name]);
  const receipt = JSON.parse(extract('receipt.json'));
  assert.equal(receipt.routes.length, 4);
  assert.ok(receipt.optimal);
  assert.equal(extract('routing.csv').toString().split('\r\n').length, 5);
  for (const v of receipt.variants) {
    const bytes = extract(v.filename);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), v.sha256);
    assert.equal(bytes.length, v.bytes);
    assert.equal(bytes.readUInt16BE(), 0xffd8);
    const dims = await p.evaluate(async (b) => {
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + b;
      await img.decode();
      return [img.width, img.height];
    }, bytes.toString('base64'));
    assert.deepEqual(dims, [v.width, v.height]);
    for (const route of receipt.routes.filter((r) => r.filename === v.filename)) {
      const r = route.rule;
      assert.ok(
        r.formats.includes(v.format) &&
          v.width >= r.minW &&
          v.width <= r.maxW &&
          v.height >= r.minH &&
          v.height <= r.maxH &&
          bytes.length >= r.minB &&
          bytes.length <= r.maxB,
      );
    }
    console.log(v.filename, dims, bytes.length, 'bytes');
  }
  await p.setInputFiles('#auditFile', {
    name: 'renamed.jpg',
    mimeType: 'image/jpeg',
    buffer: extract('variant-01.jpg'),
  });
  await p.waitForSelector('dialog');
  assert.match(await p.innerText('dialog'), /Exact byte match.*variant-01/);
  await p.click('#close');
  await p.locator('.row').first().click();
  await p.fill('#minW', '500');
  await p.click('#edit button');
  assert.match(await p.innerText('#error'), /width/);
  await p.click('#close');
  const load = (rules) =>
    p.setInputFiles('#json', {
      name: 'r.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(rules)),
    });
  await load([{ ...demoRules()[0], maxB: 1 }, demoRules()[2]]);
  await p.waitForSelector('#status.warn');
  assert.ok(await p.isDisabled('#export'));
  await load([{ ...demoRules()[0], name: '<img src=x>', formats: ['image/png'], maxB: 500000 }]);
  await ready();
  assert.equal(await p.locator('.port img').count(), 0);
  assert.match(await p.innerText('.variant'), /\.png/);
  await p.setInputFiles('#file', {
    name: 'broken.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from([255, 216, 255]),
  });
  await p.waitForSelector('dialog');
  assert.ok(await p.isDisabled('#export'));
  await p.click('#close');
  await p.click('#reset');
  await ready();
  await p.setInputFiles('#file', {
    name: 'source.jpg',
    mimeType: 'image/jpeg',
    buffer: extract('variant-01.jpg'),
  });
  await ready();
  await p.setViewportSize({ width: 360, height: 800 });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.click('#new');
  await p.fill('#name', 'Solo');
  await p.click('#edit button');
  await ready();
  assert.equal(await p.locator('.row').count(), 1);
  await p.click('#clear');
  assert.equal(await p.locator('.variant').count(), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log(
    'PASS',
    browser.version(),
    'offline release, ZIP, audit, edit, partial, PNG, corrupt input, replacement, mobile, clear, zero HTTP requests',
  );
} finally {
  await browser.close();
}
