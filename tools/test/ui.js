// The screen, played with a thumb at 390x800. Run: NODE_PATH=$(npm root -g) node tools/test/ui.js [folder for pictures] [part]
// All parts run at once, each in its own process on its own free port. One part: node tools/test/ui.js "" preview
// Months are jumped with window.__ruler. Emblem content here is made up and lives only in this file.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '../../game'), SHOTS = process.argv[2], PART = process.argv[3], PARTS = ['layout', 'thumb', 'close', 'close2', 'preview', 'preview2', 'levers', 'event', 'shield', 'reign', 'money', 'bank', 'save', 'faces', 'pops', 'folk', 'gov', 'law', 'small'];
if (!PART) {
  const t = Date.now(); let bad = 0, n = 0, left = PARTS.length;
  for (const p of PARTS) {
    const c = spawn(process.execPath, [__filename, SHOTS || '', p], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
    c.stdout.on('data', d => { out += d; });
    c.on('close', code => { n += (out.match(/^ok   /gm) || []).length; if (code) bad++; console.log(`== ${p}\n${out.trim()}`); if (!--left) { console.log(`${n} checks ok, ${Math.round((Date.now() - t) / 1000)} s`); console.log(bad ? `${bad} parts failed` : 'all passed'); process.exit(bad ? 1 : 0); } });
  }
  return;
}
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
let fails = 0, n = 0, PORT = 0;
const ok = (c, name, extra = '') => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); return c; };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; let f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => srv.listen(0, r)); PORT = srv.address().port;
  const br = await chromium.launch(), errs = [];
  const cx = await br.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await cx.newPage();
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.stack || String(e)));
  const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const S = f => pg.evaluate(f), wait = ms => pg.waitForTimeout(ms);
  // A new page and a new reign: the leaving page must not save itself again
  // A reign begins with a government; most checks want one that holds, so the best of all is formed in the page
  const form = () => S(() => { const R = __ruler.R, G = __ruler.S, P = R.parties.ids(G); if (G.gov.length || G.over) return; let best = null; for (let m = 1; m < 1 << P.length; m++) { const s = P.filter((_, i) => m >> i & 1); if (R.gov.why(G, s)) continue; const t = R.gov.worth(G, s).trust; if (!best || t > best[0]) best = [t, s]; } R.gov.form(G, best[1]); R.house.refresh(G); R.house.close(); }).then(() => wait(280));
  const fresh = async raw => { await pg.evaluate(() => { if (window.__ruler) { __ruler.R.save.write = () => false; localStorage.clear(); } }); await pg.goto(`http://localhost:${PORT}/`); await pg.waitForFunction(() => window.__ruler); await wait(150); if (!raw) await form(); };
  // Where a thumb can hit each area right now (page pixels), found by asking the map itself.
  const spots = () => S(() => {
    const m = document.querySelector('#map').getBoundingClientRect(), o = {}; o.none = [];
    for (let y = Math.ceil(m.top) + 2; y < m.bottom - 2; y += 3) for (let x = 2; x < innerWidth - 2; x += 3) {
      if (!document.elementFromPoint(x, y)?.closest('#map')) continue;
      const id = __ruler.hit(x, y); if (!id) { o.none.push([x, y]); continue; }
      (o[id] = o[id] || []).push([x, y]);
    }
    const out = { none: o.none.find(([x, y]) => [-9, 9].every(d => !__ruler.hit(x + d, y) && !__ruler.hit(x, y + d))) };
    for (const id in o) if (id !== 'none') {
      const P = o[id], cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
      const at = P.reduce((b, p) => Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(b[0] - cx, b[1] - cy) ? p : b), X = P.map(p => p[0]), Y = P.map(p => p[1]);
      out[id] = { at, w: Math.max(...X) - Math.min(...X) + 3, h: Math.max(...Y) - Math.min(...Y) + 3, px: P.length * 9 };
    }
    return out;
  });
  const show = async id => { await pg.evaluate(id => __ruler.R.map.scrollTo(id, true), id); await wait(60); };
  // Brings a landskap into view when it isn't, then taps the middle of where it can be hit.
  const still = () => pg.waitForFunction(() => !__ruler.R.map.probe().moving, null, { timeout: 4000 }).catch(() => {});
  const tapArea = async id => { await still(); let p = await spots(); if (!p[id] || p[id].px < 300) { await show(id); p = await spots(); } if (!p[id]) return ok(false, 'cannot find ' + id); await pg.touchscreen.tap(...p[id].at); await wait(420); };
  // The card opens on its people; the levers are one tap away
  const lev = async () => { if (await S(() => !!__ruler.R.sheet.area() && document.querySelector('#sheet').dataset.side === 'men')) { await pg.evaluate(() => document.querySelector('.flip').click()); await wait(260); } };
  const tap = async sel => { if (/\.(step|project)\b/.test(sel)) await lev(); else if (/data-l=/.test(sel)) await lev(); const b = await pg.locator(sel).boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(60); };
  const cdp = await cx.newCDPSession(pg);
  const swipe = async sel => { if (/\.step/.test(sel)) await lev(); const b = await pg.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, T = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
    await T('touchStart', 0); for (let d = 10; d <= 120; d += 10) { await T('touchMove', d); await wait(12); } await T('touchEnd'); await wait(350); };
  const sheet = () => S(() => __ruler.R.sheet.area()), clock = () => S(() => ({ speed: __ruler.R.clock.speed, run: __ruler.R.clock.running() }));
  const jump = k => pg.evaluate(k => __ruler.jump(k), k), rich = c => pg.evaluate(c => { __ruler.S.coins = c; __ruler.R.sheet.refresh(__ruler.S); }, c);
  // Every visible button: big enough, inside the screen, on top, and not over another one.
  const layout = () => S(() => {
    const bad = [], vis = [...document.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden' && !b.closest('[inert]'));
    const top = document.querySelector('.veil:last-child'), list = top ? vis.filter(b => top.contains(b)) : vis, r = list.map(b => b.getBoundingClientRect()), name = b => b.getAttribute('aria-label') || b.textContent;
    list.forEach((b, i) => {
      const q = r[i]; if (q.width < (b.id === 'ver' || b.className === 'x' || b.className === 'face' ? 48 : 56) || q.height < 48 - 0.01) bad.push(name(b) + ' is ' + q.width + 'x' + q.height);
      if (q.left < 0 || q.right > innerWidth || q.top < 0 || q.bottom > innerHeight) bad.push(name(b) + ' is off screen');
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if ((!hit || hit.closest('button') !== b) && getComputedStyle(b).pointerEvents !== 'none') bad.push(name(b) + ' is covered');
      r.forEach((p, j) => { if (j > i && q.left < p.right - 0.5 && p.left < q.right - 0.5 && q.top < p.bottom - 0.5 && p.top < q.bottom - 0.5) bad.push(name(b) + ' overlaps ' + name(list[j])); });
      if (!name(b)) bad.push('a button without a name');
    });
    if (document.documentElement.scrollWidth > innerWidth || document.querySelector('#app').scrollWidth > innerWidth) bad.push('scrolls sideways');
    for (const e of document.querySelectorAll('#hud *, #sheet .band h1, #sheet .nums *, #sheet .pop em, #folk .prow em, .way b, .how h2, #sheet .sum span')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('cut off: ' + e.textContent);
    return bad;
  });


  const finger = async (x, y, dy, steps = 8) => { const T = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + d }] });
    await T('touchStart', 0); for (let i = 1; i <= steps; i++) { await T('touchMove', dy * i / steps); await wait(12); } await wait(90); await T('touchEnd'); await wait(60); };
  const probe = () => S(() => __ruler.R.map.probe());
  // Fake proof for one landskap, in the page only. The game's code is not touched.
  const fakeEmblem = (id, more) => pg.evaluate(([id, more]) => {
    const R = __ruler.R, a = R.eraOf(__ruler.S).areas.find(x => x.id === id), fact = 'emblem-' + id, old = R.fact(fact);
    const rec = { id: fact, date: '1950', text: null, kind: 'emblem', writer: 'test A', sources: [{ title: 'Test source 1', url: 'https://example.org/1', quote: 'test', primary: true }, { title: 'Test source 2', url: 'https://example.org/2', quote: 'test' }], checked: { by: 'test B', on: '2026-12-28' } };
    if (old) Object.assign(old, rec); else R.facts.push(rec);
    a.emblem = { blazon: 'Test blazon, not a real one', since: '1940', colours: ['blue', 'gold'], art: 'test', fact, ...more };
    R.emblem.art.test = (g, w, h) => { g.fillStyle = '#3f7396'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3b341'; g.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.4); };
  }, [id, more || {}]);
  // What the shield on the card really shows, read from its pixels: 'test' (the made-up art), 'stamp' (empty and red-stamped) or 'empty'
  const crest = () => S(() => { const o = document.querySelector('.crest canvas'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = o.width; c.height = o.height; g.drawImage(o, 0, 0); const at = (x, y) => [...g.getImageData(c.width * x / 64 | 0, c.height * y / 76 | 0, 1, 1).data].slice(0, 3).join(), d = g.getImageData(c.width * 0.7 | 0, c.height * 0.75 | 0, c.width * 0.25 | 0, c.height * 0.2 | 0).data;
    let red = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 80 && d[i + 2] < 70 && d[i + 3] > 200) red++; return at(32, 28) === '227,179,65' && at(32, 8) === '63,115,150' ? 'test' : red > 20 ? 'stamp' : at(32, 28) === '243,232,208' ? 'empty' : 'other'; });
  // The same months played on a copy, with nobody asking: size after two years
  const later = id => pg.evaluate(id => { const C = JSON.parse(JSON.stringify(__ruler.S)), R = __ruler.R; C.asks = []; C.nextAsk = 1e9; C.still = true; for (let i = 1; i <= R.TUNE.ahead; i++) R.tick(C); return { size: R.area(C, id).size }; }, id);
  const css = v => pg.evaluate(v => getComputedStyle(document.querySelector('#sheet')).getPropertyValue(v).trim(), v);
  const num = s => +s.replace('\u2212', '-').replace('\u00b1', '').replace('+', '');
  await fresh(); const ids = await S(() => __ruler.S.areas.map(a => a.id));

  const parts = {
  async layout() { // ---- 2 and 3: the screen, and every card ----
    let L = await layout(); ok(!L.length, '2 buttons fit, 56x48 or more, no overlap', L); await wait(500); await shot('01-start');
    ok(ids.length === 25, '1 twenty-five landskap'); const bad = [], sil = new Set();
    for (const id of ids) {
      await pg.evaluate(id => __ruler.R.sheet.open(__ruler.S, id), id); await wait(id === ids[0] ? 450 : 170); await S(() => Promise.all(document.querySelector('.crest').getAnimations().map(a => a.finished))); const l = await layout();
      const c = await S(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = document.querySelector('#sheet .band'), s = document.querySelector('#sheet .land canvas'), h = r('#sheet h1');
        return { top: r('#sheet').top, bot: r('#sheet').bottom, map: r('#map').bottom, crest: r('.crest').top, line: h.height, end: h.left + document.querySelector('#sheet h1').scrollWidth, x: r('#sheet .x').left, last: Math.max(r('#sheet .ok').bottom, r('.tiles').bottom), men: document.querySelector('#sheet').dataset.side + document.querySelectorAll('.tiles .pop .un').length, sil: s && s.toDataURL().length + s.toDataURL().slice(-120), svg: !!s  }; }); c.stamp = await crest() === 'stamp';
      if (l.length || c.top !== 400 || c.bot !== 800 || c.map !== 400 || c.crest !== 380 || c.line > 30 || c.end > c.x || c.last > 780 || c.men !== 'men8' || !c.stamp) bad.push([id, l, c]); if (c.sil) sil.add(c.sil);
      if (['vastergotland', 'gotland', 'lappland', 'sodermanland'].includes(id)) { await wait(500); await shot('02-card-' + id); }
    }
    ok(!bad.length, '3 all 25 cards: y 400 to 800, shield over the edge, name on one line, stamp on, eight stamped people first', bad); ok(sil.size === 25, '3 25 different outlines', String(sil.size));
  },
  async thumb() { // ---- 2: scrolling and tapping like a hand ----
    const left = new Set(ids), missed = []; for (let i = 0; i < 6; i++) await finger(195, 200, 420);
    let opened = await sheet(), last = null, turns = 0; await shot('03-north');
    while (turns++ < 40) {
      await still();
      for (const id of [...left]) { const pr = await probe(), a = pr.areas[id]; if (a.y < 60 || a.y > 570) continue; const sp = await spots(); if (!sp[id] || a.y < 60 || a.y > 570) continue;
        if (sp[id].w < 44 && a.y < 260 && turns < 30) continue; // better seen a little further on
        if (sp[id].w < 44 || sp[id].h < 44) missed.push(id + ' ' + sp[id].w + 'x' + sp[id].h + ' at y ' + Math.round(a.y) + ', camera x ' + Math.round(pr.cam.x));
        await pg.touchscreen.tap(...sp[id].at); await wait(380); const got = await sheet(); if (got !== id) missed.push(id + ' gave ' + got + ' at ' + sp[id].at + ' ' + JSON.stringify([a, await S(() => __ruler.R.map.probe().cam), pr.cam])); left.delete(id);
        if (got) { await tap('#sheet .x'); await wait(200); await still(); } }
      const y = (await probe()).cam.y; if (last === y) break; last = y;
      await finger(30, 560, -330); if (await sheet()) opened = await sheet();
    }
    ok(!left.size && !missed.length, '2 each of the 25 opens with a thumb after scrolling, 44 px or more', { left: [...left], missed }); ok(!opened, '2 scrolling never opens a card', String(opened)); await shot('04-south');
    ok(!(await layout()).length, '2 nothing scrolls sideways');
    await tapArea('narke'); await still(); const s0 = await sheet(), c0 = (await probe()).cam.y; await finger(200, 330, -120); const s1 = await sheet(), c1 = (await probe()).cam.y; ok(s0 === 'narke' && s1 === s0 && c1 > c0 + 5, '2 the map still drags above an open card', { s0, s1, c0, c1 });
    await tapArea('uppland'); await still(); const k0 = (await probe()).cam; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 216, y: 110 }] }); await wait(400); const k1 = (await probe()).cam; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); ok(k0.x === k1.x && k0.y === k1.y, '2 a resting finger never moves the map under itself', { k0, k1 });
  },
  async close(list = [[1, 'slow'], [2, 'normal']]) { // ---- 4: five ways to close ----
    for (const [sp, name] of list) for (const how of ['check', 'close', 'sea', 'swipe', 'swipe from a button', 'swipe from the shield', 'speed']) {
      await tap(`.spd[data-i="${sp}"]`); await tapArea('uppland');
      const held = await clock(), was = await S(() => __ruler.R.clock.part); await wait(100); const froze = await S(() => __ruler.R.clock.part) === was;
      if (how === 'check') { await S(() => { const a = __ruler.R.area(__ruler.S, 'uppland'); a.stepWait = 0; __ruler.R.sheet.refresh(__ruler.S); }); await tap('.step button:not(.in) >> nth=0'); await tap('#sheet .ok'); }
      else if (how === 'close') await tap('#sheet .x'); else if (how === 'speed') await tap('#sheet .back');
      else if (how === 'sea') { await still(); const p = (await spots()).none; if (!p) { ok(false, '4 no sea to tap'); continue; } await pg.touchscreen.tap(...p); await pg.waitForFunction(() => !__ruler.R.sheet.area(), null, { timeout: 2000 }).catch(() => {}); }
      else await swipe(how === 'swipe' ? '#sheet h1' : how === 'swipe from a button' ? '#sheet .step button:nth-of-type(2)' : '.crest');
      await wait(250); const c = await clock(), gone = await S(() => getComputedStyle(document.querySelector('#sheet')).visibility === 'hidden' && !document.querySelector('.paper') && !document.querySelector('#bar').inert);
      ok(!held.run && froze && gone && await sheet() === null && c.speed === sp && c.run === sp > 0, `4 ${name}: ${how} brings it back`, { held, froze, gone, c });
    }
  },
  async close2() {
    await parts.close([[3, 'fast'], [0, 'pause']]);
    await tap('.spd[data-i="2"]'); await tapArea('uppland'); await tapArea('vastmanland'); ok(await sheet() === 'vastmanland' && !(await clock()).run && await S(() => document.querySelectorAll('.crest').length) === 1, '4 another landskap swaps the card, still paused');
    await tap('#sheet .x'); await wait(250); ok((await clock()).run, '4 one close is enough after a swap');
    const hide = h => pg.evaluate(h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await hide(true); const off = await clock(); await hide(false); ok(!off.run && (await clock()).run, '4 a hidden tab pauses and resumes');
  },
  async preview(list = [['step', -1, 'gotland'], ['step', 0, 'dalarna'], ['step', 1, 'sodermanland'], ['project', 'homes', 'skane']]) { // ---- 5: the preview is what happens ----
    for (const [lever, choice, id] of list) {
      await fresh(); await rich(500);
      if (choice === 0) await pg.evaluate(id => { __ruler.R.area(__ruler.S, id).step = -1; }, id);
      await jump(1); await tapArea(id);
      const snap = () => S(() => ({ coins: __ruler.S.coins, net: __ruler.R.budget.net(__ruler.S), goals: Object.fromEntries(__ruler.S.areas.map(a => [a.id, Object.fromEntries(__ruler.R.pops.KEYS.map(k => [k, __ruler.R.pops.goal(__ruler.S, a, k)]))])), all: JSON.stringify(__ruler.S) }));
      const a = await snap(), soon = await later(id); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`);
      const l = await layout(), sum = await S(() => [...document.querySelectorAll('#sheet .sum span')].map(e => e.textContent)), pull = await S(() => Object.fromEntries([...document.querySelectorAll('.felt [data-pop]')].map(e => [e.dataset.pop, e.querySelector('.pull.up') ? 1 : e.querySelector('.pull.down') ? -1 : 0])));
      await wait(250); await shot(`05-preview-${lever}-${choice}`); await tap('#sheet .x'); await wait(250); const b = await snap();
      await tapArea(id); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`); await tap('#sheet .ok');
      await pg.evaluate(id => { for (const p of __ruler.R.area(__ruler.S, id).projects) p.left = 0; }, id); const c = await snap(), then = await later(id), near = await pg.evaluate(id => __ruler.R.neighbours(__ruler.S, id), id);
      const real = { cost: a.coins - c.coins, per: c.net - a.net, from: soon.size, to: then.size }, [from, to] = sum[2].split('\u203a').map(s => num(s.trim()));
      ok(!l.length, `5 ${lever} ${choice}: the preview fits`, l); ok(a.all === b.all, `5 ${lever} ${choice}: closing changes nothing`);
      ok(num(sum[0]) === -real.cost + 0 && Math.abs(num(sum[1]) - real.per) < 0.051 && Math.abs(from - real.from) < 0.51 && Math.abs(to - real.to) < 0.51, `5 ${lever} ${choice}: numbers on screen come true, the size two years on`, { sum, real });
      ok(Object.keys(pull).length === 8 && Object.entries(pull).every(([k, v]) => { const d = c.goals[id][k] - a.goals[id][k]; return v === (Math.abs(d) < 0.3 ? 0 : Math.sign(d)); }), `P1 ${lever} ${choice}: who gains and who loses comes true`, { pull, was: a.goals[id], now: c.goals[id] });
      ok(ids.filter(x => x !== id).every(x => JSON.stringify(a.goals[x]) === JSON.stringify(c.goals[x])), `5 ${lever} ${choice}: nobody else's living is touched`);
      if (id === 'gotland') ok(near.slice().sort().join() === 'oland,smaland', '5 Gotland reaches Öland and Småland', near);
    }
  },
  async preview2() {
    await parts.preview([['step', 1, 'oland'], ['project', 'school', 'narke'], ['project', 'clinic', 'uppland']]);
    await fresh(); await tapArea('uppland'); await tap('.step button[data-c="-1"]'); const one = await S(() => document.querySelectorAll('.row .pre').length);
    await tap('.project button[data-c="homes"]'); const two = await S(() => [...document.querySelectorAll('.row .pre')].map(b => b.dataset.c).join()); await tap('.project button[data-c="homes"]');
    ok(one === 1 && two === 'homes' && await S(() => !document.querySelector('.row .pre') && !document.querySelector('#sheet .sum').textContent && !document.querySelector('#chest .pv')), '5 one preview at a time, a second tap removes it');
  },
  async levers() { // ---- 7 of v0 and P2a: the wait, five marks, buildings, coins ----
    const cool = await S(() => __ruler.R.TUNE.cooldown); await rich(900); await tapArea('uppland'); await tap('.step button[data-c="1"]'); await tap('#sheet .ok'); await wait(250); await tapArea('uppland');
    const locked = () => S(() => [...document.querySelectorAll('.step button')].every(b => b.disabled) && !!document.querySelector('.step .lev .ring'));
    const l0 = await locked(); await tap('.step button[data-c="-1"]'); const noPick = await S(() => !document.querySelector('.row .pre'));
    await jump(cool - 1); const l1 = await locked(); await jump(1); const l2 = await locked(); ok(l0 && noPick && l1 && !l2, `7 a step of its own stays ${cool} months, with a ring`, { l0, noPick, l1, l2 });
    const pips = () => S(() => [document.querySelectorAll('.marks .on').length, document.querySelectorAll('.marks .own').length, document.querySelectorAll('.marks i').length].join()); const m1 = await pips(); await S(() => { __ruler.S.areas.filter(a => a.id !== 'uppland').slice(0, 4).forEach(a => { a.step = -1; }); __ruler.R.sheet.refresh(__ruler.S); }); const m2 = await pips();
    await tap('#sheet .x'); await wait(250); await tapArea('narke'); await S(() => { document.querySelector('.flip').click(); }); await wait(300); const m3 = await pips(), full = await S(() => [...document.querySelectorAll('.step button:not(.in)')].every(b => b.disabled)); await shot('06-five-marks'); ok(m1 === '0,1,5' && m2 === '4,1,5' && m3 === '5,0,5' && full, 'P2a five pips: what is used, this one in red; a sixth is not possible', { m1, m2, m3, full }); await tap('#sheet .x'); await wait(250); await tapArea('uppland');
    const site = () => S(() => [...document.querySelectorAll('.project button')].every(b => b.disabled)), plots = () => S(() => document.querySelectorAll('.plots .plot svg, .plots .plot canvas, .plots .plot img').length), seen = [], price = [];
    for (const k of ['homes', 'school', 'clinic', 'homes']) { await rich(900); await tap(`.project button[data-c="${k}"]`); price.push(await S(() => __ruler.R.budget.price(__ruler.S, 'uppland'))); await tap('#sheet .ok'); await wait(250); await tapArea('uppland'); await lev(); const shut = await site(); await jump(9); seen.push([shut, await plots(), await site()].join()); }
    ok(seen.join(' ') === 'true,1,false true,2,false true,3,false true,4,true', '7 one building at a time, four at most, each on its plot', seen); ok(price.every((p, i) => !i || p > price[i - 1]), 'P2a each building costs more than the last', price); await wait(300); await shot('07-four-buildings'); ok(!(await layout()).length, 'P2a the full card fits', await layout());
    await tap('#sheet .x'); await wait(250); await tapArea('narke'); await rich(-190); await tap('.project button[data-c="clinic"]'); const grey = await S(() => !document.querySelector('#sheet .ok').classList.contains('go')); await tap('#sheet .ok');
    ok(grey && await S(() => document.querySelector('#chest').classList.contains('shake') && __ruler.S.coins === -190 && !__ruler.R.area(__ruler.S, 'narke').projects.length), '7 past the bank\'s line: grey check, the chest shakes, nothing is spent');
  },
  async event() { // ---- 6: January 1968 ----
    for (const sp of [2, 3]) {
      await fresh(); await pg.evaluate(() => __ruler.to(1967, 12)); const before = await S(() => JSON.stringify([__ruler.S.areas.map(a => a.id), __ruler.S.links])); await tap(`.spd[data-i="${sp}"]`); await S(() => { __ruler.R.clock.part = 0.99; }); await pg.waitForSelector('.ev .ok', { timeout: 5000 });
      const run = (await clock()).run, l = await layout(); await wait(800);
      const e = await S(() => ({ y: __ruler.S.year, m: __ruler.S.month, cards: document.querySelectorAll('.ev').length, time: document.querySelector('.ev time').textContent, head: document.querySelector('.ev h1').textContent, stamp: !!document.querySelector('.ev .unchecked'), open: __ruler.R.openFacts().some(f => f.id === 'merge-1968'), coins: __ruler.S.coins }));
      ok(!run && e.y === 1968 && e.m === 1 && e.cards === 1 && e.time === '1 January 1968' && /Stockholm/.test(e.head) && Number.isFinite(e.coins), '6 1968: held clock, one card, speed ' + sp, e); ok(before === await S(() => JSON.stringify([__ruler.S.areas.map(a => a.id), __ruler.S.links])), '6 the map does not change');
      ok(e.stamp === e.open, '6 the red stamp follows the fact'); ok(!l.length, '6 the card fits', l); if (sp === 2) await shot('08-1968');
      await tap('.ev .src'); await wait(200); ok(await S(() => !!document.querySelector('.paper')), '6 the source opens'); await tap('.paper .x'); await wait(100); ok(!(await clock()).run, '6 still held after the source closes');
      await tap('.ev .ok'); await wait(500); const c = await clock(); ok(c.run && c.speed === sp, '6 the clock is back at its speed', c); await jump(14); ok(!await S(() => __ruler.R.event.isOpen()), '6 it comes only once');
    }
    await fresh(); await pg.evaluate(() => __ruler.to(1967, 12)); await tapArea('uppland'); await jump(1); await pg.waitForSelector('.ev .ok', { timeout: 5000 }); await wait(800); await tap('.ev .ok'); await wait(500);
    ok(await sheet() === 'uppland' && !(await clock()).run && !(await layout()).length, '6 an open card survives 1968');
  },
  async shield() { // ---- 3 and 4: empty shields, and one switched on by data alone ----
    const leak = await S(() => __ruler.R.eraOf(__ruler.S).areas.filter(a => { const e = a.emblem || {}; return !__ruler.R.isChecked(e.fact) && (e.blazon || e.colours || e.art); }).map(a => a.id)); ok(!leak.length, '4 no emblem content while a record is open', leak);
    await tapArea('narke'); const b0 = await css('--band'); ok(await crest() === 'stamp' && await S(() => __ruler.R.sheet.theme('narke').stamped), '4 an open emblem: empty shield with the stamp');
    await tap('.crest'); await wait(250); await shot('09-empty-shield'); ok(await S(() => document.querySelectorAll('.paper .facts li').length === 1 && !document.querySelector('.big')), '3 an open shield opens the fact paper'); await tap('.paper .x'); await wait(100); ok(await sheet() === 'narke' && !(await clock()).run, '3 the card is still there');
    await tap('#sheet .x'); await wait(250); await fakeEmblem('narke'); await tapArea('narke'); await wait(200); await shot('10-test-emblem');
    const on = { art: await crest(), t: await S(() => __ruler.R.sheet.theme('narke')) }; ok(on.art === 'test' && !on.t.stamped && on.t.band === '#3f7396' && on.t.accent === '#e3b341' && b0 !== '#3f7396' && await css('--band') === '#3f7396' && await css('--accent') === '#e3b341', '4 a proven record turns the shield and colours on, no code', on);
    await tap('.crest'); await wait(350); await shot('11-test-big'); const big = await S(() => { const c = document.querySelector('.big canvas'), r = c && c.getBoundingClientRect(); return r && [r.width, r.height, document.querySelector('.big p').textContent, document.querySelector('.big time').textContent]; }); ok(big && big[0] === 200 && big[1] === 236 && /Test blazon/.test(big[2]) && big[3] === '1940', '3 a tap makes it big, with blazon and date', big);
    await tap('.big .src'); await wait(200); ok(await S(() => !!document.querySelector('.paper .facts a')), '3 its source opens'); await tap('.paper .x'); await wait(100); await pg.touchscreen.tap(195, 120); await wait(150); ok(await S(() => !document.querySelector('.big')) && await sheet() === 'narke', '3 a tap anywhere puts it back');
    await tap('#sheet .x'); await wait(250); await fakeEmblem('narke', { since: '1960' }); await tapArea('narke'); const early = [await crest(), await S(() => __ruler.R.sheet.theme('narke').band)]; await tap('#sheet .x'); await wait(250); await pg.evaluate(() => __ruler.to(1960, 1)); await tapArea('narke');
    ok(early[0] === 'empty' && early[1] !== '#3f7396' && await crest() === 'test', '4 an emblem set later stays away until its date', early);
    await tap('#sheet .x'); await wait(250); await fakeEmblem('norrbotten', { none: true, blazon: null, colours: null, art: null, since: null }); await tapArea('norrbotten'); ok(await crest() === 'empty', '4 a proven "none": empty shield, no stamp'); await tap('#sheet .x'); await wait(250);
    const poor = await S(() => { const R = __ruler.R, E = R.eraOf(__ruler.S), lum = h => [1, 3, 5].reduce((s, i, k) => { let v = parseInt(h.slice(i, i + 2), 16) / 255; v = v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return s + v * [0.2126, 0.7152, 0.0722][k]; }, 0), out = [], a = E.areas.find(x => x.id === 'narke'); a.emblem.since = '1940';
      for (const c of ['gold', 'silver', 'red', 'blue', 'black', 'green']) { a.emblem.colours = [c]; const t = R.sheet.theme('narke'), [x, y] = [lum(t.band), lum(t.ink)].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < 4.5 || t.accent !== '#f3e8d0') out.push([c, t]); }
      for (const q of E.areas) { const t = R.sheet.theme(q.id), [x, y] = [lum(t.band), lum(t.ink)].sort((p, q) => q - p); if ((x + 0.05) / (y + 0.05) < 4.5) out.push([q.id, t]); } return out; }); ok(!poor.length, '3 text on every band has contrast 4.5 or better', poor);
  },
  async reign() { // ---- 7, 10, 12: a whole reign on the real loop with short months, the end, the papers ----
    const seen = new Set(); let steps = 0, hears = 0; await S(() => { __ruler.R.clock.MONTH[3] = 60; }); await tap('.spd[data-i="3"]');
    while (!await S(() => __ruler.S.over) && steps++ < 1500) {
      if (await S(() => !!document.querySelector('.hear'))) { hears++; await wait(350); await S(() => { const b = [...document.querySelectorAll('.hear .ans')].filter(b => !b.disabled); b[b.length - 1].click(); }); await wait(420); continue; }
      if (steps % 10 === 0) await S(() => { const R = __ruler.R, G = __ruler.S, x = R.laws.open(G).find(x => !R.laws.why(G, x.law, x.to)); if (x) R.game.say(R.laws.lay(G, x.law, x.to).events); });
      if (await S(() => !!document.querySelector('.ev'))) { await pg.waitForSelector('.ev .ok', { timeout: 8000 }); await wait(750); await tap('.ev .ok'); await wait(450); }
      if (steps % 6 === 0) { await pg.evaluate(id => __ruler.R.sheet.open(__ruler.S, id), ids[steps % 25]); await wait(20); const b = pg.locator('.row button:not([disabled]):not(.in)'), k = await b.count(); if (k) { await b.nth(steps % k).evaluate(e => e.click()); await S(() => document.querySelector('#sheet .ok').click()); } await S(() => __ruler.R.sheet.close()); }
      for (const t of await S(() => [...document.querySelectorAll('#ticker span')].map(e => e.textContent))) seen.add(t); await wait(25);
    }
    ok(await S(() => __ruler.S.over && __ruler.S.year === 1976 && __ruler.S.month === 12), '12 a whole reign, month by month', { steps, hears }); ok(await S(() => Object.values(__ruler.S.law).some(l => l.times === 0 && l.age < 300)) && hears > 0, 'P2a laws and hearings on the way', { hears }); ok(seen.size > 5 && [...seen].every(t => !/\d|\{|undefined/.test(t)), '11 ticker lines carry no numbers', [...seen]);
    await wait(200); const e1 = await S(() => [__ruler.R.clock.running(), [...document.querySelectorAll('.spd')].map(b => b.disabled)]); await wait(1300); const e2 = await S(() => [...document.querySelectorAll('.spd')].map(b => b.disabled));
    ok(!e1[0] && e1[1].every(Boolean) && !e2[0] && e2.slice(1).every(Boolean), '10 the clock stops after December 1976, only "new game" is lit', { e1, e2 }); await shot('12-end'); await tap('.spd[data-i="0"]'); await wait(200);
    const g = await S(() => ({ y: __ruler.S.year, m: __ruler.S.month, n: __ruler.S.areas.length, coins: __ruler.S.coins, run: __ruler.R.clock.running(), over: __ruler.S.over, dis: document.querySelectorAll('.spd:disabled').length })); ok(g.y === 1950 && g.m === 1 && g.n === 25 && g.coins === 120 && !g.run && !g.over && !g.dis, '10 "new game" starts again, paused', g); ok(await S(() => __ruler.R.house.isOpen() && __ruler.R.house.tab() === 'gov'), 'P2a and begins with a government'); await form();
    await tap('#chest'); await wait(100); ok(await S(() => document.querySelectorAll('#purse.on > div').length === 7), 'the chest opens income and spending');
    await tap('#date'); await tap('#stamp'); await wait(250); await shot('13-stamp'); ok(await S(() => document.querySelectorAll('.facts li').length === __ruler.R.openFacts().length), '11 the stamp lists every open fact'); await tap('.paper .x');
    if (!await S(() => !!document.querySelector('#reign.on'))) await tap('#date'); await tap('#ver'); await wait(250); await shot('14-changes'); ok(await S(() => !!document.querySelector('.news-list li')), 'the version opens what is new'); await tap('.paper .x');
    await tapArea('vastmanland'); await tap('.project button[data-c="homes"]');
    const words = await S(() => { const o = [], w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT), names = __ruler.S.areas.map(a => a.name).concat(__ruler.R.MONTHS, __ruler.R.POPS.map(p => p.name), ['Homes', 'School', 'Clinic']); while (w.nextNode()) { const t = w.currentNode.textContent.trim(), p = w.currentNode.parentElement; if (t && !p.closest('#ticker, #house, script, style') && !names.includes(t) && /[a-z]/i.test(t.replace(/^b\d+$/, ''))) o.push(t); } return o.concat([...document.querySelectorAll('[title],[placeholder]')].map(e => e.outerHTML)); }); ok(!words.length, '12 no helper text anywhere', words);
  },
  async money() { // ---- step 2, check 2: what the card promises is what happens, with and without a wish, in debt and out ----
    const bad = await S(() => {
      const R = __ruler.R, G = __ruler.S, id = 'narke', $ = q => document.querySelector(q), out = [], txt = e => e.textContent, num = s => +s.replace('\u2212', '-').replace('\u00b1', '').replace('+', ''), base = JSON.stringify(G); let n = 0;
      const later = t => { const C = JSON.parse(t); C.still = true; C.asks = []; C.nextAsk = 1e9; let mood; for (let i = 1; i <= R.TUNE.ahead; i++) { R.tick(C); if (i === 12) mood = R.area(C, id).mood; } return { size: R.area(C, id).size, mood }; };
      const load = () => { const c = JSON.parse(base); for (const k of Object.keys(G)) delete G[k]; Object.assign(G, c); };
      for (const [l, c] of [['step', -1], ['step', 0], ['step', 1], ['project', 'homes'], ['project', 'school'], ['project', 'clinic']]) for (const wish of [0, 1]) for (const coins of [300, -45]) for (const mood of [0, -30]) {
        load(); const a = R.area(G, id); G.coins = coins; G.debt = coins < 0; for (const k of R.pops.KEYS) { a.pops[k].mem = mood; a.pops[k].face = R.mood.faceAt({ face: 'calm' }, R.pops.mood(a, k)).id; } a.mood = R.mood.of(a); a.face = R.mood.faceAt({ face: 'calm' }, a.mood).id; if (c === 0) a.step = 1; if (wish) G.asks = [{ area: id, pop: 'work', lever: l, choice: c, left: 7 }];
        const was = { coins: G.coins, net: R.budget.net(G), all: JSON.stringify(G), face: a.face, mood: a.mood }, before = later(JSON.stringify(G)), tag = [l, c, wish, coins, mood].join(' ');
        R.sheet.open(G, id); const b = $(`#sheet button[data-l="${l}"][data-c="${c}"]`); if (b.dataset.wish !== (wish ? 'ask' : '')) out.push(tag + ': bubble ' + b.dataset.wish);
        b.click(); const sum = [...document.querySelectorAll('#sheet .sum span')].map(txt), faces = [...document.querySelectorAll('#sheet .face .ic')].map(e => [...e.classList].at(-1).slice(3)), said = faces.at(-1), yes = b.dataset.wish === 'yes'; if (JSON.stringify(G) !== was.all) out.push(tag + ': the preview changed something');
        if (faces[0] !== was.face) out.push(tag + ': face now ' + faces); if (yes !== !!wish) out.push(tag + ': granted ' + yes);
        $('#sheet .ok').click(); if (R.sheet.area()) { out.push(tag + ': refused'); R.sheet.close(); continue; }
        for (const p of a.projects) p.left = 0; n++;
        const real = { cost: was.coins - G.coins, per: R.budget.net(G) - was.net, ...(() => { const y = later(JSON.stringify(G)); return { to: y.size, face: R.mood.faceAt({ face: was.face }, was.mood + y.mood - before.mood).id }; })() }; // the face: what this makes of today's mood in a year
        if (num(sum[0]) !== -real.cost && real.cost) out.push([tag, 'price', sum[0], real.cost]); if (Math.abs(num(sum[1]) - real.per) > 0.051) out.push([tag, 'a month', sum[1], real.per]);
        if (num(sum[2].split('\u203a')[1].trim()) !== Math.round(real.to) && Math.abs(num(sum[2].split('\u203a')[1].trim()) - real.to) > 0.51) out.push([tag, 'target', sum[2], real.to]); if (said !== real.face) out.push([tag, 'face', faces, real.face]); if (!!R.asks.at(G, id)) out.push(tag + ': the wish is still there');
      }
      return { out, n };
    });
    ok(!bad.out.length && bad.n === 48, 'S2-2 48 previews (6 choices, wish or not, debt or not, two moods) come true', bad);
    await fresh(); await S(() => { const a = __ruler.R.area(__ruler.S, 'narke'); a.step = 1; for (const k of __ruler.R.pops.KEYS) { a.pops[k].mem = -12; a.pops[k].living += 1; } a.owe = 1; a.mood = 36; a.projects = [{ kind: 'homes', left: 0, pop: null }]; __ruler.S.asks = [{ area: 'narke', pop: 'farm', lever: 'step', choice: 0, left: 7 }]; __ruler.S.coins = -60; });
    await tapArea('narke'); await shot('01-wish'); ok(!(await layout()).length, 'S2 a card with a wish fits', await layout());
    await tap('#sheet .face'); await shot('02-why'); const w = await S(() => [...document.querySelectorAll('#sheet .why b')].map(e => e.textContent)); const wx = await S(() => __ruler.R.mood.why(__ruler.S, __ruler.R.area(__ruler.S, 'narke')).filter(x => Math.round(x.points)).map(x => __ruler.R.signed(x.points)).join()); ok(w.slice().sort().join() === wx.split(',').sort().join() && await S(() => [...document.querySelectorAll('#sheet .why em')].every(e => e.textContent && e.textContent.split(' ').length <= 3) && !document.querySelector('#sheet .why .ic-up')) && w.length >= 3 && !(await layout()).filter(x => !/covered/.test(x)).length, 'S2 the face opens what drives it, zeros left out', w);
    await tap('#sheet h1'); ok(await S(() => !document.querySelector('.asked')) && await sheet() === 'narke', 'S2 the next tap closes it');
    await tap('.step button[data-c="-1"]'); await shot('03-grant'); ok(await S(() => document.querySelector('.step button[data-c="-1"]').dataset.wish === 'yes' && document.querySelector('.step button[data-c="0"]').dataset.wish === 'ask'), 'S2 a kinder choice grants it too'); ok(!(await layout()).length, 'S2 the preview fits');
  },
  async bank() { // ---- step 2, check 3: debt, the bank's line, services stay yours; the chest and the streak ----
    const open = c => pg.evaluate(c => { const R = __ruler.R, G = __ruler.S; G.coins = c; const a = R.area(G, 'narke'); a.step = a.stepWait = 0; a.projects = []; R.sheet.close(); R.sheet.open(G, 'narke'); return [...document.querySelectorAll('#sheet .row button:not(.in)')].filter(b => !b.disabled && !b.classList.contains('poor')).map(b => b.dataset.l + b.dataset.c).join(); }, c), p = await S(() => __ruler.R.budget.price(__ruler.S, 'narke'));
    const a = await open(-201), b = await open(-199), c = await open(p - 200), d = await open(p - 201);
    ok(a === 'step1', 'S2-3 at -201 only what earns', a); ok(b === 'step-1,step1', 'S2-3 at -199 tax both ways, no building', b); ok(/homes.*school.*clinic/.test(c) && !/project/.test(d), 'S2-3 a building only down to -200', { c, d });
    await open(-201); await wait(300); await tap('.step button[data-c="-1"]'); const all = await S(() => JSON.stringify([__ruler.S.coins, __ruler.S.areas])), grey = await S(() => !document.querySelector('#sheet .ok').classList.contains('go') && !!document.querySelector('.sum .bad')); await tap('#sheet .ok'); await wait(200); await shot('04-bank-no');
    const no = await S(() => ({ shake: document.querySelector('#chest').classList.contains('shake'), line: [__ruler.R.ticker.text(), ...__ruler.R.ticker.queue().map(x => x.text)].some(t => __ruler.R.lines['bank-no'].includes(t)), all: JSON.stringify([__ruler.S.coins, __ruler.S.areas]) }));
    ok(await S(() => { const v = [...document.querySelectorAll('#sheet .nobank')].filter(e => e.offsetWidth).map(e => e.closest('button')); return v.length === 4 && v.every(b => b.classList.contains('poor')); }), 'S2-3 every lever the bank refuses wears the bank');
    ok(grey && no.shake && no.line && no.all === all && await sheet() === 'narke', 'S2-3 the bank says no: grey, a shake, a line, nothing changes', { grey, shake: no.shake, line: no.line, same: no.all === all });
    await tap('#sheet .x'); await wait(250); const kept = await S(() => { const G = __ruler.S, now = () => JSON.stringify([G.tax, G.areas.map(a => a.step), Object.values(G.law).map(l => l.at)]); G.coins = -900; const was = now(); __ruler.jump(60); return [was === now(), G.coins]; }); ok(kept[0] && kept[1] < -200, 'S2-3 deep debt never touches your laws or your tax', kept);
    await tap('#chest'); await wait(80); await shot('05-chest'); const rows = await S(() => [...document.querySelectorAll('#purse > div:not(.nat)')].map(e => [(e.querySelector('.ic') || { classList: [] }).classList[1], +e.querySelector('b').textContent.replace('\u2212', '-').replace('\u00b1', '')])), net = await S(() => __ruler.R.budget.net(__ruler.S));
    ok(rows.length === 7 && rows[5][0] === 'ic-bank' && Math.abs(rows.slice(0, 6).reduce((s, x) => s + x[1], 0) - rows[6][1]) < 0.36 && Math.abs(rows[6][1] - net) < 0.051, 'S2 the chest panel adds up, interest on its own line', { rows, net });
    ok(await S(() => { const e = document.querySelector('#chest .num'); return e.classList.contains('down') && e.textContent[0] === '\u2212'; }), 'S2 below 0 is red with a minus'); await S(() => { __ruler.S.coins = -0.4; }); await wait(60); ok(await S(() => document.querySelector('#chest .num').textContent === '0'), 'S2 -0.4 shows as 0');
    { await S(() => { __ruler.S.coins = 100; __ruler.S.taxWait = 0; }); await tap('#chest'); await wait(60); if (!await S(() => !!document.querySelector('#purse.on'))) { await tap('#chest'); await wait(60); } const was = await S(() => ({ c: __ruler.S.coins, n: __ruler.R.budget.net(__ruler.S), all: JSON.stringify(__ruler.S) })); await tap('.nat [data-t="1"]'); await shot('05-tax'); const x = await S(() => ({ pv: document.querySelector('#chest .pv').textContent, felt: document.querySelectorAll('#purse .felt .pull.down').length, same: JSON.stringify(__ruler.S) })); const lay = await layout(); await tap('#purse .ok'); await wait(80);
      const now = await S(() => ({ t: __ruler.S.tax, d: __ruler.R.budget.net(__ruler.S), open: !!document.querySelector('.drop.on') })); ok(!lay.length && x.same === was.all && x.felt > 4 && now.t === 1 && !now.open && Math.abs(num(x.pv) - (now.d - was.n)) < 0.6, 'P2a the tax of all Sweden sits in the chest: pick, see who feels it, check', { lay, x: [x.pv, x.felt], now, n: was.n }); await tap('#chest'); await wait(80); ok(await S(() => [...document.querySelectorAll('.nat button')].every(b => b.disabled) && !!document.querySelector('.nat .ring')), 'P2a then it waits a year, with a ring'); await tap('#chest'); await wait(60); }
    await S(() => { Object.assign(__ruler.S, { streak: 7, streakLeft: 7, streakMax: 12, best: 9 }); __ruler.S.coins = -199; localStorage.setItem('itr_best', '14'); }); await tap('#date'); await wait(80); await shot('06-streak'); ok(await S(() => [...document.querySelectorAll('#reign .best b')].map(e => e.textContent).join() === '7,14' && !!document.querySelector('.best .ring')), 'S2 the date holds the streak and the best ever'); await tap('#date'); await open(-140); await S(() => { __ruler.S.month = 9; __ruler.S.streak = 12; }); await wait(400); await tap('.project button[data-c="school"]'); ok(await S(() => !!document.querySelector('#chest .pv.cost')), 'S2 the price shows by the chest'); const l = await layout(); ok(!l.length, 'S2 the fullest top row fits', l); await shot('07-top-row');
  },
  async save() { // ---- step 2, check 4: reload ----
    const state = () => S(() => JSON.stringify(__ruler.S)), reload = async () => { await pg.reload(); await pg.waitForFunction(() => window.__ruler); await wait(200); }, clear = async () => { await tap('.ev .ok'); await wait(500); };
    await tap('.spd[data-i="3"]'); await wait(300); await tapArea('uppland'); await tap('.project button[data-c="homes"]'); await tap('#sheet .ok'); await wait(200); await S(() => __ruler.jump(30)); await S(() => { __ruler.R.clock.part = 0.5; }); await wait(100);
    const a = await state(); await reload(); const c = await clock(); ok(a === await state() && !c.run && c.speed === 0, 'S2-4 a reload in the middle of a month: same state, paused', c);
    const lines = await S(() => __ruler.R.ticker.text()); ok(!lines, 'S2-4 no opening line in a saved reign', lines);
    const twin = await S(() => { const R = __ruler.R, C = JSON.parse(JSON.stringify(__ruler.S)); const o = []; for (let i = 0; i < 60; i++) { R.tick(C); o.push(C.asks.map(q => q.area + q.lever + q.choice + q.left).join()); } return o.join('|'); }); await reload();
    const same = await S(() => { const o = []; for (let i = 0; i < 60; i++) { __ruler.jump(1); o.push(__ruler.S.asks.map(q => q.area + q.lever + q.choice + q.left).join()); } return o.join('|'); }); ok(twin === same && twin.length > 200, 'S2-4 the same wishes come afterwards');
    await pg.evaluate(() => __ruler.to(1968, 1)); await pg.waitForSelector('.ev .ok'); const b = await state(); await reload(); await pg.waitForSelector('.ev .ok', { timeout: 4000 }); await wait(800); ok(b === await state() && await S(() => document.querySelectorAll('.ev').length === 1), 'S2-4 a reload with the event card open: it is back, once');
    await clear(); await reload(); await wait(300); ok(await S(() => !document.querySelector('.ev') && !__ruler.S.cards.length && !__ruler.R.event.isOpen()), 'S2-4 a closed card stays closed');
    await tap('.spd[data-i="2"]'); await wait(100); await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); __ruler.S.coins = 77; document.dispatchEvent(new Event('visibilitychange')); }); ok(await S(() => JSON.parse(localStorage.getItem('itr_save')).S.coins === 77), 'S2-4 a hidden page is saved');
    await pg.evaluate(() => __ruler.to(1980, 1)); const end = await state(); await reload(); await wait(1300); ok(end === await state() && await S(() => __ruler.S.over && !document.querySelector('.spd').disabled && document.querySelectorAll('.spd:disabled').length === 3), 'S2-4 after December 1976: still over, only new game is lit'); ok(await S(() => !__ruler.S.asks.length), 'S2 no wishes after the end');
    await tap('.spd[data-i="0"]'); await wait(200); ok(await S(() => __ruler.S.year === 1950 && !__ruler.S.over), 'S2-4 and a new game starts'); await form();
    await jump(5); await tap('#date'); await wait(80); await tap('#reign .fresh'); await wait(80); await shot('08-new-reign'); const l = await S(() => [...document.querySelectorAll('#reign button')].map(b => b.getAttribute('aria-label')).join()); await tap('#reign .x'); await wait(80); const no = await S(() => __ruler.S.month);
    await tapArea('uppland'); await tap('#date'); await wait(80); { const p = await S(() => { const r = document.querySelector('#reign .fresh').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await pg.touchscreen.tap(...p); await wait(90); for (const q of ['.ok', '.x']) await S(q => { const b = document.querySelector('#reign ' + q); if (b) b.click(); }, q); await pg.touchscreen.tap(...p); await wait(80); ok(await S(() => __ruler.S.month === 6 && !!document.querySelector('#reign.on .ok')), 'S2 a double tap on the crown never ends a reign'); } await wait(800); await tap('#reign .ok'); await wait(300); ok(l === 'Yes, new reign,No' && no === 6 && await sheet() === null && await S(() => __ruler.S.month === 1 && !document.querySelector('.drop.on')), 'S2 a new reign from the date: crown, then yes or no', { l, no }); await form();
    await tap('#chest'); await wait(80); await tapArea('uppland'); await wait(300); const quiet = await S(() => !document.querySelector('.drop.on') && __ruler.R.sheet.area() === null); await tapArea('uppland'); ok(quiet && await sheet() === 'uppland', 'S2 a tap that closes a panel opens nothing');
    await S(() => localStorage.setItem('itr_save', '{"v":1,"S":{}}')); await pg.evaluate(() => { __ruler.R.save.write = () => false; }); await reload(); ok(await S(() => __ruler.S.year === 1950 && __ruler.S.v === 4), 'S2-4 an old save starts a new reign');
    await S(() => localStorage.setItem('itr_save', 'broken')); await pg.evaluate(() => { __ruler.R.save.write = () => false; }); await reload(); ok(await S(() => __ruler.S.year === 1950), 'S2-4 a broken save too');
    await pg.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('no storage'); } }); }); await pg.goto(`http://localhost:${PORT}/`); await pg.waitForFunction(() => window.__ruler); await jump(3); ok(await S(() => __ruler.S.month === 4), 'S2-4 without storage the game just runs');
  },
  async faces() { // ---- step 2, check 6: the faces without colour ----
    const r = await S(async () => { const grid = async (n, h, k) => { const im = new Image(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); im.src = 'data:image/svg+xml,' + encodeURIComponent(__ruler.R.icon(n, h).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')); await im.decode(); c.width = c.height = k; g.drawImage(im, 0, 0, k, k); const d = g.getImageData(0, 0, k, k).data, p = []; for (let i = 0; i < d.length; i += 4) p.push(d[i + 3] ? 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] : -1);
        const inner = p.filter((_, i) => { const x = i % k, y = i / k | 0; return x > 1 && x < k - 2 && y > 1 && y < k - 2; }), sorted = [...inner].sort((a, b) => a - b), fill = sorted[sorted.length >> 1]; return p.map(v => v < 0 ? '.' : Math.abs(v - fill) > 45 ? 'x' : ' ').join(''); }; // the drawing only, whatever the ground
      const out = []; for (const [h, k] of [[28, 14], [16, 8]]) { const m = []; for (const n of ['sulk', 'grumpy', 'calm', 'happy']) m.push(await grid(n, h, k)); for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) out.push([h, i, j, [...m[i]].filter((c, q) => c !== m[j][q]).length]); }
      const d = document.createElement('div'); d.id = 'sheetshot'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#f3e8d0;padding:20px;display:flex;flex-direction:column;gap:24px'; const all = h => ['sulk', 'grumpy', 'calm', 'happy', 'ask', 'yes', 'crane', 'bank', 'cup'].map(n => __ruler.R.icon(n, h)).join(''); d.innerHTML = [28, 16, 28, 16, 64].map((h, i) => `<div style="display:flex;flex-wrap:wrap;gap:12px;${i === 2 || i === 3 ? 'filter:grayscale(1)' : ''}">${all(h)}</div>`).join(''); document.body.appendChild(d); return out; });
    await shot('09-icons'); await S(() => document.querySelector('#sheetshot').remove()); ok(r.every(x => x[3] >= (x[0] === 28 ? 14 : 5)), 'S2-6 four faces differ in their drawing alone, 28 and 16 px', r);
  },
  async pops() { // ---- P1: the people on the card ----
    const side = () => S(() => document.querySelector('#sheet').dataset.side), one = () => S(() => { const e = document.querySelector('#sheet.single .one h2'); return e && e.textContent; });
    const flick = async (sel, dx) => { const b = await pg.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, T = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + d, y }] }); await T('touchStart', 0); for (let i = 1; i <= 8; i++) { await T('touchMove', dx * i / 8); await wait(12); } await T('touchEnd'); await wait(350); };
    await S(() => { __ruler.R.save.write = () => false; }); await jump(90); await S(() => { const S = __ruler.S; S.cards = []; S.coins = 400; S.asks = [{ area: 'uppland', pop: 'staff', lever: 'project', choice: 'school', left: 8 }]; const a = __ruler.R.area(S, 'uppland'); a.pops.farm.face = 'sulk'; a.pops.shop.face = 'happy'; });
    await tapArea('uppland'); await shot('p1-people'); let l = await layout(); ok(await side() === 'men' && !l.length, 'P1 the card opens on its people, all in reach', l);
    const t = await S(() => { const R = __ruler.R, a = R.area(__ruler.S, 'uppland'); return [...document.querySelectorAll('.tiles .pop')].filter(e => { const k = e.dataset.pop, tr = R.pops.trend(a, k), f = e.querySelector('.tr'); return e.querySelector('.fig-' + k) && e.querySelector('.ic-' + R.pops.face(a, k)) && Math.abs(parseFloat(e.querySelector('.bar u').style.width) - Math.max(5, Math.min(100, R.pops.share(a, k) * 280))) < 0.6 && (tr ? f && f.classList.contains(tr > 0 ? 'grow' : 'fall') : !f) && e.querySelector('.un'); }).length; }); ok(t === 8, 'P1 eight tiles: figure, face, share, growing or not, red stamp', String(t));
    const big = await S(() => [...document.querySelectorAll('.tiles .fig')].every(e => e.getBoundingClientRect().height >= 70) && !/\d/.test([...document.querySelectorAll('.tiles')].map(e => e.textContent).join())); ok(big, 'P1 big figures, no numbers on the tiles');
    ok(await S(() => !!document.querySelector('.pop[data-pop=staff] .say svg') && document.querySelectorAll('.tiles .say').length === 1 && !!document.querySelector('.flip .ic-ask')), 'P1 the kind that asks wears the wish');
    await flick('.pop[data-pop=work]', -120); ok(await side() === 'levers' && !await one() && await sheet() === 'uppland', 'P1 one swipe to the levers, and it opens nothing'); l = await layout(); ok(!l.length, 'P1 the levers fit', l); await shot('p1-levers');
    ok(await S(() => !!document.querySelector('.project [data-c=school] .wish .fig-staffHead')), 'P1 the asked button shows who asks'); await flick('.step button:nth-of-type(2)', 120); ok(await side() === 'men' && await S(() => !document.querySelector('.row .pre')), 'P1 and back'); await tap('.flip'); await wait(260); ok(await side() === 'levers', 'P1 or one tap');
    await tap('.step [data-c="-1"]'); await shot('p1-gain'); await tap('.flip'); await wait(260); const same = await S(() => [...document.querySelectorAll('.tiles .pop')].every(e => { const x = document.querySelector(`.felt [data-pop=${e.dataset.pop}] .pull`), y = e.querySelector('.pull'); return (x && x.className) === (y && y.className); }) && document.querySelectorAll('.tiles .pull').length > 3); ok(same, 'P1 the tiles show the same gains as the levers'); await shot('p1-gain-tiles');
    for (const k of await S(() => __ruler.R.pops.KEYS)) { await tap(`.pop[data-pop=${k}]`); await wait(240); const bad = await layout(), d = await pg.evaluate(k => { const R = __ruler.R, S = __ruler.S, a = R.area(S, 'uppland'), p = a.pops[k], q = s => document.querySelector('#sheet .one ' + s), r = q('.life').getBoundingClientRect(), n = s => [...document.querySelectorAll('#sheet .one ' + s + ' b')].reduce((t, e) => t + +e.textContent.replace('\u2212', '-').replace('\u00b1', ''), 0), m = R.pops.moves(S, a, k), low = q('.goes').getBoundingClientRect().bottom;
        return { name: q('h2').textContent === R.folk.nameOf(k), bar: Math.abs(q('.life u').getBoundingClientRect().width / q('.life').clientWidth * 100 - p.living) < 1.5, mark: Math.abs((q('.life s').getBoundingClientRect().left - r.left + 2) / r.width * 100 - p.used) < 1.5, parts: Math.abs(n('.bits') - R.pops.goal(S, a, k)) < 2.1, why: Math.abs(R.POPRULES.base + n('.reason') - R.pops.mood(a, k)) < 2.6, go: [...document.querySelectorAll('#sheet .way')].map(e => e.dataset.pop || e.dataset.area).join() === [...m.work.map(x => x.to), ...m.out].join(), room: low <= 780, open: !!q('.un') }; }, k);
      ok(!bad.length && Object.values(d).every(Boolean), `P1 ${k} up close: living, used to, pieces, reasons and ways add up`, { bad, d }); if (k === 'hand') await shot('p1-close'); await tap('#sheet .ret'); await wait(240); }
    ok(!await one() && await side() === 'men', 'P1 one tap back'); await tap('.pop[data-pop=hand]'); await wait(260); const to = await S(() => document.querySelector('#sheet .way[data-pop]').dataset.pop); await tap('#sheet .way[data-pop] >> nth=0'); await wait(200); ok(await one() === await pg.evaluate(k => __ruler.R.folk.nameOf(k), to), 'P1 the way out leads to the kind they become');
    await S(() => { const a = __ruler.R.neighbours(__ruler.S, 'uppland')[0]; const old = __ruler.R.pops.moves; __ruler.R.pops.moves = (...x) => ({ ...old(...x), out: x[1].id === 'uppland' ? [a] : [] }); __ruler.R.sheet.refresh(__ruler.S); window._to = a; }); const k1 = await one(); await tap('#sheet .way.land'); await wait(400); ok(await sheet() === await S(() => window._to) && await one() === k1, 'P1 or to the landskap they move to, same kind up close');
    await flick('#sheet .por', 120); ok(!await one() && await sheet(), 'P1 a swipe goes back too'); await swipe('.pop[data-pop=old]'); ok(await sheet() === null, 'P1 a swipe down still closes the card'); await tapArea('narke'); ok(await side() === 'men' && !await one(), 'P1 the next card starts with all eight');
  },
  async folk() { // ---- P1: the People screen ----
    await S(() => { __ruler.R.save.write = () => false; }); await jump(120); await S(() => { __ruler.S.asks = []; }); await tap('.spd[data-i="2"]'); const btn = await pg.locator('#folkbtn').boundingBox(); ok(btn.width >= 56 && btn.height >= 56, 'P1 a round button for the thumb', btn); await tap('#folkbtn'); await wait(320); await shot('p1-folk');
    let l = await layout(); ok(!l.length && !(await clock()).run, 'P1 the People screen fits, the clock holds', l);
    const rows = await S(() => { const R = __ruler.R, G = __ruler.S; return [...document.querySelectorAll('.prow')].map(e => { const k = e.dataset.pop, n = R.pops.nation(G, k), d = e.querySelector('.spark .line').getAttribute('d'); return { k, share: n.share, ok: !!e.querySelector('.fig-' + k) && !!e.querySelector('.ic-' + n.face) && !!e.querySelector('.un') && e.querySelector('small').textContent === Math.round(n.share * 100) + '%' && d.split('L').length === n.line.length + 1 }; }); });
    ok(rows.length === 8 && rows.every(r => r.ok) && rows.every((r, i) => !i || rows[i - 1].share >= r.share), 'P1 the eight of all Sweden by size, a line from the start until now', rows);
    const views = await S(() => { const v = window._v = [], old = __ruler.R.map.view; __ruler.R.map.view = k => { v.push(k); if (old) old.call(__ruler.R.map, k); }; return !!old; }); ok(views, 'P1 the map can colour by a kind (R.map.view)');
    for (const { k } of rows) { await tap(`.prow[data-pop=${k}]`); await wait(300); const bad = await layout(), c = await pg.evaluate(k => { const r = s => document.querySelector(s).getBoundingClientRect(); return { map: r('#map').bottom - r('#map').top, top: r('#folk').top, last: r('#folk .goes').bottom, name: document.querySelector('#folk h2').textContent === __ruler.R.folk.nameOf(k), v: window._v.at(-1) === k, spark: !!document.querySelector('#folk .size .spark') }; }, k); ok(!bad.length && c.map === 308 && c.top === 400 && c.last <= 780 && c.name && c.v && c.spark, `P1 ${k}: the map in its colours, the close-up below`, { bad, c }); if (k === 'work') { await wait(300); await shot('p1-folk-one'); } await tap('#folk .ret'); await wait(300); }
    ok(await S(() => window._v.at(-1) === null && __ruler.R.folk.isOpen()), 'P1 back to all eight, the map as it was'); await tap('#folk .x'); await wait(300); const c = await clock(); ok(c.run && c.speed === 2 && await S(() => !document.querySelector('#bar').inert), 'P1 closing brings the speed back', c);
    await tap('#folkbtn'); await wait(300); await tap('.prow[data-pop=old]'); await wait(500); await still(); const p = await spots(), id = Object.keys(p).filter(x => x !== 'none').sort((x, y) => p[y].px - p[x].px)[0]; await pg.touchscreen.tap(...p[id].at); await wait(450);
    ok(await sheet() === id && await S(() => !__ruler.R.folk.isOpen() && window._v.at(-1) === null && document.querySelector('#sheet.single h2').textContent === 'Old'), 'P1 a landskap on the coloured map opens on that kind', { id, got: await sheet() }); await tap('#sheet .x'); await wait(250); ok((await clock()).run, 'P1 and one close runs on');
    await tap('#folkbtn'); await wait(300); await swipe('.prow >> nth=3'); ok(await S(() => !__ruler.R.folk.isOpen()) && (await clock()).run, 'P1 a swipe down closes it');
    const sum = await S(() => { const G = __ruler.S, a = G.areas.reduce((s, x) => s + __ruler.R.pops.KEYS.reduce((t, k) => t + __ruler.R.pops.share(x, k), 0), 0); return a; }); ok(Math.abs(sum - 25) < 1e-6, 'P1 the shares of every landskap make a whole');
  },
  async gov() { // ---- P2a: a reign begins with a government, on the real rules ----
    for (const [w, h] of [[390, 800], [360, 640]]) { await pg.setViewportSize({ width: w, height: h }); await fresh(true); await wait(500); const at = `${w}x${h} `;
      const o = await S(() => ({ open: __ruler.R.house.isOpen(), tab: __ruler.R.house.tab(), run: __ruler.R.clock.running(), ret: !!document.querySelector('#house .foot .ret, #house .foot .x'), words: document.querySelector('#house').innerText })); await S(() => __ruler.R.house.close()); await swipe('.party >> nth=1'); await wait(200);
      ok(o.open && o.tab === 'gov' && !o.run && !o.ret && await S(() => __ruler.R.house.isOpen()), at + 'P2a the first screen: form a government, no way round it', o); ok((o.words.match(/Party [A-E]/g) || []).length === 5 && /YOUR\s+SWEDEN/i.test(o.words), at + 'P2a five blank parties under the stamp', o.words); let l = await layout(); ok(!l.length, at + 'P2a it fits', l); await shot(`p2-first-${w}`);
      const set = await S(() => { const R = __ruler.R, G = __ruler.S, P = R.parties.ids(G); let b = null; for (let m = 1; m < 32; m++) { const s = P.filter((_, i) => m >> i & 1); if (s.length > 3 || R.gov.why(G, s)) continue; const t = R.gov.worth(G, s).trust; if (!b || t > b[0]) b = [t, s]; } return b[1]; });
      for (const p of set) await tap(`.party[data-party="${p}"]`); await pg.waitForFunction(() => !__ruler.R.house.probe().moving, null, { timeout: 20000 }); await shot(`p2-gov-${w}`); await tap('#house .ok'); await wait(400); ok(await S(s => __ruler.S.gov.slice().sort().join(), 0) === set.slice().sort().join() && await S(() => __ruler.R.house.tab()) === 'laws', at + 'P2a tap the partners, then the check', set);
      l = await layout(); ok(!l.length, at + 'P2a the laws fit', l); await swipe('.togov'); if (await S(() => __ruler.R.house.isOpen())) await tap('#house .foot .x'); await wait(300); ok(!await S(() => __ruler.R.house.isOpen() || document.querySelector('#bar').inert) , at + 'P2a and out to the map'); await tap('.spd[data-i="1"]'); ok((await clock()).run, at + 'P2a the clock runs');
      await tap('#trust'); await wait(350); const one = await S(() => __ruler.R.house.isOpen()) && !(await clock()).run; await tap('#house .foot .x'); await wait(350); await tap('#housebtn'); await wait(350); const two = await S(() => __ruler.R.house.isOpen()); ok(one && two, at + 'P2a the crown and the thumb button both lead in with one tap, the clock holds'); await shot(`p2-laws-${w}`); }
    // check 5: from the map, the crown first
    await S(() => { __ruler.S.govWait = 0; }); await tap('.togov'); await wait(300); const more = await S(() => { const R = __ruler.R, G = __ruler.S; return R.parties.ids(G).find(p => !R.gov.why(G, G.gov.includes(p) ? G.gov.filter(x => x !== p) : G.gov.concat(p))); }), was = await S(() => __ruler.S.gov.length); await tap(`.party[data-party="${more}"]`); await wait(300); await tap('#house .ok'); await wait(300); ok(await S(() => __ruler.S.gov.length) !== was, 'P2a-5 a new government in 3 taps once the house is open', { was, more });
  },
  async law() { // ---- P2a: a law on the real rules, from the map to the book ----
    const pick = () => S(() => { const R = __ruler.R, G = __ruler.S; return R.laws.open(G).filter(x => !R.laws.why(G, x.law, x.to)).sort((a, b) => R.laws.odds(G, a.law, a.to) - R.laws.odds(G, b.law, b.to))[0]; });
    for (let i = 0; i < 3; i++) { await fresh(); await jump(2 + i); const x = await pick(), v = await pg.evaluate(x => __ruler.R.laws.preview(__ruler.S, x.law, x.to), x), before = await S(() => [__ruler.R.budget.net(__ruler.S), JSON.stringify(__ruler.S.law)]); await tap('#trust'); await wait(350); await tap(`.law[data-law=${x.law}]`); await wait(900); if (!i) await shot('p2-law'); const words = await S(() => document.querySelector('#house').innerText);
      await tap('#house .ok'); await wait(400); const b = await S(() => __ruler.S.bill); ok(b && b.law === x.law && b.to === x.to && Math.abs(b.odds - v.odds) < 1e-9 && words.includes(Math.round(v.odds * 100) + '%'), `P2a-5 ${x.law}: on the table in 3 taps, at the odds it showed`, { b, o: v.odds, words }); if (!i) await shot('p2-table');
      await tap('#house .foot .x'); await wait(300); ok(await S(() => !!document.querySelector('#housebtn .ring')), `P2a ${x.law}: the thumb button wears the reading`);
      const real = await pg.evaluate(x => { const R = __ruler.R, G = JSON.parse(JSON.stringify(__ruler.S)), n = R.budget.net(G), liv = k => R.laws.living(G, k), a = R.pops.KEYS.map(liv); G.law[x.law].at = x.to; return { coins: R.budget.net(G) - n, living: Object.fromEntries(R.pops.KEYS.map((k, i) => [k, liv(k) - a[i]])), opens: R.laws.open(G).map(y => y.law + y.to).sort().join() }; }, x);
      ok(Math.abs(real.coins - v.coins) < 0.2 && Object.keys(v.pops).every(k => Math.abs(v.pops[k].living - real.living[k]) < 1e-9), `P2a-1 ${x.law}: coins and living come true`, { v, real }); }
    await fresh(); const y = await pick(); await pg.evaluate(y => { const R = __ruler.R, G = __ruler.S; R.laws.lay(G, y.law, y.to); G.bill.step = 0; }, y); await tap('.spd[data-i="2"]'); let n = 0; while (n++ < 60 && !await S(() => !!document.querySelector('.hear'))) { await S(() => { __ruler.S.bill && (__ruler.S.trust = 36); __ruler.jump(1); }); if (!await S(() => __ruler.S.bill)) { const z = await pick(); if (z) await pg.evaluate(y => __ruler.R.laws.lay(__ruler.S, y.law, y.to), z); } }
    await wait(700); ok(await S(() => !!document.querySelector('.hear') && !!__ruler.S.hearing) && !(await clock()).run, 'P2a a hearing comes up by itself and holds the clock', { n }); await shot('p2-hearing'); let l = await layout(); ok(!l.length, 'P2a it fits', l);
    const m = await S(() => { const a = __ruler.S.month; __ruler.jump(3); return a === __ruler.S.month; }); await S(() => __ruler.R.game.save()); await pg.reload(); await pg.waitForFunction(() => window.__ruler); await wait(700); ok(m && await S(() => document.querySelectorAll('.hear').length === 1), 'P2a no month passes, and a reload brings it back once');
    const g = await S(() => ({ s: __ruler.S.bill.step, t: __ruler.S.trust })); await tap('.hear [data-a=force]'); await wait(900); ok(await S(() => !document.querySelector('.hear') && !__ruler.S.hearing) && await S(() => __ruler.S.trust) < g.t, 'P2a force: it goes through, trust pays'); await tap('.spd[data-i="1"]'); ok((await clock()).run, 'P2a and the clock goes on');
    // an old law on the real rules: renewed from the house, looked away from and back
    await fresh(); const old = await S(() => { const R = __ruler.R, G = __ruler.S, l = R.LAWS[3].id, p = G.gov[0]; G.law[l] = { at: 1, age: R.LAWTUNE.faded, times: 0 }; G.parties[p].stance[l] = { step: 1, how: 2 }; G.programme[p] = [l]; G.trust = 60; return l; }); await tap('#trust'); await wait(350); await tap(`.law[data-law=${old}]`); await wait(300); await tap('.step[data-to="2"]'); await tap('.step[data-to="1"]'); await wait(900); await shot('p2-renew'); l = await layout();
    const rn = await pg.evaluate(l => ({ v: __ruler.R.laws.preview(__ruler.S, l, 1), go: document.querySelector('#house .foot .ok').classList.contains('go'), row: !!document.querySelector('.anew'), shown: [...document.querySelectorAll('.foot .cost b')].at(-1).textContent }), old); await tap('#house .ok'); await wait(300); ok(!l.length && rn.go && rn.row && Math.abs(num(rn.shown) - rn.v.coins) < 0.051 && await pg.evaluate(l => __ruler.S.bill && __ruler.S.bill.law === l && __ruler.S.bill.to === 1, old), 'P2a an old law can be renewed, also after looking at another step', { l, rn });
    // check 6: thirty months without touching any tax
    let ask = []; for (let i = 0; i < 4; i++) { await fresh(); ask = ask.concat(await S(() => { const o = [], G = __ruler.S; for (let i = 0; i < 30; i++) { __ruler.jump(1); for (const q of G.asks) if (q.lever !== 'project') o.push(q.lever); } return o.concat(G.areas.some(a => a.step || a.stepWait) ? ['moved'] : []); })); } ok(!ask.length, 'P2a-6 thirty months without touching a tax: nobody asks for one', ask);
  },
  async small() { // ---- P1: the smallest phone, 360x640 ----
    await pg.setViewportSize({ width: 360, height: 640 }); await fresh(); await jump(60); await S(() => { __ruler.S.coins = 300; __ruler.S.asks = [{ area: 'uppland', pop: 'hand', lever: 'project', choice: 'school', left: 5 }]; }); const all = {}, see = async n => { await wait(420); const l = await layout(); if (l.length) all[n] = l; await shot('360-' + n); };
    await see('map'); await pg.evaluate(() => __ruler.R.sheet.open(__ruler.S, 'uppland')); await see('people'); await tap('.pop[data-pop=staff]'); await see('close'); await tap('.flip'); await wait(250); await tap('.project [data-c=school]'); await see('levers'); await tap('#sheet .x'); await wait(300); await tap('#folkbtn'); await see('folk'); await tap('.prow >> nth=0'); await see('folk-one'); await tap('#folk .x'); await wait(300); await tap('#chest'); await tap('.nat button >> nth=0'); await see('chest'); await tap('#chest'); await tap('#date'); await see('date');
    ok(!Object.keys(all).length, 'P1 every new screen fits 360x640', all);
  },
  };
  await parts[PART](); ok(!errs.length, 'no console errors', errs);
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
