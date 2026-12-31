// Local server. Rebuilds on every page load, so refresh to see changes.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { build } from './build.mjs';

const port = Number(process.env.PORT) || 8080;
createServer((req, res) => {
  if (req.url.split('?')[0] !== '/') { res.writeHead(404); return res.end(); }
  try { build(); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(readFileSync(new URL('../dist/index.html', import.meta.url))); }
  catch (e) { res.writeHead(500); res.end(String(e)); }
}).listen(port, () => {
  console.log(`On this computer: http://localhost:${port}/`);
  Object.values(networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal)
    .forEach(n => console.log(`On your phone, same Wi-Fi: http://${n.address}:${port}/`));
});
