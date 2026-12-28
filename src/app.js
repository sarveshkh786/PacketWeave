import { sampleText, parseRules } from './ruletext.js';
import { readReceipt, comparePack, reportLines, verifiedReference, fingerprint } from './handoff.js';
import { demoPortrait, portrait, storedPNG } from './specimen.js';
import {
  checks,
  validateRules,
  demoRules,
  FORMATS,
  formatName,
  kb,
  conflicts,
  intersect,
  members,
} from './solver.js';
import { sha256, generateVariants, inspect } from './encode.js';
import { variantName, packExport, receiptFor, zipFiles } from './archive.js';

const $ = (id) => document.getElementById(id);
const paths = {
  swap: 'M3 7h17l-4-4 M21 17H4l4 4',
  paste: 'M9 5H5v16h14V5h-4 M9 3h6v4H9z M9 12h6 M9 16h4',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  lock: 'M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3l-1 2 M12 17v.2',
  refresh: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  image: 'M3 4h18v16H3z M3 17l5-5 4 4 4-6 5 6 M8 8h1',
  list: 'M9 6h12 M9 12h12 M9 18h12 M3 6h1 M3 12h1 M3 18h1',
  route: 'M4 4h5v5H4z M15 15h5v5h-5z M9 6h8v5 M7 13v5h8',
  upload: 'M3 15v5h18v-5 M12 16V3 M6 9l6-6 6 6',
  download: 'M3 15v5h18v-5 M12 3v13 M6 10l6 6 6-6',
  edit: 'M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4',
  arrow: 'M3 12h18 M15 6l6 6-6 6',
  next: 'M9 6l6 6-6 6',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7 12l3 3 7-7',
};
const icon = (k) =>
  '<i><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg></i>';
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const dialog = document.querySelector('dialog');
function show(title, html) {
  $('panel').innerHTML = '<h2 id="modalTitle">' + esc(title) + '</h2>' + html;
  dialog.showModal();
}
$('close').onclick = () => dialog.close();
dialog.onclose = () => {
  if (dialog.open) return;
  $('panel').replaceChildren();
};
$('guide').onclick = () =>
  show(
    'How it works',
    `
<p>Start with the fictional demo or select your own source. Drop a JPG or PNG up to 20 MB and 20 megapixels. The demo rules stay until you edit or import them.</p>
<p>Enter each portal’s actual limits. Use New set to replace every demo rule with your first destination. Use equal endpoints for exact dimensions. Check whether the portal uses decimal kB (1,000 bytes) or KiB (1,024 bytes).</p>
<p>Follow the coloured lines to see which destinations share a file. Select a file to preview it. Use Verify files with a separately saved receipt to catch the wrong attachment after transfer. White margins preserve the whole image. Transparent areas become white. Animated PNGs become still images.</p>
<p>We check format, pixels and bytes. Confirm content and framing yourself. ZIPs contain your images and destination names. Keep them private. Clear removes the active image from this page.</p>`,
  );
