// The screen, played with a thumb at 390x800. Run: NODE_PATH=$(npm root -g) node tools/test/ui.js [folder for pictures] [part]
// All parts run at once, each in its own process on its own free port. One part: node tools/test/ui.js "" preview
// Months are jumped with window.__ruler. Emblem content here is made up and lives only in this file.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '../../game'), SHOTS = process.argv[2], PART = process.argv[3], PARTS = ['layout', 'thumb', 'close', 'close2', 'preview', 'preview2', 'levers', 'event', 'shield', 'reign'];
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
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); }); pg.on('pageerror', e => errs.push(String(e)));
  const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const S = f => pg.evaluate(f), wait = ms => pg.waitForTimeout(ms);
  const fresh = async () => { await pg.goto(`http://localhost:${PORT}/`); await pg.waitForFunction(() => window.__ruler); await wait(150); };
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
  const tap = async sel => { const b = await pg.locator(sel).boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(60); };
  const cdp = await cx.newCDPSession(pg);
  const swipe = async sel => { const b = await pg.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, T = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
    await T('touchStart', 0); for (let d = 10; d <= 120; d += 10) { await T('touchMove', d); await wait(12); } await T('touchEnd'); await wait(350); };
  const sheet = () => S(() => __ruler.R.sheet.area()), clock = () => S(() => ({ speed: __ruler.R.clock.speed, run: __ruler.R.clock.running() }));
  const jump = k => pg.evaluate(k => __ruler.jump(k), k), rich = c => pg.evaluate(c => { __ruler.S.coins = c; __ruler.R.sheet.refresh(__ruler.S); }, c);
  // Every visible button: big enough, inside the screen, on top, and not over another one.
  const layout = () => S(() => {
    const bad = [], vis = [...document.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden' && !b.closest('[inert]'));
    const top = document.querySelector('.veil:last-child'), list = top ? vis.filter(b => top.contains(b)) : vis, r = list.map(b => b.getBoundingClientRect()), name = b => b.getAttribute('aria-label') || b.textContent;
    list.forEach((b, i) => {
      const q = r[i]; if (q.width < (b.id === 'ver' || b.className === 'x' ? 48 : 56) || q.height < 48 - 0.01) bad.push(name(b) + ' is ' + q.width + 'x' + q.height);
      if (q.left < 0 || q.right > innerWidth || q.top < 0 || q.bottom > innerHeight) bad.push(name(b) + ' is off screen');
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || hit.closest('button') !== b) bad.push(name(b) + ' is covered');
      r.forEach((p, j) => { if (j > i && q.left < p.right - 0.5 && p.left < q.right - 0.5 && q.top < p.bottom - 0.5 && p.top < q.bottom - 0.5) bad.push(name(b) + ' overlaps ' + name(list[j])); });
      if (!name(b)) bad.push('a button without a name');
    });
    if (document.documentElement.scrollWidth > innerWidth || document.querySelector('#app').scrollWidth > innerWidth) bad.push('scrolls sideways');
    for (const e of document.querySelectorAll('#hud *, #sheet .band h1, #sheet .nums *, #sheet .sum span')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('cut off: ' + e.textContent);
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
  const css = v => pg.evaluate(v => getComputedStyle(document.querySelector('#sheet')).getPropertyValue(v).trim(), v);
  const num = s => +s.replace('\u2212', '-').replace('\u00b1', '').replace('+', '');
  await fresh(); const ids = await S(() => __ruler.S.areas.map(a => a.id));

  const parts = {
  async layout() { // ---- 2 and 3: the screen, and every card ----
    let L = await layout(); ok(!L.length, '2 buttons fit, 56x48 or more, no overlap', L); await wait(500); await shot('01-start');
    ok(ids.length === 25, '1 twenty-five landskap'); const bad = [], sil = new Set();
    for (const id of ids) {
      await pg.evaluate(id => __ruler.R.sheet.open(__ruler.S, id), id); await wait(id === ids[0] ? 450 : 170); const l = await layout();
      const c = await S(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = document.querySelector('#sheet .band'), s = document.querySelector('#sheet .land canvas'), h = r('#sheet h1');
        return { top: r('#sheet').top, bot: r('#sheet').bottom, map: r('#map').bottom, crest: r('.crest').top, line: h.height, end: h.left + document.querySelector('#sheet h1').scrollWidth, x: r('#sheet .x').left, last: r('#sheet .ok').bottom, sil: s && s.toDataURL().length + s.toDataURL().slice(-120), svg: !!s  }; }); c.stamp = await crest() === 'stamp';
      if (l.length || c.top !== 400 || c.bot !== 800 || c.map !== 400 || c.crest !== 380 || c.line > 30 || c.end > c.x || c.last > 776 || !c.stamp) bad.push([id, l, c]); if (c.sil) sil.add(c.sil);
      if (['vastergotland', 'gotland', 'lappland', 'sodermanland'].includes(id)) { await wait(500); await shot('02-card-' + id); }
    }
    ok(!bad.length, '3 all 25 cards: y 400 to 800, shield over the edge, name on one line, stamp on', bad); ok(sil.size === 25, '3 25 different outlines', String(sil.size));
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
  },
  async close(list = [[1, 'slow'], [2, 'normal']]) { // ---- 4: five ways to close ----
    for (const [sp, name] of list) for (const how of ['check', 'close', 'sea', 'swipe', 'swipe from a button', 'swipe from the shield', 'speed']) {
      await tap(`.spd[data-i="${sp}"]`); await tapArea('uppland');
      const held = await clock(), was = await S(() => __ruler.R.clock.part); await wait(100); const froze = await S(() => __ruler.R.clock.part) === was;
      if (how === 'check') { await S(() => { const a = __ruler.R.area(__ruler.S, 'uppland'); a.wait.tax = 0; __ruler.R.sheet.refresh(__ruler.S); }); await tap('.tax button:not(.in) >> nth=0'); await tap('#sheet .ok'); }
      else if (how === 'close') await tap('#sheet .x'); else if (how === 'speed') await tap('#sheet .back');
      else if (how === 'sea') { await still(); const p = (await spots()).none; if (!p) { ok(false, '4 no sea to tap'); continue; } await pg.touchscreen.tap(...p); await wait(60); }
      else await swipe(how === 'swipe' ? '#sheet h1' : how === 'swipe from a button' ? '#sheet .services button:nth-of-type(2)' : '.crest');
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
  async preview(list = [['tax', 'low', 'gotland'], ['tax', 'normal', 'dalarna'], ['tax', 'high', 'sodermanland'], ['services', 'lean', 'skane']]) { // ---- 5: the preview is what happens ----
    for (const [lever, choice, id] of list) {
      await fresh(); await rich(500);
      if (choice === 'normal') await pg.evaluate(([l, id]) => { __ruler.R.area(__ruler.S, id)[l] = l === 'tax' ? 'low' : 'lean'; }, [lever, id]);
      await jump(1); await tapArea(id);
      const snap = () => S(() => ({ coins: __ruler.S.coins, net: __ruler.R.budget.income(__ruler.S) - __ruler.R.budget.spend(__ruler.S), t: Object.fromEntries(__ruler.S.areas.map(a => [a.id, __ruler.R.target(__ruler.S, a.id)])), all: JSON.stringify(__ruler.S) }));
      const a = await snap(); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`);
      const l = await layout(), sum = await S(() => [...document.querySelectorAll('#sheet .sum span')].map(e => e.textContent)), pv = await pg.evaluate(([l, c, id]) => __ruler.R.preview(__ruler.S, id, l, c), [lever, choice, id]);
      await wait(250); await shot(`05-preview-${lever}-${choice}`); await tap('#sheet .x'); await wait(250); const b = await snap();
      await tapArea(id); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`); await tap('#sheet .ok');
      await pg.evaluate(id => { for (const p of __ruler.R.area(__ruler.S, id).projects) p.left = 0; }, id); const c = await snap(), near = await pg.evaluate(id => __ruler.R.neighbours(__ruler.S, id), id);
      const real = { cost: a.coins - c.coins, per: c.net - a.net, from: a.t[id], to: c.t[id], nb: near.map(n => [n, c.t[n] - a.t[n]]) }, [from, to] = sum[2].split('\u203a').map(s => num(s.trim()));
      ok(!l.length, `5 ${lever} ${choice}: the preview fits`, l); ok(a.all === b.all, `5 ${lever} ${choice}: closing changes nothing`);
      ok(num(sum[0]) === -real.cost + 0 && num(sum[1]) === Math.round(real.per) && from === Math.round(real.from) && to === Math.round(real.to), `5 ${lever} ${choice}: numbers on screen come true`, { sum, real });
      ok(pv.neighbours.length === near.length && pv.neighbours.every(x => Math.abs(real.nb.find(y => y[0] === x.id)[1] - x.points) < 1e-9), `5 ${lever} ${choice}: neighbour points come true`, { pv, real });
      ok(ids.filter(x => x !== id && !near.includes(x)).every(x => a.t[x] === c.t[x]), `5 ${lever} ${choice}: nothing two borders away moves`);
      if (id === 'gotland') ok(near.slice().sort().join() === 'oland,smaland', '5 Gotland reaches Öland and Småland', near);
    }
  },
  async preview2() {
    await parts.preview([['services', 'normal', 'lappland'], ['services', 'generous', 'oland'], ['project', 'small', 'narke'], ['project', 'big', 'uppland']]);
    await fresh(); await tapArea('uppland'); await tap('.tax button[data-c="low"]'); const one = await S(() => document.querySelectorAll('.row .pre').length);
    await tap('.services button[data-c="lean"]'); const two = await S(() => [...document.querySelectorAll('.row .pre')].map(b => b.dataset.c).join()); await tap('.services button[data-c="lean"]');
    ok(one === 1 && two === 'lean' && await S(() => !document.querySelector('.row .pre') && !document.querySelector('#sheet .sum').textContent && !document.querySelector('#chest .pv')), '5 one preview at a time, a second tap removes it');
  },
  async levers() { // ---- 7 of v0: cooldowns, projects, coins ----
    const cool = await S(() => __ruler.R.TUNE.cooldown); await rich(900); await tapArea('uppland'); await tap('.tax button[data-c="high"]'); await tap('#sheet .ok'); await wait(250); await tapArea('uppland');
    const locked = () => S(() => [...document.querySelectorAll('.tax button')].every(b => b.disabled) && !!document.querySelector('.tax .lev .ring'));
    const l0 = await locked(); await tap('.tax button[data-c="low"]'); const noPick = await S(() => !document.querySelector('.row .pre'));
    await jump(cool - 1); const l1 = await locked(); await jump(1); const l2 = await locked(); ok(l0 && noPick && l1 && !l2, `7 a tax change locks tax for ${cool} months, with a ring`, { l0, noPick, l1, l2 });
    const crane = c => tap(`.project button[data-c="${c}"]`), shutP = () => S(() => [...document.querySelectorAll('.project button')].every(b => b.disabled)), stands = () => S(() => document.querySelectorAll('.stands .ic').length);
    await rich(900); await crane('small'); await tap('#sheet .ok'); await wait(250); await tapArea('uppland'); const p1 = await shutP(), s1 = await stands(); await shot('06-building'); await jump(6); const p2 = await shutP(), s2 = await stands(); await rich(900); await crane('big'); await tap('#sheet .ok'); await wait(250); await tapArea('uppland'); await jump(18); const p3 = await shutP(), s3 = await stands();
    ok(p1 && !p2 && p3 && await S(() => __ruler.R.area(__ruler.S, 'uppland').projects.length) === 2, '7 one project at a time, two at most', { p1, p2, p3 }); ok(s1 === 0 && s2 === 1 && s3 === 2, '3 finished projects stand on the band', { s1, s2, s3 }); await wait(300); await shot('07-two-projects');
    await tap('#sheet .x'); await wait(250); await tapArea('narke'); await rich(40); await crane('big'); const grey = await S(() => !document.querySelector('#sheet .ok').classList.contains('go')); await tap('#sheet .ok');
    ok(grey && await S(() => document.querySelector('#chest').classList.contains('shake') && __ruler.S.coins === 40 && !__ruler.R.area(__ruler.S, 'narke').projects.length), '7 too few coins: grey check, the chest shakes, nothing is spent');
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
    const seen = new Set(); let steps = 0; await S(() => { __ruler.R.clock.MONTH[3] = 60; }); await tap('.spd[data-i="3"]');
    while (!await S(() => __ruler.S.over) && steps++ < 1200) {
      if (await S(() => __ruler.R.event.isOpen())) { await pg.waitForSelector('.ev .ok', { timeout: 8000 }); await wait(750); await tap('.ev .ok'); await wait(450); }
      if (steps % 6 === 0) { await pg.evaluate(id => __ruler.R.sheet.open(__ruler.S, id), ids[steps % 25]); await wait(20); const b = pg.locator('.row button:not([disabled]):not(.in)'), k = await b.count(); if (k) { await b.nth(steps % k).evaluate(e => e.click()); await S(() => document.querySelector('#sheet .ok').click()); } await S(() => __ruler.R.sheet.close()); }
      for (const t of await S(() => [...document.querySelectorAll('#ticker span')].map(e => e.textContent))) seen.add(t); await wait(25);
    }
    ok(await S(() => __ruler.S.over && __ruler.S.year === 1976 && __ruler.S.month === 12), '12 a whole reign, month by month', { steps }); ok(seen.size > 5 && [...seen].every(t => !/\d|\{|undefined/.test(t)), '11 ticker lines carry no numbers', [...seen]);
    await wait(200); const e1 = await S(() => [__ruler.R.clock.running(), [...document.querySelectorAll('.spd')].map(b => b.disabled)]); await wait(1300); const e2 = await S(() => [...document.querySelectorAll('.spd')].map(b => b.disabled));
    ok(!e1[0] && e1[1].every(Boolean) && !e2[0] && e2.slice(1).every(Boolean), '10 the clock stops after December 1976, only "new game" is lit', { e1, e2 }); await shot('12-end'); await tap('.spd[data-i="0"]'); await wait(200);
    const g = await S(() => ({ y: __ruler.S.year, m: __ruler.S.month, n: __ruler.S.areas.length, coins: __ruler.S.coins, run: __ruler.R.clock.running(), over: __ruler.S.over, dis: document.querySelectorAll('.spd:disabled').length })); ok(g.y === 1950 && g.m === 1 && g.n === 25 && g.coins === 120 && !g.run && !g.over && !g.dis, '10 "new game" starts again, paused', g);
    await tap('#chest'); await wait(100); ok(await S(() => document.querySelectorAll('#purse.on div').length === 4), 'the chest opens income and spending');
    await tap('#stamp'); await wait(250); await shot('13-stamp'); ok(await S(() => document.querySelectorAll('.facts li').length === __ruler.R.openFacts().length), '11 the stamp lists every open fact'); await tap('.paper .x');
    await tap('#ver'); await wait(250); await shot('14-changes'); ok(await S(() => !!document.querySelector('.news-list li')), 'the version opens what is new'); await tap('.paper .x');
    await tapArea('vastmanland'); await tap('.project button[data-c="big"]');
    const words = await S(() => { const o = [], w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT), names = __ruler.S.areas.map(a => a.name).concat(__ruler.R.MONTHS); while (w.nextNode()) { const t = w.currentNode.textContent.trim(), p = w.currentNode.parentElement; if (t && !p.closest('#ticker, script, style') && !names.includes(t) && /[a-z]/i.test(t.replace(/^b\d+$/, ''))) o.push(t); } return o.concat([...document.querySelectorAll('[title],[placeholder]')].map(e => e.outerHTML)); }); ok(!words.length, '12 no helper text anywhere', words);
  },
  };
  await parts[PART](); ok(!errs.length, 'no console errors', errs);
  await br.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
