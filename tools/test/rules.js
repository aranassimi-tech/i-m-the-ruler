// The rules side of the acceptance checks 3 and 5-10 in docs/v0-spec.md. Run: node tools/test/rules.js
'use strict';
const R = require('../load.js')(), T = R.TUNE, P = R.packs.sweden, E = P.eras.folkhemmet;
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAILED: ' + what); } };
const near = (a, b) => Math.abs(a - b) < 1e-9, copy = x => JSON.parse(JSON.stringify(x));
const game = () => R.newGame(P, 'folkhemmet'), run = (S, m) => { const ev = []; while (m--) ev.push(...R.tick(S)); return ev; };
const CHOICES = [['tax', 'low'], ['tax', 'normal'], ['tax', 'high'], ['services', 'lean'], ['services', 'normal'], ['services', 'generous'], ['project', 'small'], ['project', 'big']];
const targets = S => Object.fromEntries(S.areas.map(a => [a.id, R.target(S, a.id)]));
const other = { tax: 'high', services: 'lean' };
const check = (no, f) => { const b = bad; f(); console.log((bad > b ? 'FAIL ' : 'ok   ') + no); };

check('new game', () => {
  const S = game();
  ok(S.year === E.start.year && S.month === E.start.month && S.coins === T.startCoins && !S.over, 'start');
  ok(S.areas.length === E.areas.length && S.links.length === E.links.length, 'areas and links');
  ok(near(S.areas.reduce((s, a) => s + a.weight, 0), 6), 'weights add up to 6');
  ok(S.areas.every(a => a.size === 100 && a.tax === 'normal' && a.services === 'normal' && a.name), 'areas start equal');
  ok(S.areas.every(a => R.target(S, a.id) === 100), 'all targets 100');
});

check('3 clock: 10 months at each speed', () => {
  const C = R.clock;
  for (const [sp, sec] of [['slow', 240], ['normal', 120], ['fast', 40]]) for (const step of [1000 / 60, 1000 / 23]) {
    C.reset(); C.set(sp); let ms = 0, m = 0;
    while (m < 10) { m += C.frame(step); ms += step; }
    ok(Math.abs(ms / 1000 - sec) < 0.1, sp + ' took ' + ms / 1000);
  }
  C.reset(); ok(C.frame(1e6) === 0, 'opens paused');
  C.set(3); ok(C.frame(9000) === 1 && C.frame(1) === 1 && C.frame(1) === 0, 'one step a frame, the rest carries over');
  C.reset(); C.set(1); C.frame(12000); C.set(2); ok(C.frame(5999) === 0 && C.frame(2) === 1, 'a speed change keeps the part of the month');
  C.reset(); C.set(2); C.hold('sheet'); C.hold('hidden'); C.hold('sheet'); C.frame(1e5); ok(C.part === 0, 'held');
  C.release('hidden'); ok(!C.running(), 'still held by the sheet'); C.release('sheet'); ok(C.running() && C.speed === 2, 'back at the earlier speed');
  C.set(0); C.hold(); C.release(); ok(!C.running(), 'paused by hand stays paused');
  C.set(1); C.hold(); C.set(3); ok(!C.running(), 'a speed picked while held waits'); C.release(); ok(C.running() && C.speed === 3, 'and is used after'); C.reset();
});