function download(blob, name) {
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
let rules = demoRules(),
  source,
  sourceUrl,
  result,
  urls = [],
  generation = 0;
const colors = ['#5651d7', '#098575', '#008177', '#b53e92', '#7862b6', '#526c87', '#8d6132', '#558735'];
const range = (lo, hi) => (lo === hi ? lo : lo + '–' + hi);
const sizeText = (m) => m.width + ' × ' + m.height + ' px · ' + kb(m.bytes);
function drawRules() {
  $('count').textContent = rules.length + '/8';
  $('add').disabled = rules.length >= 8;
  $('rules').innerHTML = rules
    .map(
      (r, i) =>
        `<button class="row"><b class="num">0${i + 1}</b><span>${esc(r.name)}<small>${r.formats.map(formatName).join('/')} · ${range(r.minW, r.maxW)} × ${range(r.minH, r.maxH)} px · ${r.minB ? range(r.minB / 1000, r.maxB / 1000) + ' kB' : '≤ ' + kb(r.maxB)}</small></span>${icon('edit')}</button>`,
    )
    .join('');
  document.querySelectorAll('.row').forEach((el, i) => (el.onclick = () => edit(i)));
}
function edit(i, fresh = false) {
  const r = (!fresh && rules[i]) || { ...demoRules()[0], id: crypto.randomUUID(), name: '' };
  const pairs = [
    ['W', 'width (px)'],
    ['H', 'height (px)'],
    ['B', 'size (kB)'],
  ];
  show(
    fresh ? 'Replace all destinations' : rules[i] ? 'Edit destination' : 'Add destination',
    `<form id="edit">
  <label>Destination name<input required maxlength="80" id="name" value="${esc(r.name)}"></label>
  <label>Accepted format<select id="format">${['JPG', 'PNG', 'JPG or PNG'].map((v, j) => '<option value="' + j + '" ' + ((r.formats.length === 2 ? 2 : FORMATS.indexOf(r.formats[0])) === j ? 'selected' : '') + '>' + v + '</option>').join('')}</select></label>
  ${pairs.map(([k, l]) => '<div class="pair">' + ['min', 'max'].map((s) => `<label>${s === 'min' ? 'Min' : 'Max'} ${l}<input required type="number" id="${s + k}" value="${r[s + k] / (k === 'B' ? 1000 : 1)}" min="${k === 'B' ? 0 : 1}" max="${k === 'B' ? 10000 : 2400}" step="${k === 'B' ? 0.001 : 1}"></label>`).join('') + '</div>').join('')}
  <small>For an exact dimension, enter the same value twice. 1 kB = 1,000 bytes.</small><p id="error" role="alert"></p>
  <button class="primary">Save destination</button></form>${!fresh && rules[i] && rules.length > 1 ? '<button class="danger" id="remove">Remove destination</button>' : ''}`,
  );
  if ($('remove'))
    $('remove').onclick = () => {
      rules.splice(i, 1);
      dialog.close();
      refresh();
    };
  $('edit').onsubmit = (e) => {
    e.preventDefault();
    const f = +$('format').value;
    const next = { id: r.id, name: $('name').value.trim(), formats: f === 2 ? FORMATS : [FORMATS[f]] };
    for (const [k] of pairs)
      for (const s of ['min', 'max'])
        next[s + k] = Math.round($(s + k).valueAsNumber * (k === 'B' ? 1000 : 1));
    const updated = fresh ? [] : rules.slice();
    updated[i] = next;
    const errors = validateRules(updated);
    if (errors.length) {
      $('error').textContent = errors[0];
      return;
    }
    rules = updated;
    dialog.close();
    refresh();
  };
}
$('new').onclick = () => edit(0, true);
$('add').onclick = () => edit(rules.length);
$('more').onclick = () => {
  show(
    'Destination rules',
    '<p>Save just the rules and names, or replace them with a saved set. Save these files privately.</p><div class="stack"><button id="save" class="primary">Save rules</button><button id="load" class="outline">Import rules</button></div>',
  );
  $('save').onclick = () =>
    download(
      new Blob([JSON.stringify(rules, null, 2)], { type: 'application/json' }),
      'destinations.json',
    );
  $('load').onclick = () => {
    dialog.close();
    $('json').click();
  };
};
$('json').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 32000) throw Error('Use a rules file under 32 kB.');
    const data = JSON.parse(await file.text());
    const errors = validateRules(data);
    if (errors.length) throw Error(errors[0]);
    rules = data.map((r) => Object.fromEntries(Object.keys(demoRules()[0]).map((k) => [k, r[k]])));
    refresh();
  } catch (err) {
    show('Cannot import rules', esc(err.message));
  }
};
function resetOutput() {
  observer.disconnect();
  redraw = () => {};
  generation++;
  forgetCheck();
  urls.forEach((url) => URL.revokeObjectURL(url));
  urls = [];
  result = null;
  $('current').disabled = true;
  $('export').disabled = true;
  $('status').className = '';
  $('status').textContent = 'Waiting';
  $('output').innerHTML = '<p class="message">Choose a source image to generate your files.</p>';
}
function clear() {
  resetOutput();
  source?.bitmap.close();
  source = null;
  $('sample').hidden = true;
  URL.revokeObjectURL(sourceUrl);
  sourceUrl = null;
  $('clear').disabled = true;
  $('drop').innerHTML =
    icon('upload') +
    '<span>Choose or drop an image<small>JPG or PNG · Up to 20 MB and 20 MP</small></span>';
}
async function openImage(file, example = false) {
  clear();
  const run = generation;
  try {
    const input = await file;
    const src = await inspect(input);
    if (run !== generation) {
      src.bitmap.close();
      return;
    }
    source = src;
    $('sample').hidden = !example;
    sourceUrl = URL.createObjectURL(input);
    $('clear').disabled = false;
    $('drop').innerHTML =
      `<img alt="" src="${sourceUrl}"><span>${esc(input.name)}<small>${sizeText(src)}</small><small>Click or drop to replace</small></span>${icon('upload')}`;
    refresh();
  } catch (err) {
    if (run === generation) show('Cannot open image', esc(err.message));
  }
}
$('clear').onclick = clear;
$('drop').onclick = () => $('file').click();
$('file').onchange = (e) => {
  if (e.target.files.length) openImage(e.target.files[0]);
  e.target.value = '';
};
$('drop').ondragover = (e) => {
  e.preventDefault();
  $('drop').classList.add('over');
};
$('drop').ondragleave = () => $('drop').classList.remove('over');
$('drop').ondrop = (e) => {
  e.preventDefault();
  $('drop').ondragleave();
  if (e.dataTransfer.files.length) openImage(e.dataTransfer.files[0]);
};
$('reset').onclick = () => {
  rules = demoRules();
  drawRules();
  openImage(demoPortrait(), true);
};

