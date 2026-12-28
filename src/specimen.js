// Original, fictional portraits. Paths use a common 360 x 450 artboard.
import { crc32 } from './archive.js';
export function portrait(second = false, width = 864, height = 1080) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const x = c.getContext('2d');
  x.scale(width / 360, height / 450);
  const ink = '#242139',
    skin = second ? '#b86c45' : '#d98a59',
    shadow = second ? '#884431' : '#b75d39';
  const fill = (color, d) => {
    x.fillStyle = color;
    x.fill(new Path2D(d));
  };
  const line = (color, w, d) => {
    x.strokeStyle = color;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.stroke(new Path2D(d));
  };
  const oval = (color, cx, cy, a, b) => {
    x.fillStyle = color;
    x.beginPath();
    x.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2);
    x.fill();
  };
  x.fillStyle = second ? '#bbdbeb' : '#f9d2aa';
  x.fillRect(0, 0, 360, 450);
  if (!second) {
    oval(ink, 181, 201, 115, 154);
    oval(ink, 132, 276, 87, 78);
    oval(ink, 232, 276, 82, 86);
  } else {
    oval(ink, 180, 145, 101, 103);
    for (const [i, j, a] of [
      [101, 102, 39],
      [135, 70, 38],
      [174, 64, 33],
      [208, 58, 34],
      [250, 86, 35],
      [266, 120, 22],
    ])
      oval(ink, i, j, a, a);
  }
  fill(skin, 'M139 235H220L226 305L264 334L180 402L90 330L134 303Z');
  fill(shadow, 'M139 238H220L223 279Q183 314 134 300Z');
  for (const i of [93, 267]) {
    oval(skin, i, 193, 21, 29);
    oval(shadow, i, 193, 11, 17);
  }
  fill(skin, 'M93 133Q162 46 263 125L261 206Q253 260 205 280Q181 291 157 280Q101 256 96 206Z');
  if (!second) {
    fill(ink, 'M90 180Q146 145 165 103Q184 143 267 161L274 117L197 63L112 85Z');
    line('#454061', 5, 'M84 131Q97 65 174 68M193 76Q205 112 257 126');
    for (const i of [87, 273]) {
      oval('#ffcc66', i, 222, 7, 7);
      line('#ffcc66', 4, 'M' + i + ' 229v17');
    }
  } else {
    fill(ink, 'M88 160L112 121Q210 147 255 105L270 162L271 90L121 72Z');
    fill(ink, 'M98 208Q133 257 147 248Q181 227 209 247Q234 255 261 205L258 241Q183 347 105 243Z');
  }
  for (const i of [139, 221]) {
    line(ink, 6, 'M' + (i - 20) + ' 169q19 -11 38 0');
    oval(ink, i, 190, 6, 10);
    oval('#fff', i + 2, 187, 2, 3);
  }
  line(shadow, 4, 'M177 191L170 216Q179 222 186 216');
  if (second) {
    line(
      '#f9bf69',
      4,
      'M102 178H164Q174 217 135 216Q102 215 102 178M196 178H258Q258 215 225 216Q186 217 196 178M164 185Q180 180 196 185',
    );
  } else {
    oval('#d67553', 126, 218, 13, 6);
    oval('#d67553', 233, 218, 13, 6);
  }
  line(
    second ? '#ffe3bb' : '#742e38',
    4,
    second ? 'M164 248Q180 258 197 246' : 'M159 237Q180 254 201 237',
  );
  fill(
    second ? '#4762aa' : '#07685e',
    'M0 450L18 385Q24 360 55 345L130 302L180 343L231 302L308 346Q338 358 342 386L360 450Z',
  );
  fill('#ffffee', 'M130 302L180 343L231 302L258 318L224 383L180 347L136 383L103 318Z');
  line(second ? '#263f86' : '#03463f', 5, 'M180 351V450M72 408L76 450M288 408L283 450');
  for (const y of [381, 415]) oval('#f9ddb1', 192, y, 4, 4);
  return c;
}
export async function demoPortrait() {
  const file = await new Promise((resolve) => portrait().toBlob(resolve, 'image/png'));
  return new File([file], 'sample-portrait.png', { type: 'image/png' });
}

// Both demonstration PNGs store every RGB scanline uncompressed. The exact length
// follows from geometry alone. No padding, ancillary metadata or trailing bytes.
const be = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
function chunk(type, data) {
  const body = new Uint8Array(4 + data.length);
  body.set(new TextEncoder().encode(type));
  body.set(data, 4);
  return [new Uint8Array(be(data.length)), body, new Uint8Array(be(crc32(body)))];
}
export function storedPNG(canvas) {
  const { width: w, height: h } = canvas;
  if (!w || !h || w * h > 1000000) throw Error('Unsupported specimen dimensions');
  const pixels = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const raw = new Uint8Array((w * 3 + 1) * h);
  let a = 1,
    b = 0;
  for (let i = 0, j = 0; i < pixels.length; i += 4) {
    if (i % (w * 4) === 0) j++;
    raw[j++] = pixels[i];
    raw[j++] = pixels[i + 1];
    raw[j++] = pixels[i + 2];
  }
  for (const v of raw) {
    a = (a + v) % 65521;
    b = (b + a) % 65521;
  }
  const z = new Uint8Array(6 + 5 * Math.ceil(raw.length / 65535) + raw.length);
  z.set([120, 1]);
  let off = 2;
  for (let i = 0; i < raw.length; i += 65535) {
    const n = Math.min(raw.length - i, 65535);
    z.set([+(n + i === raw.length), n & 255, n >> 8, ~n & 255, (~n >> 8) & 255], off);
    off += 5;
    z.set(raw.subarray(i, i + n), off);
    off += n;
  }
  z.set(be((b << 16) | a), off);
  return new File(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      ...chunk('IHDR', [...be(w), ...be(h), 8, 2, 0, 0, 0]),
      ...chunk('IDAT', z),
      ...chunk('IEND', []),
    ],
    'photo.png',
    { type: 'image/png' },
  );
}
