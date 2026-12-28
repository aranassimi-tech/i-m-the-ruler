// Map check. Run: NODE_PATH=$(npm root -g) node tools/test/map.js [folder for pictures]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), out = process.argv[2], PORT = 8771;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(fs.readFileSync(f)); });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad++; };
const SMALL = ['oland', 'gotland', 'narke', 'dalsland', 'blekinge', 'gastrikland', 'medelpad'];

async function phone(b, w, h) {
  console.log(`-- ${w}x${h}`);
  const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), p = await cx.newPage(), errs = [], top = 92;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://localhost:${PORT}/tools/test/map.html`);
  const shot = async n => { if (out) await p.screenshot({ path: path.join(out, `${w}-${n}.png`) }); }, probe = () => p.evaluate(() => R.map.probe());
  const mapH = h - 168, ids = await p.evaluate(() => T.S.areas.map(a => a.id));
  let q = await probe(); const u = q.areas.uppland;
  ok(u.x > 0 && u.x < w && u.y > 0 && u.y < mapH, 'starts with Uppland in view'); await shot('1-start');
  ok(ids.length === 25 && ids.every(i => q.areas[i] && q.areas[i].slots >= (q.areas[i].few ? 11 : 21)), `25 landskap, all with room for their houses (one per 20 in ${ids.filter(i => q.areas[i].few).length}; small houses in ${ids.filter(i => q.areas[i].small).join(' ')})`);

  // Every landskap can be reached and tapped; the smallest tap box that gives the right answer all over
  const taps = await p.evaluate(ids => ids.map(id => { R.map.scrollTo(id, true); T.step(400); const a = R.map.probe().areas[id]; let inBox = 0, mine = 0, n = 0, all = 0;
    for (let y = -22; y <= 22; y += 2) for (let x = -22; x <= 22; x += 2) { n++; const g = R.map.hit(a.x + x, a.y + y); if (g === id || R.map.probe().areas[g]?.n < 2300) inBox++; if (g === id) mine++; }
    for (let y = 0; y < innerHeight - 168; y += 4) for (let x = 0; x < innerWidth; x += 4) if (R.map.hit(x, y) === id) all++;
    return { id, share: inBox / n, mine: mine / n, area: all * 16 }; }), ids);
  const small = taps.filter(t => SMALL.includes(t.id)), poor = small.filter(t => t.share < 1);
  ok(!poor.length, 'the seven small ones answer over a 44x44 box, shared only with another small one (least own share ' + small.reduce((a, t) => a.mine < t.mine ? a : t).id + ' ' + Math.round(Math.min(...small.map(t => t.mine)) * 100) + '%)' + poor.map(t => ` ${t.id} ${Math.round(t.share * 100)}%`).join());
  ok(taps.every(t => t.area >= 44 * 44), `least tap area ${Math.min(...taps.map(t => t.area))} px2 (${taps.slice().sort((a, c) => a.area - c.area)[0].id})`);

  // Resting anywhere on the way down, a landskap that is well in view has its land and name on the screen
  const cutOff = await p.evaluate(() => { const bad = {}, el = document.querySelector('#map'), H = innerHeight - 168; R.map.scrollTo('lappland', true); T.step(300);
    for (let i = 0; i < 70; i++) { el.dispatchEvent(new WheelEvent('wheel', { deltaY: i ? 20 : -2000, cancelable: true })); T.step(900); const q = R.map.probe();
      for (const [id, a] of Object.entries(q.areas)) if (a.box[1] > H * 0.12 && a.box[3] < H * 0.88 && a.label[1] > H * 0.12 && a.label[1] < H * 0.88) { const n = q.names[id], out = Math.max(-a.box[0], a.box[2] - innerWidth, 0); if (out > 8 || !n || n.box[0] < 0 || n.box[0] + n.box[2] > innerWidth) bad[id] = [Math.round(out), n ? n.box.map(Math.round).join() : 'no name', Math.round(q.cam.y)]; } }
    return bad; });
  ok(!Object.keys(cutOff).length, 'no name is cut off sideways, and no landskap by more than 8 px ' + JSON.stringify(cutOff));
  const sea = await p.evaluate(() => { R.map.scrollTo('blekinge', true); T.step(500); const q = R.map.probe(), a = q.areas.blekinge, b = q.names.blekinge.box; return [R.map.hit(a.x, a.y), R.map.hit(b[0] + b[2] / 2, b[1] + 6)]; });
  ok(sea.every(v => v === 'blekinge'), 'Blekinge answers on its land and on its name: ' + sea);

  // The thumb: real touch events through the browser
  await p.evaluate(() => { R.map.scrollTo('uppland', true); T.clicks = []; document.querySelector('#map').addEventListener('click', e => T.clicks.push(R.map.hit(e.clientX, e.clientY - 92))); T.live(true); });
  await p.waitForTimeout(300);
  const c = await cx.newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x, y0, y1, n = 8) => { await touch('touchStart', x, y0); for (let i = 1; i <= n; i++) { await touch('touchMove', x, y0 + (y1 - y0) * i / n); await p.waitForTimeout(12); } await touch('touchEnd'); };
  const y0 = (await probe()).cam.y; await swipe(w / 2, 250, 420); const y1 = (await probe()).cam.y; await p.waitForTimeout(500); const y2 = (await probe()).cam.y;
  ok(y1 < y0 - 20, `a swipe scrolls north (${Math.round(y0 - y1)} map px)`); ok(y2 < y1 - 5, `and glides on after the finger lifts (${Math.round(y1 - y2)} more)`);
  await p.waitForTimeout(2500); ok(!(await probe()).moving, 'the glide ends');
  ok((await p.evaluate(() => T.clicks.length)) === 0, 'a swipe is never a tap');
  const v = (await probe()).areas, hitId = ids.find(i => v[i].x > 40 && v[i].x < w - 40 && v[i].y > 60 && v[i].y < mapH - 60);
  await p.touchscreen.tap(v[hitId].x, v[hitId].y + top); await p.waitForTimeout(100); const cl = await p.evaluate(() => T.clicks); ok(cl.length === 1 && cl[0] === hitId, `a tap is one tap (${cl} for ${hitId})`);
  for (let i = 0; i < 9; i++) await swipe(w / 2, 200, h - 120, 5); await p.waitForTimeout(1500); await shot('2-north'); const n1 = (await probe()).cam.y;
  for (let i = 0; i < 14; i++) await swipe(w / 2, h - 120, 200, 5); await p.waitForTimeout(1500); await shot('2-south'); const n2 = (await probe()).cam.y;
  ok(n1 < 330 && n2 > 640, `scrolls from end to end and stops there (${Math.round(n1)} to ${Math.round(n2)})`);
  await p.evaluate(() => T.live(false));

  // A card opens: the landskap in view, every neighbour has its name or an edge arrow, nothing overlaps; then the map goes back
  const cards = await p.evaluate(ids => ids.map(id => { R.map.scrollTo(id, true); T.step(400); const was = R.map.probe().cam.y; T.sheet(true); R.map.select(id); R.map.showPreview(R.preview(T.S, id, 'services', 'generous')); T.step(2500);
    const q = R.map.probe(), nb = R.neighbours(T.S, id), H = innerHeight - 492, N = q.names, bad = [id, ...nb].filter(i => { const n = N[i]; return !n || n.box[0] < 0 || n.box[1] < 0 || n.box[0] + n.box[2] > innerWidth || n.box[1] + n.box[3] > H; });
    const l = Object.entries(N), hit = []; l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, r]) => { p = N[a].box; const o = r.box; if (p[0] < o[0] + o[2] - 1 && p[0] + p[2] - 1 > o[0] && p[1] < o[1] + o[3] - 1 && p[1] + p[3] - 1 > o[1]) hit.push(a + '/' + b); }));
    const edge = nb.filter(i => N[i] && N[i].edge), s = q.cam.s; R.map.select(null); T.sheet(false); T.step(2500); return { id, bad, hit, edge, s, back: Math.abs(R.map.probe().cam.y - was) }; }), ids);
  const lost = cards.filter(x => x.bad.length), cross = cards.filter(x => x.hit.length);
  ok(!lost.length, 'with a card open every neighbour shows its name and arrow ' + lost.map(x => x.id + ' misses ' + x.bad).join('; ')); ok(!cross.length, 'no name covers another ' + cross.map(x => x.hit).join('; '));
  ok(cards.every(x => x.back < 2), 'closing the card goes back to the same place'); console.log('      at the edge: ' + cards.filter(x => x.edge.length).map(x => x.id + ' > ' + x.edge).join('; ')); console.log('      zoom: ' + cards.map(x => x.id + ' ' + x.s).join(', '));
  // Moods and wishes
  const clash = `(() => { const q = R.map.probe(), H = document.querySelector('#map').clientHeight, l = [...Object.entries(q.names).map(([k, v]) => ['name ' + k, v.box]), ...Object.entries(q.wishes).map(([k, v]) => ['wish ' + k, v.box])], out = [];
    l.forEach(([a, p], i) => { if (p[0] < -1 || p[1] < -1 || p[0] + p[2] > innerWidth + 1 || p[1] + p[3] > H + 1) out.push(a + ' off'); l.slice(i + 1).forEach(([b, o]) => { if (p[0] < o[0] + o[2] - 1 && p[0] + p[2] - 1 > o[0] && p[1] < o[1] + o[3] - 1 && p[1] + p[3] - 1 > o[1]) out.push(a + ' / ' + b); }); }); return out; })()`;
  const W3 = [['project', 'small'], ['services', 'generous'], ['tax', 'normal'], ['project', 'big'], ['tax', 'low'], ['services', 'normal']];
  const ask = (ids, at) => p.evaluate(([ids, at, W3]) => { T.S.asks = ids.map((area, i) => ({ area, lever: W3[i % 6][0], choice: W3[i % 6][1], left: [12, 7, 2][i % 3] })); if (at) R.map.scrollTo(at, true); T.step(1500); return R.map.probe().wishes; }, [ids, at, W3]);
  await p.evaluate(() => { R.map.select(null); T.sheet(false); T.S.areas.forEach((a, i) => { a.face = ['calm', 'happy', 'grumpy', 'sulk', 'calm'][i % 5]; a.mood = { calm: 50, happy: 75, grumpy: 27, sulk: 10 }[a.face]; }); });
  const crowd = [], trios = [['dalsland', 'bohuslan', 'narke'], ['oland', 'blekinge', 'gotland'], ['gastrikland', 'medelpad', 'uppland'], ['narke', 'vastmanland', 'sodermanland'], ['dalsland', 'bohuslan', 'halland'], ['lappland', 'norrbotten', 'vasterbotten']];
  for (const t of trios) { const w = await ask(t, t[0]), c = await p.evaluate(clash); if (c.length || Object.keys(w).length !== 3) crowd.push(t + ': ' + Object.keys(w).length + ' shown ' + c); if (t === trios[0] || t === trios[1]) await shot('6-wishes-' + t[0]); }
  for (let i = 0; i < 25; i++) { await ask([ids[i], ids[(i * 7 + 3) % 25], ids[(i * 11 + 9) % 25]], ids[(i * 3) % 25]); const c = await p.evaluate(clash), k = Object.keys((await probe()).wishes).length; if (c.length || k !== new Set([i, (i * 7 + 3) % 25, (i * 11 + 9) % 25]).size) crowd.push(ids[i] + ' ' + k + ' shown: ' + c); }
  ok(!crowd.length, '3 wishes at once never cover a name, a face or each other (31 cases, every face on the map) ' + crowd.join('; '));
  const e = await ask(['lappland', 'skane', 'gotland'], 'narke'), far = Object.entries(e).filter(([, b]) => b.edge); await shot('6-wishes-edge');
  ok(e.lappland.edge === 'top' && (w < 390 || far.length >= 1) && far.every(([, b]) => b.box[2] === 44 && b.box[3] === 44), 'off the screen they wait at the edge: ' + far.map(([k, b]) => k + ' ' + b.edge).join(', '));
  const go = await p.evaluate(() => { const b = R.map.probe().wishes.lappland.box, x = b[0] + 22, y = b[1] + 22, id = R.map.hitEdge(x, y), corner = R.map.hitEdge(b[0] + 1, b[1] + 1); R.map.scrollTo(id); T.step(2500); const n = R.map.probe().wishes.lappland; return { id, corner, edge: n.edge, open: R.map.hit(n.box[0] + 3, n.box[1] + 3), none: R.map.hitEdge(n.box[0] + 22, n.box[1] + 22) }; });
  ok(go.id === 'lappland' && go.corner === 'lappland' && !go.edge && go.open === 'lappland' && go.none === null, 'a tap on it scrolls there, and there a tap on the bubble means its landskap');
  const pop = await p.evaluate(() => { T.S.asks = []; T.step(200); T.S.asks = [{ area: 'lappland', lever: 'tax', choice: 'low', left: 12 }]; T.step(100); const a = R.map.probe().wishes.lappland.age; T.step(600); const b = R.map.probe().wishes.lappland.age; T.S.asks[0].left = 11; T.step(50); const c = R.map.probe().wishes.lappland.age; T.S.asks = []; T.step(50); return [a, b, c, Object.keys(R.map.probe().wishes).length]; });
  ok(pop[0] < 320 && pop[1] >= 320 && pop[2] >= 320 && pop[3] === 0, 'a new one pops once, and goes when it is answered');
  await ask(['narke', 'dalsland', 'ostergotland']); await p.evaluate(() => { T.sheet(true); R.map.select('narke'); T.step(2500); }); const cc = await p.evaluate(clash); ok(!cc.length, 'and with a card open ' + cc); await shot('6-wishes-card');
  await p.evaluate(() => { R.map.showPreview(R.preview(T.S, 'narke', 'services', 'generous')); T.step(500); }); const cp = await p.evaluate(clash); ok(!cp.length, 'and while previewing ' + cp); await shot('6-wishes-preview');
  if (w === 390) { await p.evaluate(() => { R.map.select(null); T.sheet(false); R.map.scrollTo('narke', true); T.step(1500); document.querySelector('canvas').style.filter = 'grayscale(1)'; }); await shot('6-moods-grey'); await p.evaluate(() => { document.querySelector('canvas').style.filter = ''; }); }
  await p.evaluate(() => { R.map.select(null); T.sheet(false); T.S.asks = []; T.S.areas.forEach(a => { a.face = 'calm'; a.mood = 55; }); T.step(1500); });
  const pre = async (id, lever, choice, n) => { await p.evaluate(([id, l, c]) => { T.sheet(true); R.map.select(id); R.map.showPreview(R.preview(T.S, id, l, c)); T.step(2500); }, [id, lever, choice]); await shot(n); };
  await pre('narke', 'services', 'generous', '3-preview-narke'); await pre('gotland', 'services', 'generous', '3-preview-gotland'); await pre('dalarna', 'tax', 'high', '3-preview-dalarna'); await pre('oland', 'tax', 'low', '3-preview-oland'); await pre('smaland', 'tax', 'low', '3-preview-smaland'); await pre('lappland', 'tax', 'high', '3-preview-lappland');
  if (w === 390) {
    await p.evaluate(() => { const S = T.S; R.map.select(null); T.sheet(false); S.areas.forEach((a, i) => { a.size = [70, 100, 140, 205][i % 4]; a.projects = i % 3 ? [{ kind: i % 2 ? 'big' : 'small', left: i % 3 - 1, life: 60 }] : [{ kind: 'big', left: 0, life: 60 }, { kind: 'small', left: 3, life: 60 }]; }); R.map.scrollTo('narke', true); T.step(9000); }); await shot('4-busy-middle');
    await p.evaluate(() => { R.map.scrollTo('skane', true); T.step(500); }); await shot('4-busy-south');
    await c.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const m = await p.evaluate(() => { let read = true; const g = document.querySelector('canvas').getContext('2d'), run = (n, f) => { const l = []; for (let i = 0; i < n; i++) { const a = performance.now(); f(i); R.map.draw(T.S, 16); if (read) g.getImageData(0, 0, 1, 1); l.push(performance.now() - a); } l.sort((a, b) => a - b); return [l[n >> 1], l[n * 0.95 | 0], l[n - 1]].map(v => +v.toFixed(1)); };
      const el = document.querySelector('#map'), t0 = performance.now(); R.map.init(el); R.map.draw(T.S, 16); const first = Math.round(performance.now() - t0); for (let i = 0; i < 40; i++) R.map.draw(T.S, 1);
      const idle = run(60, () => {}), scroll = run(120, () => el.dispatchEvent(new WheelEvent('wheel', { deltaY: -12, cancelable: true }))); read = false; const js = run(120, () => el.dispatchEvent(new WheelEvent('wheel', { deltaY: 12, cancelable: true }))); read = true; R.map.select('jamtland'); R.map.showPreview(R.preview(T.S, 'jamtland', 'tax', 'low')); const preview = run(90, () => {}); return { first, idle, scroll, js, preview }; });
    console.log(`      at 6x slowdown, ms (middle, 95%, worst): first picture ${m.first}; still ${m.idle}; scrolling ${m.scroll}, of which our script ${m.js}; preview ${m.preview}`);
    ok(m.js[1] < 16, '95% of scrolling frames: our script fits in 16 ms (this machine has no graphics chip to draw with)');
  }
  if (w === 390) {
    // Shields: empty and stamped now; a checked record turns the drawing on without new code
    const st = await p.evaluate(() => {
      document.body.innerHTML = '<div id="s" style="padding:14px;height:800px;overflow:hidden;background:#d8c9a4;font-size:0"></div>'; const s = document.querySelector('#s'), put = (c, m = 5) => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); k.style.cssText = c.style.cssText + ';margin:' + m + 'px'; s.append(k); };
      const E = R.packs.sweden.eras.folkhemmet, A = id => E.areas.find(a => a.id === id), out = E.areas.map(a => R.emblem.state(a.id));
      put(R.emblem.draw('skane', 200, 236)); put(R.emblem.draw('skane', 64, 76));
      const fake = (id, more) => { A(id).emblem = { fact: 'test-' + id, ...more }; R.facts.push({ id: 'test-' + id, sources: [1, 2], checked: { by: 'test', on: 'test' } }); };
      fake('norrbotten', { none: true }); put(R.emblem.draw('norrbotten', 64, 76)); R.emblem.art.test = g => { g.fillStyle = '#3f7396'; g.fillRect(0, 0, 64, 76); g.fillStyle = '#e3b341'; g.fillRect(28, 0, 8, 76); };
      fake('narke', { art: 'test' }); const on = R.emblem.state('narke'); fake('uppland', { art: 'test', since: '1960' }); R.game = { S: { year: 1959, month: 12 } }; const before = R.emblem.state('uppland'); R.game.S.year = 1960; const after = R.emblem.state('uppland');
      for (const a of E.areas) put(R.map.silhouette(a.id, 62, 84), 4); return { out, on, before, after, none: R.emblem.state('norrbotten') }; });
    ok(st.out.every(v => v === 'open') && st.none === 'empty' && st.on === 'art' && st.before === 'empty' && st.after === 'art', 'shields: all stamped while open; none, art and since work by data alone'); await shot('5-shields-silhouettes');
  }
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await cx.close();
}
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const b = await chromium.launch();
  await phone(b, 390, 800); await phone(b, 360, 640);
  await b.close(); srv.close(); console.log(bad ? `FAILED (${bad})` : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