check('5 preview equals what happens', () => {
  for (const { id } of E.areas) for (const [lever, choice] of CHOICES) for (const busy of [false, true]) {
    const S = game(), what = [id, lever, choice, busy].join(' ');
    if (busy) { // a lived-in game: uneven weights, other levers pulled, one project standing
      S.areas.forEach((a, i) => { a.weight = 0.5 + i * 0.2; });
      S.coins = 900; R.pull(S, id, 'project', 'small'); R.pull(S, R.neighbours(S, id)[0], 'tax', 'low'); R.pull(S, id, 'services', 'generous'); run(S, 9); S.coins = 900;
    }
    if (lever !== 'project' && S.areas.find(a => a.id === id)[lever] === choice) { R.pull(S, id, lever, other[lever]); run(S, T.cooldown); }
    const was = JSON.stringify(S), p = R.preview(S, id, lever, choice);
    ok(JSON.stringify(S) === was, what + ': preview changes nothing');
    const t0 = targets(S), net = R.budget.net(S), coins = S.coins;
    const r = R.pull(S, id, lever, choice);
    if (!r.ok) { ok(r.why === 'coins', what + ': refused, ' + r.why); S.coins = 900; ok(R.pull(S, id, lever, choice).ok, what); }
    else ok(coins - S.coins === p.cost, what + ': price');
    ok(r.ok || p.cost > coins, what + ': price above the chest'); ok(near(S.net - net, p.perMonth), what + ': coins a month');
    if (lever === 'project') { ok(p.months === T.project[choice].build, what + ': months'); ok(near(R.target(S, id), t0[id]), what + ': nothing before it is built');
      const a = R.area(S, id), old = a.projects[0]; if (a.projects.length > 1) old.life = 99; // keep the older one standing
      const ev = run(S, p.months); ok(ev.filter(e => e.type === 'project-done' && e.area === id).length === 1, what + ': done'); }
    ok(near(p.own.from, t0[id]) && near(p.own.to, R.target(S, id)), what + ': target');
    ok(p.neighbours.length === R.neighbours(S, id).length, what + ': all neighbours');
    for (const b of p.neighbours) ok(near(b.points, R.target(S, b.id) - t0[b.id]), what + ': points for ' + b.id);
  }
  const S = game(); ok(R.preview(S, 'nowhere', 'tax', 'low') === null && R.preview(S, 'uppsala', 'tax', 'toString') === null, 'unknown: null');
});

check('6 same neighbour points everywhere, one border only', () => {
  for (const [lever, choice] of CHOICES) for (const { id } of E.areas) {
    const S = game(), want = T[lever][choice].nb, near1 = R.neighbours(S, id); S.coins = 900;
    if (!R.pull(S, id, lever, choice).ok) continue;
    if (lever === 'project') run(S, T.project[choice].build);
    for (const a of S.areas) if (a.id !== id) ok(R.target(S, a.id) === 100 + (near1.includes(a.id) ? want : 0), [lever, choice, id, a.id].join(' '));
  }
});

check('7 cooldowns, projects, coins', () => {
  const S = game(), id = 'uppsala', a = R.area(S, id);
  const refuse = (l, c, why) => { const was = JSON.stringify(S), r = R.pull(S, id, l, c); ok(!r.ok && r.why === why && JSON.stringify(S) === was, `${l} ${c} should be refused (${why}), got ${r.why}`); };
  refuse('tax', 'normal', 'same'); refuse('project', 'big', 'coins');
  ok(R.pull(S, id, 'tax', 'low').ok && R.can(S, id, 'services', 'lean').ok, 'levers cool down apart'); ok(R.can(S, 'orebro', 'tax', 'low').ok, 'areas cool down apart');
  for (let i = 0; i < T.cooldown; i++) { refuse('tax', 'high', 'wait'); R.tick(S); }
  ok(R.can(S, id, 'tax', 'high').ok, 'open again after 6 months');
  S.coins = 900; ok(R.pull(S, id, 'project', 'small').events[0].type === 'project-start', 'start'); refuse('project', 'small', 'building');
  run(S, 6); ok(a.projects[0].left === 0, 'built in 6'); S.coins = 900; ok(R.pull(S, id, 'project', 'big').ok, 'a second one'); run(S, 18);
  refuse('project', 'small', 'slots'); ok(R.target(S, id) === 100 + 10 + 6 + 16, 'both count');
  const G = game(); R.pull(G, id, 'project', 'small'); run(G, 6); let m = 0; while (R.target(G, id) > 100) { m++; R.tick(G); }
  ok(m === T.projectLasts && !R.area(G, id).projects.length, 'lasts 60 months, was ' + m);
  G.coins = 59.9; ok(R.can(G, id, 'project', 'small').why === 'coins', 'almost enough is not enough'); G.coins = 60; ok(R.can(G, id, 'project', 'small').ok, 'exactly enough is');
});