async function refresh() {
  drawRules();
  resetOutput();
  if (!source) return;
  if (!rules.length) {
    $('output').innerHTML =
      '<p class="message">Add your first destination or paste its upload rules.</p>';
    return;
  }
  const run = generation;
  $('status').textContent = 'Checking…';
  try {
    const refRevision = revision;
    const pack = await generateVariants(
      source,
      rules,
      (p) => {
        if (run === generation)
          $('output').innerHTML = '<p class="message">Testing rule combination ' + p.attempted + '…</p>';
      },
      () => run !== generation,
    );
    if (run !== generation) return;
    result = pack;
    render();
    if (pack.complete && !receipt && refRevision === revision) useCurrent();
  } catch (err) {
    if (run !== generation) return;
    resetOutput();
    $('status').textContent = 'Failed';
    $('output').textContent = err.message;
  }
}
function preview(i) {
  const v = result.variants[i];
  show(
    variantName(v, i),
    `<img class="preview" alt="Generated file" src="${urls[i]}">
  <p>${sizeText(v.meta)} (${v.meta.bytes} bytes) · ${formatName(v.meta.format)}</p>
  <p>Passes all four checks for ${members(v.mask, rules)
    .map((r) => esc(r.name))
    .join(', ')}.</p>
  ${v.padded ? '<p class="warn">White margins added to preserve framing.</p>' : ''}
  ${v.upscaled ? '<p class="warn">Enlarged from the original. Inspect sharpness.</p>' : ''}
  <small>SHA-256</small><code>${v.sha256}</code><button class="primary" id="single">Download image</button>`,
  );
  $('single').onclick = () => download(v.blob, variantName(v, i));
}
function render() {
  const { variants, complete, optimal, lowerBound, attempted } = result;
  const routes = rules.map((_, i) => variants.findIndex((v) => v.mask & (1 << i)));
  urls = variants.map((v) => URL.createObjectURL(v.blob));
  $('status').textContent = complete ? '✓ Verified' : 'Incomplete';
  $('status').className = complete ? 'good' : 'warn';
  $('export').disabled = !complete;
  const missing = rules.filter((_, i) => routes[i] < 0);
  const issues = [];
  rules.forEach((r, i) =>
    rules.slice(i + 1).forEach((s) => {
      const why = conflicts(intersect([r, s]));
      if (why.length)
        issues.push(
          '<p><b>' + esc(r.name) + ' + ' + esc(s.name) + '</b><br>' + why.join('<br>') + '</p>',
        );
    }),
  );
  $('output').innerHTML =
    `<div class="summary"><b>${rules.length} destination${rules.length === 1 ? '' : 's'}</b>${icon('arrow')}<b>${variants.length} file${variants.length === 1 ? '' : 's'}</b>${optimal ? '<span class="pill">Proven minimum</span>' : ''}</div>
  <div class="map"><svg class="wires" aria-hidden="true"></svg>
  <div class="col">${rules.map((r, i) => `<div class="port"><span class="dot" style="--ink:${colors[routes[i]] || '#aaa'}"></span>${esc(r.name)}<span class="sr"> → ${routes[i] < 0 ? 'unmatched' : variantName(variants[routes[i]], routes[i])}</span></div>`).join('')}</div>
  <div class="col">${variants.map((v, i) => `<button class="variant" style="--ink:${colors[i]}"><img alt="" src="${urls[i]}"><span>${variantName(v, i)}<small>${v.meta.width} × ${v.meta.height} px<br>${kb(v.meta.bytes)}</small></span></button>`).join('')}</div></div>
  ${complete ? '' : '<p class="warn">No verified match found for ' + missing.map((r) => esc(r.name)).join(', ') + '. Check limits or try another original. Search is bounded.</p>'}
  <button class="detail" id="proof">${icon('check')} ${complete ? 'Format, dimensions and file size verified' : 'View search results'} ${icon('next')}</button>
  <button class="detail" id="why">${icon('route')} Why ${variants.length} file${variants.length === 1 ? '' : 's'}? ${icon('next')}</button>`;
  document.querySelectorAll('.variant').forEach((el, i) => (el.onclick = () => preview(i)));
  $('why').onclick = () =>
    show(
      'Why these files?',
      `<p>The rules alone require at least ${lowerBound} distinct file(s). We tested ${attempted} unique rule combinations. ${optimal ? 'Verified files reach that lower bound, so fewer files cannot work.' : 'A bounded search may miss valid files.'}</p>${issues.join('') || '<p>All rules overlap. Actual byte size still depends on the image.</p>'}`,
    );
  $('proof').onclick = () =>
    show(
      'Verification report',
      rules
        .map((r, i) => {
          const j = routes[i],
            v = variants[j];
          return (
            '<p><b>' +
            esc(r.name) +
            '</b><br>' +
            (v
              ? '✓ ' +
                variantName(v, j) +
                ' · ' +
                formatName(v.meta.format) +
                ' · ' +
                v.meta.width +
                ' × ' +
                v.meta.height +
                ' px · ' +
                v.meta.bytes +
                ' bytes' +
                (v.padded ? ' · White margins' : '') +
                (v.upscaled ? ' · Enlarged' : '')
              : 'Unmatched') +
            '</p>'
          );
        })
        .join('') +
        '<small>Each generated file was decoded again. Select its preview to inspect framing.</small>',
    );
  const svg = document.querySelector('.wires');
  observer.disconnect();
  observer.observe(svg.parentNode);
  function wire() {
    const origin = svg.getBoundingClientRect();
    const ends = document.querySelectorAll('.variant');
    svg.innerHTML = [...document.querySelectorAll('.port')]
      .map((el, i) => {
        const j = routes[i];
        if (j < 0) return '';
        const a = el.getBoundingClientRect(),
          b = ends[j].getBoundingClientRect();
        const x = a.right - origin.left,
          y = a.top + a.height / 2 - origin.top,
          u = b.left - origin.left,
          v = b.top + b.height / 2 - origin.top,
          m = (x + u) / 2;
        return `<path d="M${x} ${y} C${m} ${y} ${m} ${v} ${u} ${v}" stroke="${colors[j]}" stroke-width="2" fill="none"/>`;
      })
      .join('');
  }
  redraw = wire;
  wire();
}
let redraw = () => {};
const observer = new ResizeObserver(() => redraw());
$('export').onclick = async () => {
  const run = generation;
  try {
    const zip = await packExport(result, rules);
    if (run === generation) download(zip, 'packetweave.zip');
  } catch (err) {
    show('Export failed', esc(err.message));
  }
};

