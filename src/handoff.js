import { validateRules, passes, minPartition } from './solver.js';

// v1 receipts remain usable. Project only trusted shape, never copy unknown fields.
export function readReceipt(raw) {
  const refuse = () => {
    throw Error('Invalid or inconsistent receipt. Use the original receipt.json from a complete pack.');
  };
  if (typeof raw !== 'string' || raw.length > 64000) refuse();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    refuse();
  }
  if (
    data?.schema !== 'packetweave/receipt-v1' ||
    !Array.isArray(data.routes) ||
    !Array.isArray(data.variants)
  )
    refuse();
  if (data.routes.length > 8 || !data.variants.length || data.variants.length > data.routes.length)
    refuse();
  const rules = data.routes.map((r) => r?.rule);
  if (validateRules(rules).length || data.verifiedCount !== data.variants.length) refuse();
  const min = minPartition(rules).length;
  if (data.theoreticalMinimum !== min || data.optimal !== (min === data.variants.length)) refuse();
  const seen = new Set();
  const entries = data.variants.map((v, i) => {
    if (!v || !['image/jpeg', 'image/png'].includes(v.format)) refuse();
    const { filename, format, width, height, bytes, sha256 } = v;
    if (
      filename !==
      'variant-' + String(i + 1).padStart(2, '0') + (format === 'image/jpeg' ? '.jpg' : '.png')
    )
      refuse();
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || seen.has(sha256)) refuse();
    seen.add(sha256);
    if (![width, height, bytes].every((n) => Number.isInteger(n) && n > 0)) refuse();
    const routes = data.routes.filter((r) => r.filename === filename);
    if (!routes.length || routes.some((r) => r.rule.name !== r.destination || !passes(v, r.rule)))
      refuse();
    const compatible = rules.filter((r) => passes(v, r)).map((r) => r.name);
    if (JSON.stringify(v.destinations) !== JSON.stringify(compatible)) refuse();
    return { filename, format, width, height, bytes, sha256, labels: routes.map((r) => r.destination) };
  });
  if (entries.reduce((n, e) => n + e.labels.length, 0) !== data.routes.length) refuse();
  return entries;
}

