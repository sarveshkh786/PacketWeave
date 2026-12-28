import {demoPortrait} from './specimen.js';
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
import { variantName, packExport } from './archive.js';

const $ = (id) => document.getElementById(id);
const paths = {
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
  $('panel').innerHTML = '<h2>' + esc(title) + '</h2>' + html;
  dialog.showModal();
}
$('close').onclick = () => dialog.close();
dialog.onclose = () => {
  $('panel').replaceChildren();
};
$('guide').onclick = () =>
  show(
    'How it works',
    `
<p>Start with the fictional demo or select your own source. Drop a JPG or PNG up to 20 MB and 20 megapixels. The demo rules stay until you edit or import them.</p>
<p>Enter each portal’s actual limits. Use New set to replace every demo rule with your first destination. Use equal endpoints for exact dimensions. Check whether the portal uses decimal kB (1,000 bytes) or KiB (1,024 bytes).</p>
<p>Follow the coloured lines to see which destinations share a file. Select a file to preview it. White margins preserve the whole image. Transparent areas become white. Animated PNGs become still images.</p>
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
const colors = ['#445dff', '#e16b30', '#008177', '#b53e92', '#7862b6', '#526c87', '#8d6132', '#558735'];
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
$('save').onclick = () =>
  download(
    new Blob([JSON.stringify(rules, null, 2)], { type: 'application/json' }),
    'destinations.json',
  );
$('load').onclick = () => $('json').click();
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
  urls.forEach((url) => URL.revokeObjectURL(url));
  urls = [];
  result = null;
  $('export').disabled = true;
  $('status').className = '';
  $('status').textContent = 'Waiting';
  $('output').innerHTML = '<p class="message">Choose a source image to generate your files.</p>';
}
function clear() {
  resetOutput();
  source?.bitmap.close();
  source = null;
  URL.revokeObjectURL(sourceUrl);
  sourceUrl = null;
  $('clear').disabled = true;
  $('drop').innerHTML =
    icon('upload') +
    '<span>Choose or drop an image<small>JPG or PNG · Up to 20 MB and 20 MP</small></span>';
}
async function openImage(file) {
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
  openImage(demoPortrait());
};

async function refresh() {
  drawRules();
  resetOutput();
  if (!source) return;
  const run = generation;
  $('status').textContent = 'Checking…';
  try {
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
$('reset').click();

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