$('audit').onclick = () => $('auditFile').click();
$('auditFile').onchange = async (e) => {
  const file = e.target.files[0],
    run = generation;
  e.target.value = '';
  if (!file) return;
  try {
    const meta = await inspect(file);
    meta.bitmap.close();
    const hash = await sha256(file);
    if (run !== generation) return;
    const idx = result?.variants.findIndex((v) => v.sha256 === hash) ?? -1;
    const report = rules.map((r) => {
      const failed = checks(meta, r)
        .filter((c) => !c.pass)
        .map((c) => c.label);
      return (
        '<p><b>' +
        esc(r.name) +
        '</b><br>' +
        (failed.length ? 'Fails ' + failed.join(', ') : '✓ All technical checks pass') +
        '</p>'
      );
    });
    show(
      'Existing file check',
      '<b>' +
        esc(file.name) +
        '</b><small>' +
        formatName(meta.format) +
        ' · ' +
        sizeText(meta) +
        ' · ' +
        meta.bytes +
        ' bytes</small><p>' +
        (idx >= 0
          ? 'Exact byte match for ' + variantName(result.variants[idx], idx)
          : 'No exact match in the current outputs.') +
        '</p>' +
        report.join('') +
        '<small>These checks cannot verify identity or content.</small>',
    );
  } catch (err) {
    if (run === generation) show('Cannot check image', esc(err.message));
  }
};

