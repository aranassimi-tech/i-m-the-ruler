// The rules side of the acceptance checks 3 and 5-10 in docs/v0-spec.md, 1, 5, 6, 7 of step 1 and 2, 3, 4 of step 2 in docs/v02-spec.md. Run: node tools/test/rules.js
'use strict';
const R = require('../load.js')(), T = R.TUNE, P = R.packs.sweden, E = P.eras.folkhemmet;
let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAILED: ' + what); } };
const near = (a, b) => Math.abs(a - b) < 1e-9, copy = x => JSON.parse(JSON.stringify(x));
const game = (seed = 1) => R.newGame(P, 'folkhemmet', seed), run = (S, m) => { const ev = []; while (m--) ev.push(...R.tick(S)); return ev; };
const CHOICES = [['tax', 'low'], ['tax', 'normal'], ['tax', 'high'], ['services', 'lean'], ['services', 'normal'], ['services', 'generous'], ['project', 'small'], ['project', 'big']];
const noAsks = f => () => { const m = T.ask.max; T.ask.max = 0; f(); T.ask.max = m; }; // for checks that look at one lever alone
const finish = (S, id) => { const p = R.area(S, id).projects.at(-1); p.left = 0; }; // the crane leaves at once
const targets = S => Object.fromEntries(S.areas.map(a => [a.id, R.target(S, a.id)]));
const other = { tax: 'high', services: 'lean' };
const check = (no, f) => { const b = bad; f(); console.log((bad > b ? 'FAIL ' : 'ok   ') + no); };

