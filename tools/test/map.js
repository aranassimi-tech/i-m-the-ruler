// Map check at 390x800. Run: NODE_PATH=$(npm root -g) node tools/test/map.js [folder for pictures]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), out = process.argv[2], PORT = 8771;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const b = await chromium.launch(), errs = []; let bad = 0;
  const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad++; };
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3 });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://localhost:${PORT}/tools/test/map.html`);
  const shot = async n => { if (out) await p.screenshot({ path: path.join(out, n + '.png') }); };
  // Tap areas, on the full map
  const box = await p.evaluate(() => { const b = {}; for (let y = 0; y < 632; y += 2) for (let x = 0; x < 390; x += 2) { const i = R.map.hit(x, y); if (i) { const q = b[i] = b[i] || [x, y, x, y, 0]; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x + 2); q[3] = Math.max(q[3], y + 2); q[4]++; } } return b; });
  ok(Object.keys(box).length === 6, 'all six areas can be tapped');
  const c = box['stockholm-city']; ok(c[2] - c[0] >= 48 && c[3] - c[1] >= 48, `City tap area ${c[2] - c[0]}x${c[3] - c[1]} px`);
  ok(await p.evaluate(() => R.map.hit(3, 625)) === null, 'a tap outside gives null');
  const sp = await p.evaluate(() => R.map.spots()); ok(Object.values(sp).every(n => n >= 21), 'room for 21 houses everywhere: ' + Object.values(sp).join(' '));
  await shot('1-idle');
  for (const id of ['vastmanland', 'stockholm-county', 'stockholm-city']) {
    await p.evaluate(id => { T.sheet(true); R.map.select(id); T.step(1500); }, id); await shot('2-select-' + id);
  }
  await p.evaluate(() => { R.map.select('stockholm-county'); R.map.showPreview(R.preview(T.S, 'stockholm-county', 'services', 'generous')); T.step(1500); }); await shot('3-preview-up');
  await p.evaluate(() => { R.map.select('sodermanland'); R.map.showPreview(R.preview(T.S, 'sodermanland', 'tax', 'low')); T.step(1500); }); await shot('3-preview-down');
  await p.evaluate(() => { R.map.select('orebro'); R.map.showPreview(R.preview(T.S, 'orebro', 'tax', 'high')); T.step(1500); }); await shot('3-preview-shrink');
  // Cranes, landmarks, growth and trees
  await p.evaluate(() => { const S = T.S; S.coins = 999; R.map.select(null); T.sheet(false);
    R.pull(S, 'vastmanland', 'project', 'small'); R.pull(S, 'uppsala', 'project', 'big'); R.pull(S, 'uppsala', 'services', 'generous'); R.pull(S, 'orebro', 'tax', 'high'); R.pull(S, 'orebro', 'services', 'lean');
    S.coins = 999; for (let i = 0; i < 12; i++) { R.tick(S); T.step(300); }
    S.coins = 999; R.pull(S, 'sodermanland', 'project', 'big'); R.pull(S, 'stockholm-city', 'project', 'big'); T.step(1500); }); await shot('4-cranes');
  await p.evaluate(() => { const S = T.S; for (let i = 0; i < 20; i++) { S.coins = 999; R.tick(S); T.step(100); } T.step(2500); }); await shot('5-landmarks');
  // The merge, as the game calls it: the rules first, then the show
  const m = await p.evaluate(() => { const S = T.S; S.year = 1967; S.month = 12; const ev = R.tick(S).find(e => e.type === 'change'); T.done = 0; if (ev) R.map.merge(ev.change, () => T.done++); T.step(900); return !!ev; });
  ok(m, 'January 1968 gives a change event'); await shot('6-merge-glow');
  await p.evaluate(() => T.step(780)); await shot('6-merge-midway');
  const early = await p.evaluate(() => T.done); await p.evaluate(() => T.step(900));
  ok(early === 0 && await p.evaluate(() => T.done) === 1, 'done() is called once, after the animation'); await shot('6-merge-end');
  await p.evaluate(() => T.step(2500)); await shot('7-after');
  const g = await p.evaluate(c => R.map.hit((c[0] + c[2]) / 2, (c[1] + c[3]) / 2), c); ok(g === 'stockholm-county', 'the old City now answers as the County');
  // New game brings the City back; growth never moves a border
  ok(await p.evaluate(c => { T.S = R.newGame('sweden', 'folkhemmet'); T.step(1500); return R.map.hit((c[0] + c[2]) / 2, (c[1] + c[3]) / 2); }, c) === 'stockholm-city', 'a new game brings the City back');
  // Speed, with the processor slowed 6 times
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const ms = await p.evaluate(() => { const run = n => { const a = performance.now(); for (let i = 0; i < n; i++) R.map.draw(T.S, 16); cv.getImageData(0, 0, 1, 1); return +((performance.now() - a) / n).toFixed(2); }; const cv = document.querySelector('canvas').getContext('2d');
    const idle = run(60); R.map.select('uppsala'); R.map.showPreview(R.preview(T.S, 'uppsala', 'tax', 'low')); R.map.draw(T.S, 16); return { idle, preview: run(60) }; });
  const b0 = await p.evaluate(() => { const a = performance.now(); R.map.init(document.querySelector('#map')); R.map.draw(T.S, 16); return Math.round(performance.now() - a); });
  console.log(`frame at 6x slowdown: idle ${ms.idle} ms, preview ${ms.preview} ms; building the land once ${b0} ms`);
  ok(ms.preview < 16, 'a preview frame fits in 16 ms');
  for (const [w, h, d] of [[360, 640, 3], [375, 667, 2], [430, 932, 3]]) { const q = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); await q.goto(`http://localhost:${PORT}/tools/test/map.html`); if (out) await q.screenshot({ path: path.join(out, `8-${w}x${h}.png`) }); await q.close(); }
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.close(); console.log(bad ? 'FAILED' : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
