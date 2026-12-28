import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const p = await b.newPage({ bypassCSP: true });
  await p.goto(pathToFileURL('dist/PacketWeave.html').href);
  await p.waitForSelector('#status.good');
  await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  for (let step of ['prepare', 'verify', 'swap', 'form', 'paste']) {
    if (step === 'form' || step === 'paste') {
      await p.click('[data-page=prepare]');
      await p.click(step === 'paste' ? '#paste' : '#add');
    } else await p.click('[data-page=' + step + ']');
    if (step === 'swap') await p.waitForSelector('#repair');
    const result = await p.evaluate(async () => {
      let result = await window.axe.run(document, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag21a'],
      });
      return result.violations.map((v) => [
        v.id,
        v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
      ]);
    });
    if (result.length) throw Error(step + JSON.stringify(result));
    console.log('No automated WCAG A/AA violations reported on', step);
    if (step === 'form' || step === 'paste') await p.click('#close');
  }
} finally {
  await b.close();
}
