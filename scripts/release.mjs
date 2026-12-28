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
const html = file('index.html')
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => '<style>' + file('style.css') + '</style>',
  )
  .replace(
    '<script type="module" src="src/app.js"></script>',
    () => '<script>"use strict";\n' + modules.join('\n') + '</script>',
  );
mkdirSync('dist', { recursive: true });
writeFileSync('dist/PacketWeave.html', html);
