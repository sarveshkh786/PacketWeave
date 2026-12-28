import { createHash } from 'node:crypto';
import { readFileSync as read, mkdirSync, writeFileSync } from 'node:fs';
const file = (p) => read(p, 'utf8');
const modules = ['solver', 'encode', 'handoff', 'archive', 'specimen', 'ruletext', 'app'].map((name) => {
  const source = file('src/' + name + '.js');
  const names = [...source.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map((m) => m[1]);
  const body = source
    .replace(/import (\{[^}]*\}) from ['"]\.\/(\w+)\.js['"];/g, 'const $1=$2;')
    .replace(/^export /gm, '');
  return 'const ' + name + '=(()=>{\n' + body + '\nreturn {' + names.join(',') + '};})();';
});
const code = '"use strict";\n' + modules.join('\n');
const integrity = createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64');
const html = file('index.html')
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => '<style>' + file('style.css') + '</style>',
  )
  .replace('<script type="module" src="src/app.js"></script>', () => '<script>' + code + '</script>')
  .replace("script-src 'self'", "script-src 'sha256-" + integrity + "'");
if (!html.includes('<script>') || html.includes('src="src/app.js"') || html.includes('href="style.css"'))
  throw Error('Incomplete offline build');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/PacketWeave.html', html);
