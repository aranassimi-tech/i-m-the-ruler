// The screen, played with a thumb at 390x800. Run: NODE_PATH=$(npm root -g) node tools/test/ui.js [folder for pictures]
// Covers acceptance checks 2, 4, 5, 7, 9, 10 and 12. Uses window.__ruler to jump in time.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../../game'), SHOTS = process.argv[2], PORT = 8772;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
let fails = 0, n = 0;
const ok = (c, name, extra = '') => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); return c; };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; let f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});

(async () => {
  await new Promise(r => srv.listen(PORT, r));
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
      if (document.elementFromPoint(x, y)?.closest('#map') === null) continue;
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
  const tapArea = async id => { const p = await spots(); await pg.touchscreen.tap(...p[id].at); await wait(300); };
  const tap = async sel => { const b = await pg.locator(sel).boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(60); };
  const cdp = await cx.newCDPSession(pg);
  const swipe = async sel => { const b = await pg.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, T = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
    await T('touchStart', 0); for (let d = 10; d <= 120; d += 10) { await T('touchMove', d); await wait(12); } await T('touchEnd'); await wait(350); };
  const sheet = () => S(() => __ruler.R.sheet.area()), clock = () => S(() => ({ speed: __ruler.R.clock.speed, run: __ruler.R.clock.running() }));
  const jump = k => pg.evaluate(k => __ruler.jump(k), k), rich = c => pg.evaluate(c => { __ruler.S.coins = c; __ruler.R.sheet.refresh(__ruler.S); }, c);
  // Every visible button: big enough, inside the screen, on top, and not over another one.
  const layout = () => S(() => {
    const bad = [], vis = [...document.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
    const top = document.querySelector('.veil:last-child'), list = top ? vis.filter(b => top.contains(b)) : vis, r = list.map(b => b.getBoundingClientRect()), name = b => b.getAttribute('aria-label') || b.textContent;
    list.forEach((b, i) => {
      const q = r[i]; if (q.width < (b.id === 'ver' ? 48 : 56) || q.height < 48 - 0.01) bad.push(name(b) + ' is ' + q.width + 'x' + q.height);
      if (q.left < 0 || q.right > innerWidth || q.top < 0 || q.bottom > innerHeight) bad.push(name(b) + ' is off screen');
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || hit.closest('button') !== b) bad.push(name(b) + ' is covered');
      r.forEach((p, j) => { if (j > i && q.left < p.right - 0.5 && p.left < q.right - 0.5 && q.top < p.bottom - 0.5 && p.top < q.bottom - 0.5) bad.push(name(b) + ' overlaps ' + name(list[j])); });
      if (!name(b)) bad.push('a button without a name');
    });
    if (document.documentElement.scrollWidth > innerWidth || document.querySelector('#app').scrollWidth > innerWidth) bad.push('scrolls sideways');
    for (const e of document.querySelectorAll('#hud *, #sheet .top *, #sheet .sum span')) if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('cut off: ' + e.textContent);
    return bad;
  });

  // ---- 2: layout ----
  await fresh();
  let L = await layout(), P = await spots(); const ids = await S(() => __ruler.S.areas.map(a => a.id));
  ok(!L.length, '2 buttons fit, 56x48 or more, no overlap', L); await shot('01-start');
  ok(ids.length === 6 && ids.every(id => P[id] && P[id].w >= 48 && P[id].h >= 48 && P[id].px > 900), '2 all six areas can be hit, 48 px or more', P);
  for (const id of ids) { await tapArea(id); ok(await sheet() === id, '2 a tap opens ' + id); const l = await layout(); ok(!l.length, '2 sheet fits: ' + id, l); await tap('#sheet .x'); await wait(260); }
  await tapArea('uppsala'); await wait(200); P = await spots();
  ok(ids.every(id => P[id] && P[id].w >= 40 && P[id].h >= 40), '2 all six stay in view above the sheet', P); await shot('02-sheet');
  const mb = await S(() => [document.querySelector('#map').getBoundingClientRect().bottom, document.querySelector('#sheet').getBoundingClientRect().top]);
  ok(mb[0] <= mb[1] + 1, '2 the sheet does not cover the map', mb);

  // ---- 4: pausing and resuming ----
  await fresh();
  for (const [sp, name] of [[1, 'slow'], [2, 'normal'], [3, 'fast'], [0, 'pause']]) for (const how of ['check', 'close', 'outside', 'swipe', 'swipe from a button']) {
    await tap(`.spd[data-i="${sp}"]`); await tapArea('orebro');
    const held = await clock(), was = await S(() => __ruler.R.clock.part); await wait(120); const still = await S(() => __ruler.R.clock.part) === was;
    if (how === 'check') { await S(() => { const a = __ruler.R.area(__ruler.S, 'orebro'); a.wait.tax = 0; __ruler.R.sheet.refresh(__ruler.S); }); await tap('.tax button:not(.in) >> nth=0'); await tap('#sheet .ok'); }
    else if (how === 'close') await tap('#sheet .x');
    else if (how === 'outside') { const p = (await spots()).none; if (!p) { ok(false, '4 no free spot outside the areas'); continue; } await pg.touchscreen.tap(...p); }
    else await swipe(how === 'swipe' ? '#sheet h1' : '#sheet .services button:nth-of-type(2)');
    await wait(280); const c = await clock();
    ok(!held.run && still && await sheet() === null && c.speed === sp && c.run === sp > 0, `4 ${name}: ${how} brings it back`, { held, still, c });
  }
  await tap('.spd[data-i="2"]'); await tapArea('uppsala'); await tapArea('sodermanland');
  ok(await sheet() === 'sodermanland' && !(await clock()).run, '4 another area switches the sheet, still paused');
  await tap('.spd[data-i="3"]'); await wait(260); ok(await sheet() === null && (await clock()).run && (await clock()).speed === 3, '4 a speed button closes the sheet and runs');
  const hide = h => pg.evaluate(h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await hide(true); const off = await clock(); await hide(false); ok(!off.run && (await clock()).run, '4 a hidden tab pauses and resumes');

  // ---- 5: the preview is what happens ----
  const num = s => +s.replace('\u2212', '-').replace('\u00b1', '').replace('+', '');
  for (const [lever, choice] of [['tax', 'low'], ['tax', 'normal'], ['tax', 'high'], ['services', 'lean'], ['services', 'normal'], ['services', 'generous'], ['project', 'small'], ['project', 'big']]) {
    await fresh(); await rich(500);
    if (choice === 'normal') await pg.evaluate(l => { const a = __ruler.R.area(__ruler.S, 'sodermanland'); a[l] = l === 'tax' ? 'low' : 'lean'; }, lever);
    await jump(1); await tapArea('sodermanland');
    const snap = () => S(() => ({ coins: __ruler.S.coins, net: __ruler.R.budget.income(__ruler.S) - __ruler.R.budget.spend(__ruler.S), t: Object.fromEntries(__ruler.S.areas.map(a => [a.id, __ruler.R.target(__ruler.S, a.id)])), all: JSON.stringify(__ruler.S) }));
    const a = await snap(); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`);
    const l = await layout(), sum = await S(() => [...document.querySelectorAll('#sheet .sum span')].map(e => e.textContent)), pv = await pg.evaluate(([l, c]) => __ruler.R.preview(__ruler.S, 'sodermanland', l, c), [lever, choice]);
    await wait(250); await shot(`03-preview-${lever}-${choice}`);
    await tap('#sheet .x'); await wait(260); const b = await snap();
    await tapArea('sodermanland'); await tap(`#sheet button[data-l="${lever}"][data-c="${choice}"]`); await tap('#sheet .ok');
    await pg.evaluate(() => { for (const p of __ruler.R.area(__ruler.S, 'sodermanland').projects) p.left = 0; }); const c = await snap();
    const near = await S(() => __ruler.R.neighbours(__ruler.S, 'sodermanland'));
    const real = { cost: a.coins - c.coins, per: c.net - a.net, from: a.t.sodermanland, to: c.t.sodermanland, nb: near.map(id => [id, c.t[id] - a.t[id]]) }, [from, to] = sum[2].split('\u203a').map(s => num(s.trim()));
    ok(!l.length, `5 ${lever} ${choice}: the preview fits`, l);
    ok(a.all === b.all, `5 ${lever} ${choice}: closing changes nothing`);
    ok(num(sum[0]) === -real.cost + 0 && num(sum[1]) === Math.round(real.per) && from === Math.round(real.from) && to === Math.round(real.to), `5 ${lever} ${choice}: numbers on screen come true`, { sum, real });
    ok(pv.neighbours.length === near.length && pv.neighbours.every(x => Math.abs(real.nb.find(y => y[0] === x.id)[1] - x.points) < 1e-9), `5 ${lever} ${choice}: neighbour points come true`, { pv, real });
    ok(Object.keys(a.t).filter(id => id !== 'sodermanland' && !near.includes(id)).every(id => a.t[id] === c.t[id]), `6 ${lever} ${choice}: nothing two borders away moves`);
  }
  await fresh(); await tapArea('uppsala'); await tap('.tax button[data-c="low"]'); const one = await S(() => document.querySelectorAll('.row .pre').length);
  await tap('.services button[data-c="lean"]'); const two = await S(() => [...document.querySelectorAll('.row .pre')].map(b => b.dataset.c).join()); await tap('.services button[data-c="lean"]');
  ok(one === 1 && two === 'lean' && await S(() => !document.querySelector('.row .pre') && !document.querySelector('#sheet .sum').textContent && !document.querySelector('#chest .pv')), '5 one preview at a time, a second tap removes it');

  // ---- 7: cooldowns, projects, coins ----
  await fresh(); await rich(900); await tapArea('uppsala'); await tap('.tax button[data-c="high"]'); await tap('#sheet .ok'); await tapArea('uppsala');
  const locked = () => S(() => [...document.querySelectorAll('.tax button')].every(b => b.disabled) && !!document.querySelector('.tax .lev .ring'));
  const l0 = await locked(); await tap('.tax button[data-c="low"]'); const noPick = await S(() => !document.querySelector('.row .pre'));
  await jump(5); const l5 = await locked(); await jump(1); const l6 = await locked(); ok(l0 && noPick && l5 && !l6, '7 a tax change locks tax for 6 months, with a ring', { l0, noPick, l5, l6 });
  const crane = c => tap(`.project button[data-c="${c}"]`), shutP = () => S(() => [...document.querySelectorAll('.project button')].every(b => b.disabled));
  await crane('small'); await tap('#sheet .ok'); await tapArea('uppsala'); const p1 = await shutP(); await shot('04-building'); await jump(6); const p2 = await shutP(); await crane('big'); await tap('#sheet .ok'); await tapArea('uppsala'); await jump(18); const p3 = await shutP();
  ok(p1 && !p2 && p3 && await S(() => __ruler.R.area(__ruler.S, 'uppsala').projects.length) === 2, '7 one project at a time, two at most', { p1, p2, p3 }); await shot('05-full');
  await tapArea('orebro'); await rich(40); await crane('big'); const grey = await S(() => !document.querySelector('#sheet .ok').classList.contains('go')); await tap('#sheet .ok');
  ok(grey && await S(() => document.querySelector('#chest').classList.contains('shake') && __ruler.S.coins === 40 && !__ruler.R.area(__ruler.S, 'orebro').projects.length), '7 too few coins: grey check, the chest shakes, nothing is spent'); await shot('06-poor');

  // ---- 9: January 1968 ----
  for (const sp of [2, 3]) {
    await fresh(); await pg.evaluate(() => __ruler.to(1967, 12)); await tap(`.spd[data-i="${sp}"]`);
    await S(() => { __ruler.R.clock.part = 0.99; }); await pg.waitForFunction(() => __ruler.R.event.isOpen(), null, { timeout: 5000 });
    const run = (await clock()).run; await wait(1100); if (sp === 2) await shot('07-merge'); await pg.waitForSelector('.ev .ok', { timeout: 8000 }); await wait(400);
    const e = await S(() => ({ y: __ruler.S.year, m: __ruler.S.month, ids: __ruler.S.areas.map(a => a.id), cards: document.querySelectorAll('.ev').length, time: document.querySelector('.ev time').textContent, head: document.querySelector('.ev h1').textContent, stamp: !!document.querySelector('.ev .unchecked'), open: __ruler.R.openFacts().some(f => f.id === 'merge-1968'), coins: __ruler.S.coins }));
    ok(!run && e.y === 1968 && e.m === 1 && e.ids.length === 5 && !e.ids.includes('stockholm-city') && e.cards === 1 && e.time === '1 January 1968' && e.head && Number.isFinite(e.coins), '9 the merge: held clock, one card, one area less, speed ' + sp, e);
    ok(e.stamp === e.open, '9 the red stamp follows the fact'); const l = await layout(); ok(!l.length, '9 the card fits', l); if (sp === 2) await shot('08-event');
    await tap('.ev .src'); await wait(250); ok(await S(() => !!document.querySelector('.paper')), '9 the source opens'); if (sp === 2) await shot('09-source'); await tap('.paper .x'); await wait(100);
    ok(!(await clock()).run, '9 still held after the source closes'); await wait(750); await tap('.ev .ok'); await wait(150); const c = await clock(); ok(c.run && c.speed === sp, '9 the clock is back at its speed', c);
    await pg.evaluate(() => __ruler.jump(14)); ok(!await S(() => __ruler.R.event.isOpen()), '9 it comes only once');
    if (sp === 2) { await wait(200); P = await spots(); ok(!P['stockholm-city'] && P['stockholm-county'], '9 the City is gone from the map'); await tapArea('stockholm-county'); ok(await sheet() === 'stockholm-county', '9 the joined area opens'); await shot('10-after'); }
  }
  for (const id of ['stockholm-city', 'stockholm-county']) {
    await fresh(); await pg.evaluate(() => __ruler.to(1967, 12)); await tapArea(id); await jump(1); await pg.waitForSelector('.ev .ok', { timeout: 8000 });
    ok(await sheet() === (id === 'stockholm-city' ? null : id), '9 an open sheet on ' + id + ' survives'); await wait(750); await tap('.ev .ok');
  }

  // ---- 12: a full reign, driven by the real loop with short months ----
  await fresh(); const seen = new Set(); let steps = 0;
  await S(() => { __ruler.R.clock.MONTH[3] = 60; }); await tap('.spd[data-i="3"]');
  while (!await S(() => __ruler.S.over) && steps++ < 900) {
    if (await S(() => __ruler.R.event.isOpen())) { await pg.waitForSelector('.ev .ok', { timeout: 8000 }); await wait(750); await tap('.ev .ok'); }
    if (steps % 6 === 0) { const list = await S(() => __ruler.S.areas.map(a => a.id)); await pg.evaluate(id => __ruler.R.sheet.open(__ruler.S, id), list[steps % list.length]); await wait(20);
      const b = pg.locator('.row button:not([disabled]):not(.in)'), k = await b.count(); if (k) { const h = await b.nth(steps % k).boundingBox(); if (h) { await pg.touchscreen.tap(h.x + 20, h.y + 20); await tap('#sheet .ok'); } } await S(() => __ruler.R.sheet.close()); }
    for (const t of await S(() => [...document.querySelectorAll('#ticker span')].map(e => e.textContent))) seen.add(t); await wait(25);
  }
  ok(steps < 900 && await S(() => __ruler.S.year === 1976 && __ruler.S.month === 12), '12 a whole reign, month by month');
  ok(seen.size > 5 && [...seen].every(t => !/\d|\{|undefined/.test(t)), '11 ticker lines carry no numbers', [...seen].filter(t => /\d|\{|undefined/.test(t)));

  // ---- 10: the end and a new game ----
  await wait(200); await shot('11-end'); const e1 = await S(() => [__ruler.S.year, __ruler.S.month, __ruler.R.clock.running(), [...document.querySelectorAll('.spd')].map(b => b.disabled)]);
  await wait(1300); const e2 = await S(() => [...document.querySelectorAll('.spd')].map(b => b.disabled));
  ok(e1[0] === 1976 && e1[1] === 12 && !e1[2] && e1[3].every(Boolean) && !e2[0] && e2.slice(1).every(Boolean), '10 the clock stops after December 1976, only "new game" is lit', { e1, e2 });
  const lEnd = await layout(); ok(!lEnd.length, '10 the end fits', lEnd); await shot('12-new-game'); await tap('.spd[data-i="0"]'); await wait(200);
  const g = await S(() => ({ y: __ruler.S.year, m: __ruler.S.month, n: __ruler.S.areas.length, coins: __ruler.S.coins, run: __ruler.R.clock.running(), over: __ruler.S.over, dis: document.querySelectorAll('.spd:disabled').length }));
  ok(g.y === 1950 && g.m === 1 && g.n === 6 && g.coins === 120 && !g.run && !g.over && !g.dis, '10 "new game" starts again, paused', g);
  P = await spots(); ok(!!P['stockholm-city'], '10 the City is back');

  // ---- papers, the purse, words ----
  await tap('#chest'); await wait(100); await shot('13-purse'); ok(await S(() => document.querySelectorAll('#purse.on div').length === 4), 'the chest opens income and spending');
  await tap('#stamp'); await wait(250); await shot('14-stamp'); ok(await S(() => document.querySelectorAll('.facts li').length === __ruler.R.openFacts().length), '11 the stamp lists every open fact'); await tap('.paper .x');
  await tap('#ver'); await wait(250); await shot('15-changes'); ok(await S(() => !!document.querySelector('.news-list li')), 'the version opens what is new'); await tap('.paper .x');
  await tapArea('vastmanland'); await tap('.project button[data-c="big"]');
  const words = await S(() => { const o = [], w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT), names = __ruler.S.areas.map(a => a.name).concat(__ruler.R.MONTHS); while (w.nextNode()) { const t = w.currentNode.textContent.trim(), p = w.currentNode.parentElement; if (t && !p.closest('#ticker, script, style') && !names.includes(t) && /[a-z]/i.test(t.replace(/^b\d+$/, ''))) o.push(t); } return o.concat([...document.querySelectorAll('[title],[placeholder]')].map(e => e.outerHTML)); });
  ok(!words.length, '12 no helper text anywhere', words); ok(!errs.length, '12 no console errors', errs);
  await br.close(); srv.close(); console.log(fails ? `${fails} of ${n} failed` : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