$('paste').onclick = () => {
  show(
    'Paste upload rules',
    `<p>One destination per line. Use a name, format, dimensions in pixels and size limit.</p>
 <label for="instructions">Rules to review</label><textarea id="instructions" rows="6" maxlength="4096" placeholder="Scholarship: JPG 360 × 480 px, 20–50 KB"></textarea>
 <button class="link" id="fillExample">Load four examples</button>
 <small>KB = 1,000 bytes. KiB = 1,024 bytes. Check any other instructions separately.</small>
 <div id="parsed" aria-live="polite"></div><button class="primary" id="parse">Review rules</button>`,
  );
  const input = $('instructions');
  function invalidate() {
    $('parsed').replaceChildren();
    $('parse').hidden = false;
  }
  input.oninput = invalidate;
  $('fillExample').onclick = () => {
    input.value = sampleText;
    invalidate();
  };
  $('parse').onclick = () => {
    try {
      const next = parseRules(input.value);
      $('parsed').innerHTML =
        next
          .map(
            (r) =>
              `<p class="review"><strong>${esc(r.name)}</strong><small>${r.formats.map(formatName).join('/')} · ${range(r.minW, r.maxW)} × ${range(r.minH, r.maxH)} px · ${range(r.minB, r.maxB)} bytes</small></p>`,
          )
          .join('') +
        '<button id="apply" class="primary">Replace destinations with reviewed rules</button>';
      $('parse').hidden = true;
      $('apply').onclick = () => {
        rules = next;
        dialog.close();
        refresh();
      };
      $('apply').focus();
    } catch (err) {
      $('parsed').innerHTML = '<p class="warn">' + esc(err.message) + '</p>';
    }
  };
};

let receipt = null,
  revision = 0;
