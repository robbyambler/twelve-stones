// Plays a whole game with three phones plus one guest sharing the host's phone.
// PeerJS is replaced by tests/peer-shim.js, so this does NOT test real network connections.
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const file = p => new URL(p, import.meta.url);
const html = readFileSync(file('../dist/index.html')), shots = fileURLToPath(file('./screenshots/'));
mkdirSync(shots, { recursive: true });
const smart = s => s.replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”');
const answers = Object.fromEntries(readFileSync(file('../src/questions.txt'), 'utf8').split('\n')
  .map(l => l.trim().split('|')).filter(p => p.length === 6).map(p => [smart(p[0].trim()), smart(p[1].trim())]));
const server = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`, errors = [], wait = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const cx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
  // Stand in for PeerJS before the page loads (the real CDN file is pinned by its hash, so it can't be swapped by URL).
  await cx.addInitScript({ path: fileURLToPath(file('./peer-shim.js')) });
  await cx.route('**/peerjs@*/**', r => r.abort());
  const open = async u => { const p = await cx.newPage(); p.on('pageerror', e => errors.push(String(e))); await p.goto(u); return p; };
  const state = p => p.evaluate(() => V && { phase: V.phase, q: V.q && V.q.text, opts: V.q && V.q.opts, players: V.players.length, online: V.players.filter(x => x.on).length });
  const shot = async (p, n) => { await wait(1200); return p.screenshot({ path: shots + n + '.png' }); };

  const host = await open(url); await shot(host, 'home');
  await host.click('[data-a=to-new]'); await host.fill('#name', 'Host'); await host.click('form .btn');
  const code = await host.innerText('.room b');

  const lost = await open(url + '#QQQQ'); await lost.fill('#name', 'Lost'); await lost.click('form .btn');
  await lost.waitForSelector('.err'); await lost.close();

  const pages = [host];
  for (const n of ['Ana', 'Micah']) {
    const p = await open(url + '#' + code); await p.fill('#name', n); await p.click('form .btn'); await p.waitForSelector('.room'); pages.push(p);
  }
  // Someone who copies Ana's player id, without her secret key, must not take her seat.
  const anaId = await host.evaluate(() => V.players.find(p => p.name === 'Ana').id);
  const fake = await cx.newPage();
  await fake.addInitScript(id => sessionStorage.setItem('twelve-me', JSON.stringify(id)), anaId);
  await fake.goto(url + '#' + code); await fake.fill('#name', 'Ana'); await fake.click('form .btn'); await wait(1500);
  assert.equal(await fake.evaluate(() => !!V), false, 'An impostor joined with a copied player id');
  await fake.close();
  assert(await pages[1].evaluate(() => V.players.find(p => p.name === 'Ana').on), 'Ana lost her seat to an impostor');

  await host.click('[data-a=guest]'); await host.fill('#g', '<b>Guest'); await host.click('dialog .btn');
  await host.waitForFunction(() => V.players.length === 4); await shot(host, 'lobby');
  await host.click('[data-a=start]');

  const click = async (p, sel) => { const el = await p.$(sel); if (!el) return false; await el.click({ force: true, timeout: 1500 }).catch(() => {}); return true; };
  let turns = 0, reloads = 0, s; const until = Date.now() + 240000, seen = new Set();
  while ((s = await state(host)).phase !== 'over') {
    assert(Date.now() < until, 'Game did not finish in time. Stuck in phase: ' + s.phase);
    for (const p of pages) {
      if (['roll', 'move', 'pick', 'question', 'reveal'].includes(s.phase) && !seen.has(s.phase)) { seen.add(s.phase); await wait(900); await shot(p, s.phase); }
      if (s.phase === 'roll' && await click(p, '[data-a=roll]')) { turns++; break; }
      if (s.phase === 'move' && await click(p, '.way[data-a=move]')) break;
      if (['pick', 'final'].includes(s.phase) && await click(p, `[data-a=cat][data-v="${Math.floor(Math.random() * 6)}"]`)) break;
      if (s.phase === 'reveal' && await click(p, '[data-a=next]')) break;
      if (s.phase === 'question') {
        assert(answers[s.q], 'Unknown question: ' + s.q);
        const right = s.opts.indexOf(answers[s.q]), i = Math.random() < .8 ? right : (right + 1) % 4;
        await click(p, `.o[data-v="${i}"]:not([disabled])`);
      }
    }
    if (turns === 6 && reloads === 0) { reloads++; await pages[1].reload(); await pages[1].waitForSelector('.board'); }
    if (turns === 10 && reloads === 1) { reloads++; await host.reload(); await host.waitForSelector('.board'); await host.waitForFunction(() => V.players.every(p => p.on), null, { timeout: 40000 }); }
    await wait(100);
  }
  assert.equal(s.players, 4, 'Reloading must not add or lose players');
  assert.equal(reloads, 2, 'Both reload checks must run');
  await pages[1].waitForFunction(() => V.phase === 'over'); await shot(host, 'over');
  await host.click('[data-a=again]'); await pages[1].waitForFunction(() => V.phase === 'lobby');
  await host.setViewportSize({ width: 320, height: 568 });
  assert(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page scrolls sideways at 320px');
  assert.deepEqual(errors, []);
  console.log(`Full game OK: ${turns} rolls, player and host reloads recovered.`);
} finally { await browser.close(); server.close(); }
