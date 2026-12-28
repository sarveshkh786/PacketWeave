import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
createServer(async (req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url;
  if (
    !/^\/(index\.html|style\.css|src\/(app|encode|solver|handoff|specimen|ruletext|archive)\.js)$/.test(
      path,
    )
  )
    return res.writeHead(404).end();
  const type = path.endsWith('.js')
    ? 'text/javascript'
    : path.endsWith('.css')
      ? 'text/css'
      : 'text/html';
  try {
    const bytes = await readFile('.' + path);
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(bytes);
  } catch {
    res.writeHead(500).end();
  }
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'));