function forgetCheck() {
  revision++;
  receipt = null;
  $('receiptInfo').innerHTML = '<p>Load the receipt you kept from the original pack.</p>';
  $('report').replaceChildren();
  $('saveRef').disabled = $('batch').disabled = true;
  $('current').disabled = !result?.complete;
}
async function acceptReceipt(text, label) {
  const entries = readReceipt(text);
  const id = ++revision;
  const tag = await verifiedReference(text);
  if (id !== revision) return;
  receipt = { entries, text };
  $('batch').disabled = $('saveRef').disabled = false;
  $('current').disabled = !result?.complete;
  $('receiptInfo').innerHTML =
    `<p>${esc(label)} · ${entries.length} image${entries.length === 1 ? '' : 's'}</p><small>Receipt ID</small><code class="tag">${tag}</code>`;
  $('report').innerHTML =
    '<h3>Expected files</h3>' +
    entries
      .map(
        (e) =>
          `<article><strong>${e.filename}</strong><small>${e.width} × ${e.height} px · ${e.bytes} bytes</small><p>${e.labels.map(esc).join(' · ')}</p></article>`,
      )
      .join('');
}
function useCurrent() {
  if (!result?.complete) return;
  const text = JSON.stringify(receiptFor(result, rules), null, 2);
  acceptReceipt(text, $('sample').hidden ? 'Current pack' : 'Demo pack').catch((err) => {
    forgetCheck();
    $('report').textContent = err.message;
  });
}
$('current').onclick = useCurrent;
$('readJSON').onclick = () => $('refFile').click();
$('refFile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  forgetCheck();
  const run = revision;
  try {
    if (file.size > 64000) throw Error('Choose a receipt up to 64 kB.');
    const text = await file.text();
    if (revision === run) await acceptReceipt(text, 'Imported receipt');
  } catch (err) {
    if (revision === run) $('report').innerHTML = '<p class="warn">' + esc(err.message) + '</p>';
  }
};
$('saveRef').onclick = () => {
  if (receipt) download(new Blob([receipt.text], { type: 'application/json' }), 'receipt.json');
};
$('clearCheck').onclick = forgetCheck;
async function compareFiles(files) {
  if (!receipt || !files.length) return;
  const run = ++revision;
  $('report').textContent = 'Comparing file contents…';
  try {
    const actual = await fingerprint(files);
    if (run !== revision) return;
    const report = comparePack(receipt.entries, actual);
    $('report').innerHTML =
      `<h3 class="${report.clean ? 'passed' : 'failed'}">${report.clean ? 'Complete match' : 'Review needed'} · ${report.found} of ${receipt.entries.length} files found</h3>` +
      reportLines(report)
        .map(
          (r) =>
            `<article><span class="pill ${['Exact', 'Renamed'].includes(r.state) ? 'good' : 'bad'}">${r.state}</span><strong>${esc(r.name)}</strong><small>${esc(r.help)}</small></article>`,
        )
        .join('') +
      '<small>Matches are relative to this receipt. Only you can check the person pictured.</small>';
  } catch (err) {
    if (run === revision) $('report').textContent = err.message;
  }
}
$('batch').onclick = () => $('batchFile').click();
$('batchFile').onchange = (e) => {
  compareFiles(Array.from(e.target.files));
  e.target.value = '';
};
$('batch').ondragover = (e) => {
  e.preventDefault();
  $('batch').classList.add('over');
};
$('batch').ondragleave = () => $('batch').classList.remove('over');
$('batch').ondrop = (e) => {
  e.preventDefault();
  $('batch').ondragleave();
  compareFiles(Array.from(e.dataTransfer.files));
};

let trial = 0,
  trialURLs = [];