check('8 the empty chest', () => {
  const S = game(), order = ['lean', 'normal', 'generous']; let cuts = 0, zero = false, back = 0;
  for (let i = 0; i < 324; i++) {
    for (const a of S.areas) { R.pull(S, a.id, 'tax', 'low'); R.pull(S, a.id, 'services', 'generous'); }
    const was = S.areas.map(a => [a.id, a.services]), coins = S.coins, ev = R.tick(S), cut = was.filter(([id, s]) => R.area(S, id) && order.indexOf(R.area(S, id).services) < order.indexOf(s));
    ok(S.coins >= 0, 'never below 0'); if (S.coins < 30) zero = true;
    ok(!!cut.length === ev.some(e => e.type === 'chest-empty'), 'the rule says so');
    if (cut.length) {
      cuts++; ok(S.net >= T.rescueNet || ev.some(e => e.type === 'change') || S.areas.every(a => a.services === 'lean'), 'earns 6 again'); if (S.coins > coins) back++;
      for (const [id] of cut) ok(R.area(S, id).wait.services === T.rescueLock && R.can(S, id, 'services', 'generous').why === 'wait', 'locked for 12');
      if (cuts === 1) { const G = copy(S), id = cut[0][0]; run(G, 11); ok(R.can(G, id, 'services', 'generous').why === 'wait', 'still locked at 11'); R.tick(G); ok(R.can(G, id, 'services', 'generous').ok, 'open at 12'); ok(G.coins > S.coins, 'money comes back'); }
    }
  }
  ok(cuts > 1 && zero && back === cuts, `cuts ${cuts}, back ${back}`);
});

check('9 January 1968', () => {
  const S = game(), city = R.area(S, 'stockholm-city'), k = R.area(S, 'stockholm-county'); city.weight = 1.5; k.weight = 0.5; S.coins = 900;
  let ev = run(S, 190); ok(!ev.some(e => e.type === 'change'), 'nothing before'); S.coins = 900;
  R.pull(S, city.id, 'project', 'big'); R.pull(S, k.id, 'project', 'small'); R.pull(S, city.id, 'services', 'generous'); run(S, 19); S.coins = 900; R.pull(S, city.id, 'project', 'small');
  R.pull(S, k.id, 'tax', 'low'); ev = run(S, 6); ok(S.year === 1967 && S.month === 12 && S.areas.length === 6, 'still six in December 1967');
  // the same month without the merge, to compare
  const G = copy(S), real = R.applyChanges; R.applyChanges = () => []; R.tick(G); R.applyChanges = real;
  const people = X => X.areas.reduce((s, a) => s + a.size * a.weight, 0);
  ev = R.tick(S); const c = ev.filter(e => e.type === 'change');
  ok(S.year === 1968 && S.month === 1 && c.length === 1 && c[0].fact === 'merge-1968' && c[0].change === E.changes[0], 'the event');
  ok(S.areas.length === 5 && !R.area(S, 'stockholm-city') && !S.links.flat().includes('stockholm-city') && S.links.length === E.links.length - 1, 'one area, no loose links');
  ok(near(people(S), people(G)) && near(k.weight, 2), 'size is the weighted average, weights add up'); ok(near(S.coins, G.coins), 'coins stay');
  ok(k.tax === 'low' && k.services === 'normal' && near(k.wait.tax, R.area(G, k.id).wait.tax), 'the County keeps its levers');
  ok(k.projects.length === 2 && k.projects[0].kind === 'big' && k.projects[1].kind === 'small' && k.projects[1].life === T.projectLasts - 1, 'two projects stay, biggest first, then newest: ' + JSON.stringify(k.projects));
  ok(k.history.length === T.history && near(k.history.at(-1), k.size), 'the graph ends at the new size');
  ok(R.preview(S, 'stockholm-city', 'tax', 'low') === null && R.can(S, 'stockholm-city', 'tax', 'low').why === 'unknown', 'the City is gone, nothing breaks');
  ok(!R.applyChanges(S).length && !run(S, 200).some(e => e.type === 'change'), 'only once');
});

