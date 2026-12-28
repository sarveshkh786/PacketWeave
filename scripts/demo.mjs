// Captioned replay of real UI actions. No network, external images or personal files.
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { writeFileSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';

execFileSync(process.execPath, ['scripts/release.mjs']);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const shots = [];
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 970 } });
  const screen = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.setDefaultTimeout(6000);
  await p.goto(pathToFileURL('dist/PacketWeave.html').href + '#swap');
  await p.waitForSelector('#repair');
  const shot = async (label, title, note, seconds, target) => {
    const box = target ? await p.locator(target).first().boundingBox() : null;
    shots.push({
      label,
      title,
      note,
      seconds,
      box,
      image: (await p.screenshot({ type: 'png' })).toString('base64'),
    });
  };
  await shot(
    'The mix-up',
    'Which photo is yours?',
    'Both files are called photo.png. Each is 144 × 180 pixels and exactly 78,013 bytes.',
    5,
    '.specimens',
  );
  await shot(
    'The mix-up',
    'A wrong file can still fit.',
    'The local check compares the full SHA-256 fingerprint with a trusted reference.',
    4,
    'dl div:last-child',
  );
  await p.click('#repair');
  await p.waitForSelector('#experiment .passed');
  await shot(
    'The fix',
    'The right file, confirmed.',
    'A match proves the bytes agree. Always review the person pictured yourself.',
    4,
    '#experiment .passed',
  );
  await p.click('#goPrepare');
  await p.waitForSelector('#status.good');
  await shot(
    'Prepare',
    'Start with one original.',
    'Use a photo, signature or scan. PacketWeave processes it on this device.',
    4,
    '#drop',
  );
  await p.click('#paste');
  await p.click('#fillExample');
  await p.click('#parse');
  await shot(
    'Prepare',
    'Paste the upload rules.',
    'Check the interpreted limits before applying them. Ambiguous instructions stop the import.',
    5,
    '#parsed',
  );
  await p.click('#apply');
  await p.waitForSelector('#status.good');
  await shot(
    'Reuse',
    'Four portals. Two images.',
    'Follow the lines. Each pair shares a verified file, and fewer files cannot cover these rules.',
    5,
    '.map',
  );
  await p.click('#why');
  await shot(
    'Reuse',
    'Why two?',
    'A 360 × 480 portrait cannot also be a 600 × 600 square. The planner shows the conflicts.',
    4,
    '#panel h2',
  );
  await p.click('#close');
  await shot(
    'Handoff',
    'Take the proof with you.',
    'Download the ZIP. Keep a separate trusted copy of the receipt before moving the images.',
    4,
    '#export',
  );
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#export')]);
  const zip = await file.path();
  const get = (n) => execFileSync('unzip', ['-p', zip, n]);
  const item = (name, buffer) => ({ name, buffer, mimeType: 'image/jpeg' });
  const a = get('variant-01.jpg'),
    b = get('variant-02.jpg');
  writeFileSync('dist/check-demo.html', get('check.html'));
  await p.goto(pathToFileURL('dist/check-demo.html').href);
  await p.setInputFiles('#pick', [item('variant-01.jpg', b), item('variant-02.jpg', b)]);
  await p.waitForSelector('.warning');
  await shot(
    'Another computer',
    'Spot the swap.',
    'The checker runs offline after extraction. Here the square file was copied twice under different names.',
    5,
    '#files',
  );
  await p.setInputFiles('#pick', [item('renamed.jpg', a), item('variant-02.jpg', b)]);
  await p.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Complete match'),
  );
  await shot(
    'Another computer',
    'Renamed? Still a match.',
    'Both original images are present. The checker shows where each one belongs.',
    4,
    '#files',
  );
  await p.goto(pathToFileURL('dist/PacketWeave.html').href);
  await p.waitForSelector('#status.good');
  await shot(
    'Try it yourself',
    'PacketWeave',
    'Try the swap test on our GitHub Pages site or open the downloaded app offline.',
    4,
    '#trySwap',
  );
  await screen.setContent(`<style>*{box-sizing:border-box}body{margin:0;background:#0d3935;color:white;font:30px/1.4 Arial}aside{position:absolute;inset:65px auto 70px 67px;width:495px;display:flex;flex-direction:column}b{display:flex;align-items:center;font-size:37px;letter-spacing:-1.8px;gap:12px}svg{width:52px}main{margin:auto 0}h1{font-size:71px;letter-spacing:-3px;line-height:1.03;margin:30px 0}small{color:#b8f896;font:bold 21px Arial;text-transform:uppercase;letter-spacing:3px}p{overflow-wrap:anywhere;color:#c6dad4;font-size:30px}img{position:absolute;top:55px;left:618px;width:1240px;border-radius:24px}footer{color:#a9cdc0;font-size:24px}#mark{position:absolute;border:5px solid #ec7642;border-radius:15px;box-shadow:0 0 0 4px #fff8}#bar{position:absolute;bottom:0;left:0;height:10px;background:#b8f896}</style>
 <aside><b><svg viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#beffb7"/><path d="M7 10h6c7 0 3 16 11 16h5M7 26h6c7 0 3-16 11-16h5M7 18h22" fill="none" stroke="#103f38" stroke-width="3"/></svg>PacketWeave</b><main><small></small><h1></h1><p></p></main><footer>Local processing &nbsp; / &nbsp; No account</footer></aside>
 <img><div id="mark"></div><div id="bar"></div>`);
  const fps = 10;
  const ff = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-vf',
      'fps=30,format=yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-crf',
      '18',
      '-preset',
      'veryfast',
      '-movflags',
      '+faststart',
      'dist/PacketWeave-Demo.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const done = once(ff, 'exit');
  let elapsed = 0;
  const frames = shots.reduce((sum, s) => sum + s.seconds * fps, 0);
  for (const [idx, shot] of shots.entries()) {
    await screen.evaluate(
      async (s) => {
        const q = (t) => document.querySelector(t);
        q('small').textContent = String(s.idx + 1).padStart(2, '0') + ' / ' + s.label;
        q('h1').textContent = s.title;
        q('p').textContent = s.note;
        q('img').src = 'data:image/png;base64,' + s.image;
        await q('img').decode();
        const b = s.box;
        Object.assign(q('#mark').style, {
          left: 618 + b.x - 6 + 'px',
          top: 55 + b.y - 6 + 'px',
          width: b.width + 12 + 'px',
          height: b.height + 12 + 'px',
        });
      },
      { ...shot, idx },
    );
    for (let i = 0; i < shot.seconds * fps; i++) {
      await screen.evaluate(
        ([step, fraction]) => {
          document.querySelector('#bar').style.width = 100 * fraction + '%';
          document.querySelector('#mark').style.opacity = Math.min(1, Math.max(0, (step - 2) / 5));
          document.querySelector('main').style.opacity = Math.min(1, (step + 2) / 5);
        },
        [i, ++elapsed / frames],
      );
      const frame = await screen.screenshot({ type: 'jpeg', quality: 91 });
      if (!ff.stdin.write(frame)) await once(ff.stdin, 'drain');
    }
  }
  ff.stdin.end();
  assert.equal((await done)[0], 0);
  console.log('Rendered', elapsed / fps, 'seconds.');
} finally {
  rmSync('dist/check-demo.html', { force: true });
  await browser.close();
}