function endTrial() {
  trial++;
  trialURLs.forEach((url) => URL.revokeObjectURL(url));
  trialURLs = [];
  $('experiment').replaceChildren();
}
async function swapTest(correct = false) {
  endTrial();
  const run = trial;
  const area = $('experiment');
  area.textContent = 'Creating and decoding two PNG files…';
  try {
    const reference = storedPNG(portrait(false, 144, 180));
    const candidate = storedPNG(portrait(!correct, 144, 180));
    const files = [reference, candidate];
    const inspected = [];
    for (const f of files) {
      const info = await inspect(f);
      info.bitmap.close();
      inspected.push(info);
    }
    const prints = await fingerprint(files);
    if (run !== trial) return;
    trialURLs = files.map((file) => URL.createObjectURL(file));
    const keys = ['format', 'width', 'height', 'bytes'];
    const same =
      keys.every((key) => inspected[0][key] === inspected[1][key]) && files[0].name === files[1].name;
    const identical = comparePack([{ ...prints[0], filename: reference.name }], [prints[1]]).clean;
    if (!same || identical !== correct)
      throw Error('Unexpected result from the local encoder. Please reload.');
    area.innerHTML = `<div class="specimens">${files.map((f, i) => `<div><span class="eyebrow">${i ? 'Selected file' : 'Expected file'}</span><img src="${trialURLs[i]}" alt="${i && !correct ? 'Different' : 'Expected'} fictional portrait"><b>${f.name}</b><code>${prints[i].sha256.slice(0, 12)}…</code></div>`).join('')}</div>
  <section class="verdict">
  <span class="eyebrow">Live comparison</span><h2>${identical ? 'You found the right copy.' : 'The wrong file passed every size check.'}</h2>
  <dl><div><dt>Filename</dt><dd>photo.png</dd></div><div><dt>Decoded format</dt><dd>${formatName(inspected[0].format)}</dd></div><div><dt>Width × height</dt><dd>${inspected[0].width} × ${inspected[0].height} px</dd></div><div><dt>File size</dt><dd>${inspected[0].bytes.toLocaleString('en-IN')} bytes</dd></div>
  <div class="${identical ? 'passed' : 'failed'}"><dt>SHA-256 check</dt><dd>${identical ? 'Exact match' : 'Different bytes'}</dd></div></dl>
  <p>${identical ? 'All bytes match the reference. The photo still needs a human review.' : 'The upload limits cannot tell these photos apart. A trusted receipt can catch the swap.'}</p>
  <button id="repair" class="primary">${identical ? 'Swap the files again' : 'Use the correct file'} ${icon('arrow')}</button></section>
  <div class="method"><strong>Why are both files the same size?</strong> We draw two portraits on your device and store the same number of uncompressed RGB pixels. No filler bytes. The short previews above stand for two full SHA-256 digests. <button class="link" id="exportTrial">Download test files</button></div>`;
    $('repair').onclick = () => swapTest(!correct);
    $('repair').focus({ preventScroll: true });
    $('exportTrial').onclick = async () =>
      download(
        await zipFiles([
          { name: 'expected.png', blob: reference },
          { name: 'selected.png', blob: candidate },
          { name: 'measurements.json', blob: new Blob([JSON.stringify(prints, null, 2)]) },
        ]),
        'packetweave-test.zip',
      );
  } catch (err) {
    if (run === trial) area.textContent = err.message;
  }
}
function navigate(page) {
  for (const name of ['prepare', 'verify', 'swap']) $(name).hidden = name !== page;
  document.querySelectorAll('[data-page]').forEach((b) => {
    if (b.dataset.page === page) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  if (page === 'swap') swapTest();
  else endTrial();
  window.scrollTo(0, 0);
}
document.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => navigate(b.dataset.page)));
$('trySwap').onclick = () => navigate('swap');
$('return').onclick = $('goPrepare').onclick = () => navigate('prepare');
$('clearAll').onclick = () => {
  clear();
  rules = [];
  drawRules();
  forgetCheck();
  navigate('prepare');
  $('drop').focus();
};
$('reset').click();
// Deep links load only built-in examples. No file data or receipt is read from the URL.
if (location.hash === '#swap' || location.hash === '#verify') navigate(location.hash.slice(1));