// These two dependency-free functions also run inside the exported HTML.
export function comparePack(expected, actual) {
  const used = new Set();
  const rows = actual.map((f) => {
    const match = expected.find((v) => v.sha256 === f.sha256 && v.bytes === f.bytes);
    const named = expected.find((v) => v.filename.toLowerCase() === f.name.toLowerCase());
    let state;
    if (f.error) state = 'Unreadable';
    else if (!match) state = named ? 'Changed' : 'Unknown';
    else if (used.has(match.sha256)) state = 'Duplicate';
    else if (named && named !== match) state = 'Swapped name';
    else state = f.name === match.filename ? 'Exact' : 'Renamed';
    if (match) used.add(match.sha256);
    return { name: f.name, state, match };
  });
  const missing = expected.filter((v) => !used.has(v.sha256));
  const clean =
    expected.length > 0 && !missing.length && rows.every((r) => ['Exact', 'Renamed'].includes(r.state));
  return { rows, missing, clean, found: used.size };
}
export async function fingerprint(files) {
  if (
    files.length < 1 ||
    files.length > 16 ||
    files.some((f) => f.size > 10000000) ||
    files.reduce((n, f) => n + f.size, 0) > 80000000
  )
    throw Error('Choose 1–16 images, up to 10 MB each and 80 MB total.');
  if (!globalThis.crypto?.subtle)
    throw Error('Use a browser with Web Crypto on HTTPS or open this file locally.');
  const out = [];
  for (const f of files) {
    const file = { name: f.name, bytes: f.size };
    try {
      const hash = await crypto.subtle.digest('SHA-256', await f.arrayBuffer());
      file.sha256 = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      file.error = true;
    }
    out.push(file);
  }
  return out;
}
export function reportLines(report) {
  return [
    ...report.rows.map((r) => ({
      state: r.state,
      name: r.name,
      help: r.match
        ? r.match.filename + ' → ' + r.match.labels.join(' · ')
        : r.state === 'Changed'
          ? 'Same name, different bytes. Retrieve the original export.'
          : 'No match in this receipt. Set this file aside.',
    })),
    ...report.missing.map((m) => ({
      state: 'Missing',
      name: m.filename,
      help: 'Needed for ' + m.labels.join(' · '),
    })),
  ];
}
export function verifiedReference(text) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then((b) =>
    Array.from(new Uint8Array(b).slice(0, 8), (v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
      .match(/.{4}/g)
      .join(' '),
  );
}

function portable(expected) {
  const $ = (id) => document.getElementById(id);
  const table = $('files');
  let revision = 0;
  function row(state, name, details) {
    const box = document.createElement('article');
    for (const [tag, text] of [
      ['b', state],
      ['strong', name],
      ['small', details],
    ]) {
      const el = document.createElement(tag);
      el.textContent = text;
      box.append(el);
    }
    if (!['Expected', 'Exact', 'Renamed'].includes(state)) box.className = 'warning';
    table.append(box);
  }
  function reset() {
    revision++;
    $('pick').value = '';
    $('status').textContent = 'Choose all the exported images together.';
    table.replaceChildren();
    for (const v of expected) row('Expected', v.filename, v.labels.join(' · '));
  }
  $('clear').onclick = reset;
  $('pick').onchange = async (e) => {
    const input = Array.from(e.target.files);
    if (!input.length) return;
    reset();
    const rev = revision;
    try {
      const result = comparePack(expected, await fingerprint(input));
      if (rev !== revision) return;
      $('status').textContent =
        (result.clean ? 'Complete match' : 'Review needed') +
        ' · ' +
        result.found +
        ' of ' +
        expected.length +
        ' images found';
      table.replaceChildren();
      for (const r of reportLines(result)) row(r.state, r.name, r.help);
    } catch (err) {
      if (rev === revision) $('status').textContent = err.message;
    }
  };
  reset();
}
export async function portableHTML(receiptText) {
  const expected = readReceipt(receiptText);
  const tag = await verifiedReference(receiptText);
  // Escape markup boundaries even if a label contains a literal closing script tag.
  const data = JSON.stringify(expected)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
  const script = [comparePack, fingerprint, reportLines, portable].map((f) => f.toString()).join('\n');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Check this pack · PacketWeave</title><style>
*{box-sizing:border-box}body{background:#f3f6f7;color:#152f35;margin:8vh auto;padding:20px;max-width:675px;font:16px/1.5 system-ui;overflow-wrap:anywhere}
h1{letter-spacing:-1.5px;font-size:36px;margin-bottom:5px}code{color:#00695f}p,small{color:#465e68}article{margin-bottom:8px;background:white;border:1px solid #dbe3e7;border-radius:14px;padding:16px}
article b{color:#066855;float:right}article.warning b{color:#a73316}small,strong{display:block}button,input::file-selector-button{border:0;border-radius:8px;background:#154640;color:white;font:inherit;padding:10px 16px;cursor:pointer}
input{max-width:100%;margin-bottom:8px}h2{font-size:18px}button{background:white;color:#154640}</style>
<strong>PacketWeave · Offline checker</strong><h1>Check this pack</h1>
<code>Receipt ID · ${tag}</code>
<p>Use a checker you trust. Compare this ID with the sender’s copy. Choose the extracted JPG or PNG files, even if they have been renamed. Files stay on this device.</p>
<input id="pick" type="file" multiple accept="image/png,image/jpeg" aria-label="Select the exported images"> <button id="clear">Clear</button>
<h2 id="status" role="status"></h2><section id="files"></section>
<small>Exact matches compare every SHA-256 digit against this reference. Review the actual photos yourself. A modified reference can mislead you. This page cannot verify the sender or the person pictured.</small>
<script>"use strict";\n${script}\nportable(${data});<\/script></html>`;
}