check('10 the end', () => {
  const S = game(), ev = run(S, 323); ok(!S.over && S.year === 1976 && S.month === 12, 'December 1976'); R.tick(S);
  ok(S.over && S.year === 1976 && S.month === 12, 'over after it'); const was = JSON.stringify(S);
  ok(!run(S, 5).length && !R.pull(S, 'uppsala', 'tax', 'low').ok && JSON.stringify(S) === was, 'nothing moves after the end');
  const N = game(); ok(N.year === 1950 && N.areas.length === 6 && !R.tick(N).some(e => e.type === 'change'), 'a new game starts clean');
});

check('events and history', () => {
  const types = new Set(['project-start', 'project-done', 'project-worn', 'grow', 'shrink', 'ripple', 'chest-low', 'chest-empty', 'chest-full', 'idle', 'change']);
  for (const [l, c] of CHOICES) if (l !== 'project') types.add(l + '-' + c);
  let s = 7; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, seen = new Set();
  for (let g = 0; g < 40; g++) {
    const S = game();
    while (!S.over) {
      const [l, c] = CHOICES[Math.floor(r() * 8)], a = S.areas[Math.floor(r() * S.areas.length)], ev = g ? R.pull(S, a.id, l, c).events : [];
      ev.push(...R.tick(S));
      for (const e of ev) { seen.add(e.type); ok(types.has(e.type), 'type ' + e.type); ok(!e.area || E.areas.some(x => x.id === e.area), 'area'); }
      for (const x of S.areas) ok(x.history.length <= T.history && x.size >= 53 && x.size <= 205, 'size ' + x.size);
      ok(S.areas.every(x => near(x.size, x.history.at(-1))), 'history ends at the size');
    }
  }
  const missing = [...types].filter(t => !seen.has(t)); ok(missing.every(t => t === 'chest-empty'), 'never seen: ' + missing);
  if (R.lines) for (const t of types) ok(t === 'change' || R.lines[t], 'no lines for ' + t);
  const S = game(); for (const id of ['stockholm-county', 'sodermanland', 'orebro']) { S.coins = 900; R.pull(S, id, 'services', 'generous'); }
  const rip = run(S, 60).filter(e => e.type === 'ripple'); ok(rip.length && new Set(rip.map(e => e.area)).size === rip.length, 'ripple once an area');
});

check('dated links, names and people figures (made-up land)', () => {
  const old = R.value, people = { 'p-aa': 100, 'p-bb': 200, 'p-cc': 300 };
  R.value = id => people[id] ?? { placeholder: true, weight: 1 };
  const S = R.newGame(require('./fixtures/dates.js'), 'test'); ok(S.areas.map(a => +a.weight.toFixed(3)).join() === '0.5,1,1.5', 'weight is people over the average');
  R.value = id => id === 'p-aa' ? 100 : { placeholder: true, weight: 1 }; ok(R.newGame('testland').areas.every(a => a.weight === 1), 'one unchecked figure: no real figure is used');
  R.value = old; delete R.packs.testland; R.packs.testland = require('./fixtures/dates.js');
  ok(S.links.join('|') === 'aa,bb', 'start links'); run(S, 12); ok(S.links.join('|') === 'aa,bb|bb,cc', 'a link comes'); run(S, 2); ok(S.links.join('|') === 'bb,cc', 'a link goes');
  run(S, 2); ok(S.areas.length === 2 && R.area(S, 'bb').name === 'bc' && !S.links.length, 'merge with a new name'); run(S, 99); ok(S.over && S.year === 3 && S.month === 6, 'its own end');
});

console.log(bad ? `${bad} of ${n} FAILED` : `${n} checks`);
if (bad) process.exit(1);
console.log('all passed');