check('new game', () => {
  const S = game();
  ok(S.year === E.start.year && S.month === E.start.month && S.coins === T.startCoins && !S.over, 'start');
  ok(S.areas.length === E.areas.length && S.links.length === E.links.length, 'areas and links');
  ok(S.areas.length === 25 && S.links.length === 46 && E.links.filter(l => l.sea).length === 3, '25 landskap, 46 links, 3 over the sea');
  ok(near(S.areas.reduce((s, a) => s + a.weight, 0), 25), 'weights add up to 25'); ok(near(S.net, 2), 'two coins a month at the start');
  ok([['gotaland', 10], ['svealand', 6], ['norrland', 9]].every(([p, n]) => E.areas.filter(a => a.part === p).length === n), 'three parts');
  ok(E.areas.every(a => a.emblem && a.emblem.fact === 'emblem-' + a.id), 'every landskap has an emblem entry');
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

// Step 2's check 2: every choice in every landskap; fresh or lived-in, with and without a request, in the black, going into debt and in debt.
check('5 preview equals what happens', () => {
  let grants = 0, faces = 0;
  for (const { id } of E.areas) for (const [lever, choice] of CHOICES) for (const busy of [false, true]) for (const asked of [false, true]) for (const coins of [900, 100, -40]) {
    const S = game(), a = R.area(S, id), what = [id, lever, choice, busy ? 'busy' : 'fresh', asked ? 'asked' : '', coins].join(' ');
    if (busy) { // uneven weights, other levers pulled, one project standing, another mood
      S.areas.forEach((b, i) => { b.weight = 0.3 + i * 0.1; });
      S.coins = 900; R.pull(S, id, 'project', 'small'); R.pull(S, R.neighbours(S, id)[0], 'tax', 'low'); R.pull(S, id, 'services', 'generous'); run(S, 8); a.wait.tax = a.wait.services = 0; a.memory = -20; a.mood = 45;
    }
    if (lever !== 'project' && a[lever] === choice) { a[lever] = other[lever]; if (choice === other[lever]) a[lever] = 'normal'; }
    S.asks = asked ? [{ area: id, lever, choice, left: 5 }] : []; S.coins = coins;
    const was = JSON.stringify(S), p = R.preview(S, id, lever, choice);
    ok(JSON.stringify(S) === was, what + ': preview changes nothing');
    const t0 = targets(S), net = R.budget.net(S), r = R.pull(S, id, lever, choice);
    if (!r.ok) { ok(r.why === 'coins' && coins - p.cost < T.credit, what + ': refused, ' + r.why); continue; }
    ok(coins - S.coins === p.cost && p.cost === r.cost, what + ': price'); ok(p.granted === asked && r.events.some(e => e.type === 'ask-yes') === asked && !S.asks.length, what + ': the request'); if (asked) grants++;
    if (lever === 'project') { ok(p.months === T.project[choice].build && near(R.target(S, id), t0[id]), what + ': nothing before it is built'); finish(S, id); }
    ok(near(R.budget.net(S) - net, p.perMonth), what + ': coins a month');
    ok(near(p.own.from, t0[id]) && near(p.own.to, R.target(S, id)), what + ': target');
    ok(p.neighbours.length === R.neighbours(S, id).length, what + ': all neighbours');
    for (const b of p.neighbours) ok(near(b.points, R.target(S, b.id) - t0[b.id]), what + ': points for ' + b.id);
    ok(p.mood.from === a.mood && near(p.mood.to, R.mood.target(S, a)) && R.mood.faceAt(a, R.mood.target(S, a)).id === p.mood.face, what + ': mood and face');
    ok(near(R.mood.why(S, a).reduce((s, w) => s + w.points, T.mood.base), p.mood.to), what + ': the reasons add up');
    // and that face really comes, when nothing else happens
    if (!asked && coins === 900 && !busy) { const max = T.ask.max; T.ask.max = 0; const S2 = copy(S), keep = R.budget.settle; R.budget.settle = () => []; run(S2, 60); R.budget.settle = keep; T.ask.max = max; ok(R.area(S2, id).face === p.mood.face, what + ': the face arrives, ' + p.mood.face); if (p.mood.face !== 'calm') faces++; }
  }
  ok(grants > 500, 'requests were tried');
  { const S = game(), a = R.area(S, 'skane'); a.services = 'generous'; const p = R.preview(S, 'skane', 'project', 'small'); ok(p.mood.to === 64 && p.mood.face === 'happy', 'generous and a small project make them happy'); R.pull(S, 'skane', 'project', 'small'); finish(S, 'skane'); const m = T.ask.max; T.ask.max = 0; run(S, 24); T.ask.max = m; ok(a.face === 'happy', 'and they get there'); }
  const g = R.preview(game(), 'gotland', 'services', 'generous').neighbours; ok(g.map(x => x.id).sort().join() === 'oland,smaland' && g.every(x => x.points === 4), 'Gotland reaches Oland and Smaland');
  const F = game(), gold = R.area(F, 'gotland'); gold.weight = 0.1; ok(R.budget.price(F, 'gotland', 'big') === 75, 'price floor at half'); gold.weight = 2; ok(R.budget.price(F, 'gotland', 'big') === 300, 'above it the price follows the weight');
  const S = game(); ok(R.preview(S, 'nowhere', 'tax', 'low') === null && R.preview(S, 'uppland', 'tax', 'toString') === null, 'unknown: null');
});

check('6 same neighbour points everywhere, one border only', () => {
  for (const [lever, choice] of CHOICES) for (const { id } of E.areas) {
    const S = game(), want = T[lever][choice].nb, near1 = R.neighbours(S, id); S.coins = 900;
    if (!R.pull(S, id, lever, choice).ok) continue;
    if (lever === 'project') finish(S, id);
    for (const a of S.areas) if (a.id !== id) ok(R.target(S, a.id) === 100 + (near1.includes(a.id) ? want : 0), [lever, choice, id, a.id].join(' '));
  }
});

check('7 cooldowns, projects, coins', noAsks(() => {
  const S = game(), id = 'uppland', a = R.area(S, id);
  const refuse = (l, c, why) => { const was = JSON.stringify(S), r = R.pull(S, id, l, c); ok(!r.ok && r.why === why && JSON.stringify(S) === was, `${l} ${c} should be refused (${why}), got ${r.why}`); };
  refuse('tax', 'normal', 'same'); S.coins = -51; refuse('project', 'big', 'coins'); S.coins = 120;
  ok(R.pull(S, id, 'tax', 'low').ok && R.can(S, id, 'services', 'lean').ok, 'levers cool down apart'); ok(R.can(S, 'skane', 'tax', 'low').ok, 'areas cool down apart');
  for (let i = 0; i < T.cooldown; i++) { refuse('tax', 'high', 'wait'); R.tick(S); }
  ok(R.can(S, id, 'tax', 'high').ok, 'open again after the cooldown');
  S.coins = 900; ok(R.pull(S, id, 'project', 'small').events[0].type === 'project-start', 'start'); refuse('project', 'small', 'building');
  run(S, 6); ok(a.projects[0].left === 0, 'built in 6'); S.coins = 900; ok(R.pull(S, id, 'project', 'big').ok, 'a second one'); run(S, 18);
  refuse('project', 'small', 'slots'); ok(R.target(S, id) === 100 + 10 + 6 + 16 + R.mood.face(a).grow, 'both count');
  const G = game(); R.pull(G, id, 'project', 'small'); run(G, 6); let m = 0; while (R.target(G, id) > 100) { m++; R.tick(G); }
  ok(m === T.projectLasts && !R.area(G, id).projects.length, 'lasts 120 months, was ' + m);
  G.coins = -140.1; ok(R.can(G, id, 'project', 'small').why === 'coins', 'a hair past the line of the bank'); G.coins = -140; ok(R.can(G, id, 'project', 'small').ok, 'exactly on it');
}));

// Step 2's check 3
check('8 debt: nothing is cut for you, and the line of the bank', () => {
  const S = game(), id = 'narke', a = R.area(S, id), can = (l, c) => R.can(S, id, l, c).ok;
  for (const b of S.areas) { R.pull(S, b.id, 'tax', 'low'); R.pull(S, b.id, 'services', 'generous'); }
  const ev = run(S, 100); ok(S.coins < T.credit && S.areas.every(b => b.services === 'generous' && b.tax === 'low'), 'services stay as you set them: ' + S.coins);
  ok(ev.filter(e => e.type === 'debt-start').length === 1 && !ev.some(e => e.type === 'debt-out'), 'debt starts once');
  a.projects = []; a.wait.tax = a.wait.services = 0; a.tax = a.services = 'normal';
  S.coins = -201; ok(can('tax', 'high') && can('services', 'lean') && !can('tax', 'low') && !can('services', 'generous') && !can('project', 'small') && !can('project', 'big'), 'at -201 only earning levers');
  const r = R.pull(S, id, 'tax', 'low'); ok(!r.ok && r.why === 'coins' && r.events[0].type === 'bank-no', 'the bank says no');
  a.tax = 'low'; ok(can('tax', 'normal') && can('tax', 'high'), 'at -201 up from low'); a.tax = 'high'; ok(!can('tax', 'normal'), 'at -201 not down from high'); a.tax = 'normal';
  S.coins = -199; ok(can('tax', 'high') && can('services', 'lean') && can('tax', 'low') && can('services', 'generous') && !can('project', 'small'), 'at -199 tax and services all do');
  S.coins = -140; ok(can('project', 'small') && !can('project', 'big'), 'a project down to -200'); S.coins = -50; ok(can('project', 'big'), 'a big one too'); S.coins = -50.5; ok(!can('project', 'big'), 'and no further');
  const at = (coins, state = 98) => { const G = game(); G.coins = coins; G.state = state; return [R.budget.interest(G), R.budget.stateStep(G)]; };
  ok(at(100)[0] === 0 && near(at(-100)[0], 1.5) && at(-5000)[0] === 10, 'interest, ten at most');
  ok(near(at(0)[1], 0.5) && near(at(320)[1], 2.5) && at(-1)[1] === 0 && at(-200)[1] === 0 && at(-201)[1] === -6 && at(-201, 72)[1] === -2 && at(-201, 70)[1] === 0, 'the step of the state in January');
  const J = game(); J.year = 1951; J.month = 12; J.coins = 498; R.tick(J); ok(near(J.state, 98.5 + (J.coins - 200) / 60) && J.month === 1, 'January does it'); R.tick(J); const st = J.state; run(J, 10); ok(J.state === st, 'and only January');
  const U = game(); U.areas[0].projects = [{ kind: 'small', left: 0, life: 50 }, { kind: 'big', left: 3, life: 120 }]; ok(near(R.budget.net(game()) - R.budget.net(U), 0.4), 'upkeep for what stands'); U.areas[0].projects[1].left = 0; U.areas[0].weight = 0.1; ok(near(R.budget.upkeep(U.areas[0]), 0.7), 'half at least');
  const B = game(); B.coins = 1; B.state = 105; const e1 = run(B, 1); ok(B.coins < 0 && e1.some(e => e.type === 'debt-start'), 'into debt'); B.state = 80; ok(run(B, 2).some(e => e.type === 'debt-out') && B.coins >= 0, 'and out');
});

check('moods and faces', noAsks(() => {
  const S = game(), a = R.area(S, 'skane'); a.tax = 'high'; run(S, 120); ok(a.face === 'calm', 'high tax alone stays calm'); a.services = 'lean'; const ev = run(S, 40); ok(a.face === 'grumpy' && ev.filter(e => e.type === 'mood-down' && e.area === 'skane').length === 1, 'two hard things do not');
  ok(near(R.target(S, 'skane'), 100 - 12 - 14 - 6), 'a grumpy one grows less'); const t = R.budget.taxOf(a); a.face = 'calm'; ok(near(t, R.budget.taxOf(a) * 0.85), 'and pays less');
  const at = (face, mood) => R.mood.faceAt({ face }, mood).id, k = T.mood.sticky;
  for (const [lo, hi, line] of [['sulk', 'grumpy', 20], ['grumpy', 'calm', 34], ['calm', 'happy', 62]]) ok(at(lo, line + k - 0.01) === lo && at(lo, line + k) === hi && at(hi, line - k) === hi && at(hi, line - k - 0.01) === lo, 'no flicker at ' + line);
  ok(at('happy', 5) === 'sulk' && at('sulk', 90) === 'happy', 'more than one step at once'); a.memory = 16; const S2 = { ...S, areas: [a] }; for (let i = 0; i < 17; i++) R.mood.tick(S2); ok(Math.abs(a.memory - 8) < 0.1, 'memory is half gone after 17 months');
}));

check('requests and streak', () => {
  let seen = 0, worst = 0;
  for (let g = 1; g <= 12; g++) {
    const S = game(g), last = {}; let when = 0, m = 0;
    while (!S.over) {
      const before = S.asks.map(q => q.area), ev = R.tick(S); m++;
      ok(S.asks.length <= T.ask.max, 'three at most'); worst = Math.max(worst, S.asks.length);
      for (const e of ev) {
        if (e.type === 'ask-no') { ok(before.includes(e.area) && m - last[e.area] === T.ask.open, 'waits 12 months'); ok(R.area(S, e.area).memory < 0, 'and is remembered'); }
        if (e.type !== 'ask') continue;
        const q = R.asks.at(S, e.area); seen++; ok(q.left === T.ask.open && !['same', 'wait', 'building', 'slots'].includes(R.can(S, q.area, q.lever, q.choice).why), 'never something it cannot get');
        ok(!when || m - when >= T.ask.gap[0], '3 months between two'); ok(last[e.area] === undefined || m - last[e.area] >= T.ask.rest, 'not twice in 24 months'); when = m; last[e.area] = m;
      }
      if (g % 3 === 0 && S.asks.length && m % 7 === 0) { const q = S.asks[0]; S.coins = 500; const a = R.area(S, q.area), mem = a.memory, n = S.asks.length; if (R.pull(S, q.area, q.lever, q.choice).ok) ok(S.asks.length === n - 1 && near(a.memory, mem + 16) && S.streak > 0, 'granted'); }
    }
  }
  ok(seen > 12 * 50 && worst === 3, `requests: ${seen}, at once: ${worst}`);
  const G = (lever, choice, l, c) => { const S = game(); S.asks = [{ area: 'narke', lever, choice, left: 5 }]; return R.asks.granted(S, 'narke', l, c); };
  ok(G('tax', 'normal', 'tax', 'low') && G('services', 'normal', 'services', 'generous') && G('project', 'small', 'project', 'big') && !G('project', 'big', 'project', 'small') && !G('tax', 'low', 'tax', 'normal') && !G('tax', 'normal', 'services', 'generous'), 'that or better grants it');
  const S = game(); S.nextAsk = 1e9; S.coins = 900; const pull = (id, l, c) => R.pull(S, id, l, c).events.map(e => e.type).join();
  pull('narke', 'tax', 'low'); ok(S.streak === 0 && S.last === 'narke', 'the first kind thing only starts it'); pull('gotland', 'tax', 'low'); ok(S.streak === 0, 'far away does not count'); pull('oland', 'project', 'small'); ok(S.streak === 1, 'next door does');
  pull('smaland', 'tax', 'high'); ok(S.streak === 1 && S.last === 'oland', 'unkind neither counts nor breaks'); ok(pull('smaland', 'services', 'generous') === 'services-generous,streak' && S.streak === 2, 'two in a row get a line'); S.streakMax === 12 || ok(false, 'ring');
  run(S, 11); ok(S.streak === 2, 'holds 11'); R.tick(S); ok(S.streak === 1 && S.streakLeft === 3, 'drops at 12'); run(S, 3); ok(S.streak === 0 && S.best === 2, 'gone 3 later, the best stays'); run(S, 9); ok(S.streak === 0, 'never below 0');
});

// Step 2's check 4
check('save and reload, the same luck', () => {
  const store = {}, fake = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const put = v => Object.defineProperty(globalThis, 'localStorage', { value: v, configurable: true, writable: true }), had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  put(fake); let s = 5; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  ok(R.save.read() === null && R.save.best() === 0, 'nothing saved yet');
  for (let g = 0; g < 10; g++) {
    let S = game(100 + g), L = copy(S), loads = 0; // L is reloaded now and then, S never
    while (!S.over) {
      if (rnd() < 0.4) { const [l, c] = CHOICES[Math.floor(rnd() * 8)], id = S.areas[Math.floor(rnd() * 25)].id, a = R.pull(S, id, l, c), b = R.pull(L, id, l, c); ok(JSON.stringify(a) === JSON.stringify(b), 'the same answer'); R.ticker.filter(a.events, S); R.ticker.filter(b.events, L); }
      if (rnd() < 0.1 || S.cards.length) { ok(R.save.write(L), 'written'); L = R.save.read(); loads++; ok(L && JSON.stringify(L) === JSON.stringify(S), 'back as it was'); }
      if (S.cards.length && rnd() < 0.5) { ok(L.cards.join() === 'merge-1968', 'the open card came back, once'); R.closeCard(S, 'merge-1968'); R.closeCard(L, 'merge-1968'); R.save.write(L); ok(!R.save.read().cards.length, 'a closed card stays closed'); }
      const a = R.tick(S), b = R.tick(L); ok(JSON.stringify(a) === JSON.stringify(b), 'the same month'); ok(JSON.stringify(R.ticker.filter(a, S)) === JSON.stringify(R.ticker.filter(b, L)), 'the same lines');
      ok(!b.some(e => e.type === 'change') || (L.year === 1968 && L.month === 1), 'no card twice');
    }
    R.save.write(L); L = R.save.read(); ok(L.over && JSON.stringify(L) === JSON.stringify(S) && !R.tick(L).length, 'after the last month too'); ok(loads > 5, 'reloaded'); ok(R.save.best() >= S.best, 'the best streak is kept');
  }
  const best = R.save.best(); R.save.write(game()); ok(best > 0 && R.save.best() === best, 'a new reign keeps the best ever'); R.save.clear(); ok(R.save.read() === null && R.save.best() === best, 'cleared');
  const good = { v: 2, S: game() }; for (const [bad, why] of [['{oh', 'broken'], ['null', 'null'], ['7', 'a number'], [JSON.stringify({ ...good, v: 1 }), 'an old one'], [JSON.stringify({ v: 2 }), 'empty'], [JSON.stringify({ v: 2, S: { ...good.S, pack: 'mars' } }), 'another land'], [JSON.stringify({ v: 2, S: { ...good.S, areas: [{ id: 'uppsala', size: 1, mood: 1 }] } }), 'an unknown area'], [JSON.stringify({ v: 2, S: { ...good.S, coins: null } }), 'no coins']]) { store.itr_save = bad; ok(R.save.read() === null, 'a save that is ' + why + ' is left alone'); }
  const no = () => { throw new Error('no'); }; put({ getItem: no, setItem: no, removeItem: no }); ok(R.save.write(game()) === false && R.save.read() === null && R.save.best() === 0, 'storage that throws'); R.save.clear(); put(undefined); ok(R.save.write(game()) === false && R.save.read() === null, 'no storage'); R.save.clear();
  if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
});

check('9 January 1968: a card, the map unchanged', () => {
  const S = game(); let ev = run(S, 215); ok(S.year === 1967 && S.month === 12 && !ev.some(e => e.type === 'change'), 'nothing before');
  const G = copy(S), real = R.applyChanges; R.applyChanges = () => []; R.tick(G); R.applyChanges = real; // the same month without it
  ev = R.tick(S); const c = ev.filter(e => e.type === 'change');
  ok(S.year === 1968 && S.month === 1 && c.length === 1 && c[0].fact === 'merge-1968' && c[0].change === E.changes[0] && c[0].change.type === 'headline', 'the event');
  ok(S.areas.length === 25 && S.links.length === 46, 'the map is the same'); ok(JSON.stringify([S.areas, S.links, S.coins, S.net]) === JSON.stringify([G.areas, G.links, G.coins, G.net]), 'nothing else moved');
  ok(!R.applyChanges(S).length && !run(S, 200).some(e => e.type === 'change'), 'only once');
});

// Sweden's map no longer merges anything; the rule stays for other countries.
check('merge (made-up land)', () => {
  const L = { id: 'mergeland', eras: { test: { start: { year: 1, month: 1 }, end: { year: 30, month: 12 }, areas: ['town', 'ring', 'field'].map(id => ({ id, name: id })),
    links: [{ a: 'town', b: 'ring' }, { a: 'ring', b: 'field' }], changes: [{ date: '6-01-01', type: 'merge', from: 'town', into: 'ring', name: null, fact: 'm' }] } } };
  const state = T.stateCost; T.stateCost = 8; T.ask.max = 0; // a bill three areas can pay, no requests
  const S = R.newGame(L, 'test'), town = R.area(S, 'town'), k = R.area(S, 'ring'); town.weight = 1.5; k.weight = 0.5;
  run(S, 30); S.coins = 900; R.pull(S, 'town', 'project', 'big'); R.pull(S, 'ring', 'project', 'small'); R.pull(S, 'town', 'services', 'generous');
  run(S, 23); S.coins = 900; R.pull(S, 'town', 'project', 'small'); R.pull(S, 'ring', 'tax', 'low');
  let ev = run(S, 6); ok(S.year === 5 && S.month === 12 && S.areas.length === 3 && !ev.some(e => e.type === 'change'), 'still three the month before');
  const G = copy(S), real = R.applyChanges; R.applyChanges = () => []; R.tick(G); R.applyChanges = real;
  const people = X => X.areas.reduce((s, a) => s + a.size * a.weight, 0);
  ev = R.tick(S); ok(ev.filter(e => e.type === 'change').length === 1, 'the event');
  ok(S.areas.length === 2 && !R.area(S, 'town') && S.links.join('|') === 'ring,field', 'one area, no loose links');
  ok(near(people(S), people(G)) && near(k.mood * 2, R.area(G, 'town').mood * 1.5 + R.area(G, 'ring').mood * 0.5) && near(k.weight, 2), 'size is the weighted average, weights add up'); ok(near(S.coins, G.coins), 'coins stay');
  ok(k.tax === 'low' && k.services === 'normal' && k.wait.tax === R.area(G, 'ring').wait.tax, 'the one that stays keeps its levers');
  ok(k.projects.length === 2 && k.projects[0].kind === 'big' && k.projects[1].kind === 'small' && k.projects[1].life === T.projectLasts - 1, 'two projects stay, biggest first, then newest: ' + JSON.stringify(k.projects));
  ok(k.history.length === T.history && near(k.history.at(-1), k.size), 'the graph ends at the new size');
  ok(R.preview(S, 'town', 'tax', 'low') === null && R.can(S, 'town', 'tax', 'low').why === 'unknown', 'the town is gone, nothing breaks');
  ok(!run(S, 100).some(e => e.type === 'change'), 'only once'); delete R.packs.mergeland; T.stateCost = state; T.ask.max = 3;
});

check('10 the end', () => {
  const S = game(), ev = run(S, 323); ok(!S.over && S.year === 1976 && S.month === 12, 'December 1976'); R.tick(S);
  ok(S.over && S.year === 1976 && S.month === 12, 'over after it'); const was = JSON.stringify(S);
  ok(!run(S, 5).length && !R.pull(S, 'uppland', 'tax', 'low').ok && JSON.stringify(S) === was, 'nothing moves after the end');
  const N = game(); ok(N.year === 1950 && N.areas.length === 25 && !R.tick(N).some(e => e.type === 'change'), 'a new game starts clean');
});

check('events and history', () => {
  const types = new Set(['project-start', 'project-done', 'project-worn', 'grow', 'shrink', 'ripple', 'chest-low', 'chest-full', 'debt-start', 'debt-out', 'bank-no', 'state-grows', 'streak', 'ask', 'ask-yes', 'ask-no', 'mood-up', 'mood-down', 'idle', 'change']);
  for (const [l, c] of CHOICES) if (l !== 'project') types.add(l + '-' + c);
  let s = 7; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, seen = new Set();
  for (let g = 0; g < 40; g++) {
    const S = game(g);
    while (!S.over) {
      const [l, c] = CHOICES[Math.floor(r() * 8)], a = S.areas[Math.floor(r() * S.areas.length)], ev = g ? R.pull(S, a.id, l, c).events : [];
      ev.push(...R.tick(S));
      for (const e of ev) { seen.add(e.type); ok(types.has(e.type), 'type ' + e.type); ok(!e.area || E.areas.some(x => x.id === e.area), 'area'); }
      for (const x of S.areas) ok(x.history.length <= T.history && x.size > 10 && x.size < 250, 'size ' + x.size);
      ok(S.areas.every(x => near(x.size, x.history.at(-1))), 'history ends at the size');
    }
  }
  const missing = [...types].filter(t => !seen.has(t)); ok(missing.join() === 'idle', 'never seen: ' /* requests leave no 8 silent months */ + missing);
  if (R.lines) for (const t of [...types, 'grow-many', 'shrink-many']) ok(t === 'change' || R.lines[t], 'no lines for ' + t);
  const S = game(); for (const id of ['uppland', 'sodermanland', 'narke']) { S.coins = 900; R.pull(S, id, 'services', 'generous'); }
  const rip = run(S, 60).filter(e => e.type === 'ripple'); ok(rip.length && new Set(rip.map(e => e.area)).size === rip.length, 'ripple once an area');
});

check('the ticker filter', () => {
  const F = R.ticker.filter, at = m => ({ year: 1950, month: 1 + m, said: {} }), types = l => l.map(e => e.type).join(), e = (type, area = null) => ({ type, area });
  let S = at(0);
  ok(types(F([e('idle'), e('grow', 'skane'), e('project-done', 'narke'), e('chest-low'), e('tax-low', 'dalarna')], S)) === 'chest-low,tax-low,project-done', 'replies and chest, then the best one');
  ok(!F([e('ripple', 'skane')], S).length, 'one a month'); S.month++; ok(!F([e('ripple', 'skane')], S).length, 'none the month after'); ok(types(F([e('tax-high', 'narke')], S)) === 'tax-high', 'a reply always goes through');
  S.month++; ok(F([e('project-done', 'dalarna'), e('grow', 'skane')], S)[0].area === 'skane', 'a landskap named lately waits, the next best speaks');
  S.month = 6; ok(!F([e('grow', 'dalarna')], S).length, 'five months is too soon'); S.month = 7; ok(F([e('grow', 'dalarna')], S).length === 1, 'six is not');
  S = at(0); let r = F(['skane', 'narke', 'dalarna'].map(a => e('grow', a)).concat(e('shrink', 'oland'), e('shrink', 'gotland')), S); ok(types(r) === 'grow-many' && r[0].area === null, 'three that grow are one line');
  S = at(0); ok(types(F([e('shrink', 'oland'), e('shrink', 'gotland')], S)) === 'shrink', 'two are not many');
  S = at(0); r = F([e('grow', 'skane')], S); ok(F(r, S) === r, 'passing a filtered list on changes nothing');
  S = at(0); ok(!F([{ type: 'change', fact: 'merge-1968' }], S).length === !R.isChecked('merge-1968') && F([e('idle')], S).length === (R.isChecked('merge-1968') ? 0 : 1), 'an unchecked change has no line and takes no turn');
  ok(JSON.stringify(copy(S.said)) === JSON.stringify(S.said), 'plain data'); ok(!F(undefined, S).length, 'no events');
  let s = 11, many = 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; // whole reigns with a busy thumb
  for (let g = 0; g < 12; g++) {
    const S = game(), named = {}; let last = -9;
    while (!S.over) {
      for (let k = 0; k < g % 4; k++) {
        const a = S.areas[Math.floor(rnd() * 25)], [l, c] = CHOICES[Math.floor(rnd() * 8)], ev = R.pull(S, a.id, l, c).events;
        ok(F(ev, S).length === ev.length, 'replies pass'); if (ev[0] && ev[0].area) named[a.id] = S.year * 12 + S.month;
      }
      const ev = R.tick(S), now = S.year * 12 + S.month, out = F(ev, S).filter(x => !/^(chest|debt)/.test(x.type));
      if (!out.length) continue;
      ok(out.length === 1 && now - last >= 2, 'one unasked line in two months'); last = now; if (/many/.test(out[0].type)) many++;
      if (out[0].area) { ok(!(now - named[out[0].area] < 6), 'not named twice within six'); named[out[0].area] = now; }
    }
  }
  console.log('     -many lines in 12 reigns: ' + many);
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
