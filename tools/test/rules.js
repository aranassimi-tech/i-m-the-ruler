// The rules side of the acceptance checks 3 and 5-10 in docs/v0-spec.md, 1, 5, 6, 7 of step 1 2, 3, 4 of step 2 in docs/v02-spec.md, and step P1 of docs/pops-design.md. Run: node tools/test/rules.js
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
  ok(near(S.areas.reduce((s, a) => s + a.weight, 0), 25), 'weights add up to 25'); ok(Math.abs(S.net - 2) < 1e-6, 'two coins a month at the start');
  ok([['gotaland', 10], ['svealand', 6], ['norrland', 9]].every(([p, n]) => E.areas.filter(a => a.part === p).length === n), 'three parts');
  ok(E.areas.every(a => a.emblem && a.emblem.fact === 'emblem-' + a.id), 'every landskap has an emblem entry');
  ok(S.areas.every(a => a.size === 100 && a.tax === 'normal' && a.services === 'normal' && a.name), 'areas start equal');
  ok(S.areas.every(a => R.target(S, a.id) === 100), 'nobody is heading anywhere yet');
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

const KEYS = R.pops.KEYS, LAND = 25, total = S => S.areas.reduce((s, a) => s + R.pops.people(a), 0), close = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// A thumb that pulls anything anywhere
const thumb = seed => { let s = seed; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; return S => { const [l, c] = CHOICES[Math.floor(rnd() * 8)]; return R.pull(S, S.areas[Math.floor(rnd() * S.areas.length)].id, l, c); }; };

check('P1 the start: the same people everywhere', () => {
  ok(KEYS.join() === 'farm,hand,work,desk,staff,shop,home,old' && R.POPS.every(p => p.name), 'eight kinds');
  for (const seed of [1, 77]) { const S = game(seed), one = JSON.stringify([S.areas[0].pops, S.areas[0].young]); ok(S.areas.every(a => JSON.stringify([a.pops, a.young]) === one), 'all alike'); ok(near(KEYS.reduce((s, k) => s + R.pops.share(S.areas[3], k), 0), 1), 'shares add up'); }
  ok(JSON.stringify(game(1).areas) === JSON.stringify(game(2).areas), 'the seed does not decide who lives where');
  const real = R.value; R.value = id => id === 'mix-1950-skane' ? { value: { farm: 50, hand: 0, work: 30, desk: 5, staff: 5, shop: 5, home: 3, old: 2 }, placeholder: false } : real(id);
  const S = game(); R.value = real; ok(near(R.pops.share(R.area(S, 'skane'), 'farm'), 0.5) && near(R.pops.share(R.area(S, 'narke'), 'farm'), R.pops.share(game().areas[0], 'farm')), 'a checked figure replaces the start, one landskap at a time'); ok(close(S.net, 2, 0.5), 'and the chest starts the same');
});

check('P1 people only come by birth and go by death; every why and part adds up', () => {
  let worst = 0, moved = 0;
  for (let g = 1; g <= 8; g++) {
    const S = game(g), pull = thumb(g * 31), first = total(S);
    while (!S.over) {
      if (g > 1) for (let i = 0; i < g % 4 + 1; i++) pull(S); if (g === 5) S.coins = Math.max(S.coins, 300);
      const was = total(S), { born, died } = S.folk; R.tick(S);
      worst = Math.max(worst, Math.abs(total(S) - was - (S.folk.born - born) + (S.folk.died - died))); moved += S.areas.reduce((s, a) => s + Math.abs(a.moved), 0); ok(close(S.areas.reduce((s, a) => s + a.moved, 0), 0), 'who leaves one arrives at another');
      if (S.month % 5) continue;
      for (const a of S.areas) { ok(a.young > 0 && near(a.size, 100 * R.pops.people(a) / a.start), 'size is its people');
        for (const k of KEYS) { const p = a.pops[k], m = R.pops.mood(a, k), w = R.pops.why(S, a, k), l = R.pops.parts(S, a, k);
          if (!(p.n > 0 && p.living >= 0 && p.living <= 100 && m >= 0 && m <= 100)) ok(false, 'out of range ' + k + JSON.stringify(p)); if (!close(w.reduce((s, x) => s + x.points, 0), m)) ok(false, 'why ' + k); if (!close(l.reduce((s, x) => s + x.points, 0), R.pops.goal(S, a, k))) ok(false, 'parts ' + k); }
        ok(close(R.mood.why(S, a).reduce((s, x) => s + x.points, R.POPRULES.base), a.mood), 'the reasons of a landskap add up to its mood'); }
    }
    ok(close(total(S), first + S.folk.born - S.folk.died), 'the whole reign adds up'); ok(near(KEYS.reduce((s, k) => s + R.pops.nation(S, k).share, 0), 1), 'the country adds up');
    for (const k of KEYS) { const N = R.pops.nation(S, k); ok(N.line.length === 27 && N.line[0] === N.start && near(N.share, S.areas.reduce((s, a) => s + a.pops[k].n, 0) / S.areas.reduce((s, a) => s + R.pops.adults(a), 0)) && T.mood.faces.some(f => f.id === N.face), 'nation ' + k); }
  }
  ok(worst < 1e-9 && moved > 100, `off by ${worst} at most`);
});

check('P1 kinds feel a lever differently, and change with it', noAsks(() => {
  const S = game(), a = R.area(S, 'narke'), b = R.area(S, 'skane'); S.coins = 900; R.pull(S, 'narke', 'services', 'generous'); R.pull(S, 'skane', 'tax', 'high'); const c = R.area(S, 'jamtland');
  const p = R.preview(S, 'dalarna', 'services', 'lean').pops; ok(p.old.to - p.old.from === -11 && p.shop.to > p.shop.from - 1 && !R.preview(S, 'dalarna', 'services', 'generous').pops.none, 'lean services hit the old, not the shops');
  run(S, 60); ok(a.pops.old.living > c.pops.old.living + 6 && b.pops.shop.living < c.pops.shop.living - 7, 'living moved'); ok(R.pops.share(a, 'staff') > R.pops.share(c, 'staff') * 1.3 && b.pops.shop.n < c.pops.shop.n * 0.92, 'and so did the work');
  ok(a.size > b.size + 1, 'people went where life is better'); ok(R.pops.trend(c, 'farm') === -1 && R.pops.trend(c, 'desk') === 1, 'trends');
  const m = R.pops.moves(S, b, 'work'); ok(m.out.length > 0 && m.out.length <= 2 && m.out.every(x => R.neighbours(S, 'skane').includes(x)), 'where they move'); const f = R.pops.moves(S, c, 'farm'); ok(f.work.length <= 2 && f.work[0].to === 'work' && f.work[0].dir === 1 && !f.out.length, 'what they become'); ok(R.pops.moves(S, a, 'staff').work.every(x => x.dir === -1), 'and who joins');
}));

check('P1 equal landskap grow apart, and not in step', () => {
  let most = 0; for (let g = 1; g <= 4; g++) { const S = game(g); while (!S.over) most = Math.max(most, R.tick(S).filter(e => /^mood/.test(e.type)).length); } ok(most <= 10, 'faces of one month: ' + most);
  let off = 0; for (let g = 1; g <= 8; g++) {
    const S = game(g); // answers wishes it can pay for, one lever every second month
    for (let i = 0; i < 60; i++) { if (i % 2) { const q = S.asks.find(q => { const p = R.quote(S, q.area, q.lever, q.choice); return S.coins - p.cost > 30 && S.net + p.perMonth > 1 && R.can(S, q.area, q.lever, q.choice).ok; }); if (q) R.pull(S, q.area, q.lever, q.choice); else if (S.net < 3) { const a = [...S.areas].sort((x, y) => y.mood - x.mood).find(a => R.can(S, a.id, 'tax', 'high').ok); if (a) R.pull(S, a.id, 'tax', 'high'); } } R.tick(S); }
    const mid = f => S.areas.map(f).sort((x, y) => x - y)[12], ms = mid(a => a.size), mm = mid(a => a.mood);
    off += S.areas.filter(a => Math.abs(a.size - ms) >= 3 || Math.abs(a.mood - mm) >= 4 || KEYS.some(k => Math.abs(R.pops.share(a, k) - mid(b => R.pops.share(b, k))) >= 0.01)).length / 8;
  }
  console.log(`     after 5 years ${off.toFixed(1)} of ${LAND} landskap are clearly off the middle; ${most} faces at most change in one month`); ok(off >= 8, 'different enough after 5 years: ' + off);
});

// Every choice; fresh or lived-in, with and without a request, in the black, going into debt and in debt. The money and living at once, size and mood by playing on.
check('5 preview equals what happens', () => {
  let grants = 0, far = 0; const max = T.ask.max, lands = E.areas.map(a => a.id);
  for (const id of lands) for (const [n8, [lever, choice]] of CHOICES.entries()) for (const busy of [false, true]) for (const asked of [false, true]) for (const coins of [900, 100, -40]) {
    if ((lands.indexOf(id) + n8 + busy * 3 + asked * 5 + coins / 20) % 3) continue; // every third, spread over all
    const S = game(), a = R.area(S, id), what = [id, lever, choice, busy ? 'busy' : 'fresh', asked ? 'asked' : '', coins].join(' ');
    if (busy) { S.coins = 900; R.pull(S, id, 'project', 'small'); R.pull(S, R.neighbours(S, id)[0], 'tax', 'low'); R.pull(S, id, 'services', 'generous'); run(S, 8); a.wait.tax = a.wait.services = 0; }
    if (lever !== 'project' && a[lever] === choice) { a[lever] = other[lever]; if (choice === other[lever]) a[lever] = 'normal'; }
    S.asks = asked ? [{ area: id, pop: 'home', lever, choice, left: 5 }] : []; S.coins = coins; S.net = R.budget.net(S);
    const was = JSON.stringify(S), p = R.preview(S, id, lever, choice), O = copy(S), quick = R.quote(S, id, lever, choice);
    ok(JSON.stringify(S) === was, what + ': preview changes nothing'); ok(quick.cost === p.cost && quick.perMonth === p.perMonth, what + ': quote');
    const goals = KEYS.map(k => R.pops.goal(S, a, k)), net = R.budget.net(S), r = R.pull(S, id, lever, choice);
    if (!r.ok) { ok(r.why === 'coins' && coins - p.cost < T.credit, what + ': refused, ' + r.why); continue; }
    ok(coins - S.coins === p.cost && p.cost === r.cost, what + ': price'); ok(p.granted === asked && r.events.some(e => e.type === 'ask-yes') === asked && !S.asks.length, what + ': the request'); if (asked) grants++;
    if (lever === 'project') { ok(p.months === T.project[choice].build && KEYS.every((k, i) => near(R.pops.goal(S, a, k), goals[i])), what + ': nothing before it is built'); finish(S, id); }
    ok(near(R.budget.net(S) - net, p.perMonth), what + ': coins a month');
    KEYS.forEach((k, i) => { const to = R.pops.goal(S, a, k), q = p.pops[k]; ok(q ? near(q.from, goals[i]) && near(q.to, to) : near(to, goals[i]), what + ': living of ' + k); });
    if (far++ % 4) continue; // the two years ahead, against the same two years without it
    S.asks = []; O.asks = []; T.ask.max = 0; run(S, 12); run(O, 12); const b = R.area(O, id);
    ok(close(p.mood.to - p.mood.from, a.mood - b.mood), what + ': mood after a year'); run(S, 12); run(O, 12); T.ask.max = max;
    ok(close(p.own.from, b.size) && close(p.own.to, a.size), what + ': size after two years'); ok(p.neighbours.length === R.neighbours(S, id).length && p.neighbours.every(x => close(x.points, R.area(S, x.id).size - R.area(O, x.id).size)), what + ': neighbours');
  }
  ok(grants > 100 && far > 300, `tried: ${grants} requests, ${far} pulls`);
  const F = game(), gold = R.area(F, 'gotland'); gold.weight = 0.1; ok(R.budget.price(F, 'gotland', 'big') === 75, 'price floor at half'); gold.weight = 2; ok(R.budget.price(F, 'gotland', 'big') === 300, 'above it the price follows the weight');
  const S = game(); ok(R.preview(S, 'nowhere', 'tax', 'low') === null && R.preview(S, 'uppland', 'tax', 'toString') === null, 'unknown: null');
});

check('6 the neighbours feel it: better pulls people over the border, worse sends them', () => {
  for (const [lever, choice, sign] of [['tax', 'low', 1], ['tax', 'high', -1], ['services', 'lean', -1], ['services', 'generous', 1], ['project', 'small', 1], ['project', 'big', 1]]) for (const { id } of E.areas) {
    const p = R.preview(game(), id, lever, choice), what = [lever, choice, id].join(' ');
    ok(Math.sign(p.own.to - p.own.from) === sign && p.neighbours.every(n => Math.sign(n.points) === -sign), what);
  }
  const g = R.preview(game(), 'gotland', 'project', 'big').neighbours; ok(g.map(x => x.id).sort().join() === 'oland,smaland', 'Gotland reaches Oland and Smaland');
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
  refuse('project', 'small', 'slots'); ok(near(R.pops.parts(S, a, 'work')[3].points, 7.5), 'both count');
  const G = game(); R.pull(G, id, 'project', 'small'); run(G, 6); let m = 0; while (R.pops.parts(G, R.area(G, id), 'work')[3].points > 0) { m++; R.tick(G); }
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
  const at = (coins, state = 98) => { const G = game(); G.coins = coins; G.state = state; G.wealth = R.budget.wealth(G); return [R.budget.interest(G), R.budget.stateStep(G)]; };
  ok(at(100)[0] === 0 && near(at(-100)[0], 1.5) && at(-5000)[0] === 10, 'interest, ten at most');
  ok(near(at(0)[1], T.stateGrow) && near(at(320)[1], T.stateGrow + 2) && near(at(998)[1], T.stateGrow + T.greed.max) && at(-1)[1] === 0 && at(-200)[1] === 0 && at(-201)[1] === -6 && at(-201, 72)[1] === -2 && at(-201, 70)[1] === 0, 'the step of the state in January');
  const J = game(); run(J, 11); J.coins = 498; const w0 = J.wealth, s0 = J.state; R.tick(J); ok(near(J.state, s0 * J.wealth / w0 + T.stateGrow + (J.coins - 200) / 60) && J.wealth > w0 && J.month === 1, 'January does it, and follows the country'); R.tick(J); const st = J.state; run(J, 10); ok(J.state === st, 'and only January');
  const U = game(); U.areas[0].projects = [{ kind: 'small', left: 0, life: 50 }, { kind: 'big', left: 3, life: 120 }]; ok(near(R.budget.net(game()) - R.budget.net(U), 0.4), 'upkeep for what stands'); U.areas[0].projects[1].left = 0; U.areas[0].weight = 0.1; ok(near(R.budget.upkeep(U.areas[0]), 0.7), 'half at least');
  const B = game(); B.coins = 1; B.state = 105; const e1 = run(B, 1); ok(B.coins < 0 && e1.some(e => e.type === 'debt-start'), 'into debt'); B.state = 80; ok(run(B, 2).some(e => e.type === 'debt-out') && B.coins >= 0, 'and out');
});

check('moods and faces', noAsks(() => {
  const at = (face, mood) => R.mood.faceAt({ face }, mood).id, k = T.mood.sticky;
  for (const [lo, hi, line] of [['sulk', 'grumpy', 20], ['grumpy', 'calm', 34], ['calm', 'happy', 62]]) ok(at(lo, line + k - 0.01) === lo && at(lo, line + k) === hi && at(hi, line - k) === hi && at(hi, line - k - 0.01) === lo, 'no flicker at ' + line);
  ok(at('happy', 5) === 'sulk' && at('sulk', 90) === 'happy', 'more than one step at once');
  const S = game(), a = R.area(S, 'skane'); R.pops.remember(a, 'old', -60); ok(a.pops.old.mem === -R.POPRULES.memMax, 'memory has an end'); run(S, 17); ok(Math.abs(a.pops.old.mem + R.POPRULES.memMax / 2) < 0.5, 'and is half gone after 17 months');
  R.pull(S, 'skane', 'tax', 'high'); R.pull(S, 'skane', 'services', 'lean'); const ev = run(S, 36); ok(a.face !== 'calm' && ev.some(e => e.type === 'mood-down' && e.area === 'skane'), 'high tax and lean services at once are not borne');
  const t = R.budget.taxOf(a), pay = R.mood.face(a).pay; a.face = 'calm'; ok(pay < 1 && near(t, R.budget.taxOf(a) * pay), 'and they pay less');
  const G = game(), b = R.area(G, 'narke'); R.pull(G, 'narke', 'services', 'generous'); let glad = false; for (let i = 0; i < 48; i++) { R.tick(G); glad = glad || KEYS.some(q => R.pops.face(b, q) === 'happy'); } ok(glad, 'good care makes somebody happy');
}));

check('requests and streak', () => {
  let seen = 0, worst = 0; const who = {};
  for (let g = 1; g <= 12; g++) {
    const S = game(g), last = {}; let when = 0, m = 0;
    while (!S.over) {
      const before = S.asks.map(q => q.area), ev = R.tick(S); m++;
      ok(S.asks.length <= T.ask.max, 'three at most'); worst = Math.max(worst, S.asks.length);
      for (const e of ev) {
        if (e.type === 'ask-no') { ok(before.includes(e.area) && m - last[e.area] === T.ask.open, 'waits 12 months'); ok(R.area(S, e.area).pops[e.pop].mem < 0, 'and is remembered'); }
        if (e.type !== 'ask') continue;
        const q = R.asks.at(S, e.area); seen++; who[q.pop] = (who[q.pop] || 0) + 1; ok(q.pop === e.pop, 'a kind asks'); ok(q.left === T.ask.open && !['same', 'wait', 'building', 'slots'].includes(R.can(S, q.area, q.lever, q.choice).why), 'never something it cannot get');
        ok(!when || m - when >= T.ask.gap[0], '3 months between two'); ok(last[e.area] === undefined || m - last[e.area] >= T.ask.rest, 'not twice in 24 months'); when = m; last[e.area] = m;
      }
      if (g % 3 === 0 && S.asks.length && m % 7 === 0) { const q = S.asks[0]; S.coins = 500; const a = R.area(S, q.area), mem = a.pops[q.pop].mem, rest = a.pops[q.pop === 'old' ? 'home' : 'old'].mem, n = S.asks.length; if (R.pull(S, q.area, q.lever, q.choice).ok) ok(S.asks.length === n - 1 && near(a.pops[q.pop].mem, Math.min(R.POPRULES.memMax, mem + T.ask.yes)) && a.pops[q.pop === 'old' ? 'home' : 'old'].mem > rest && S.streak > 0, 'granted'); }
    }
  }
  ok(seen > 12 * 50 && worst === 3, `requests: ${seen}, at once: ${worst}`);
  ok(KEYS.every(k => who[k] > 9), 'every kind asks for something: ' + JSON.stringify(who));
  const G = (lever, choice, l, c) => { const S = game(); S.asks = [{ area: 'narke', pop: 'old', lever, choice, left: 5 }]; return R.asks.granted(S, 'narke', l, c); };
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
  const good = { v: 3, S: game() }; for (const [bad, why] of [['{oh', 'broken'], ['null', 'null'], ['7', 'a number'], [JSON.stringify({ ...good, v: 2 }), 'an old one'], [JSON.stringify({ v: 3 }), 'empty'], [JSON.stringify({ v: 3, S: { ...good.S, pack: 'mars' } }), 'another land'], [JSON.stringify({ v: 3, S: { ...good.S, areas: [{ id: 'uppsala', size: 1, mood: 1 }] } }), 'an unknown area'], [JSON.stringify({ v: 3, S: { ...good.S, areas: good.S.areas.map(a => ({ ...a, pops: undefined })) } }), 'without people'], [JSON.stringify({ v: 3, S: { ...good.S, coins: null } }), 'no coins']]) { store.itr_save = bad; ok(R.save.read() === null, 'a save that is ' + why + ' is left alone'); }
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
  const S = R.newGame(L, 'test'), town = R.area(S, 'town'), k = R.area(S, 'ring'); town.weight = 1.5; k.weight = 0.5; for (const [a, w] of [[town, 1.5], [k, 0.5]]) { for (const q of KEYS) a.pops[q].n *= w; a.young *= w; a.start *= w; }
  run(S, 30); S.coins = 900; R.pull(S, 'town', 'project', 'big'); R.pull(S, 'ring', 'project', 'small'); R.pull(S, 'town', 'services', 'generous');
  run(S, 23); S.coins = 900; R.pull(S, 'town', 'project', 'small'); R.pull(S, 'ring', 'tax', 'low');
  let ev = run(S, 6); ok(S.year === 5 && S.month === 12 && S.areas.length === 3 && !ev.some(e => e.type === 'change'), 'still three the month before');
  const G = copy(S), real = R.applyChanges; R.applyChanges = () => []; R.tick(G); R.applyChanges = real;
  const people = total;
  ev = R.tick(S); ok(ev.filter(e => e.type === 'change').length === 1, 'the event');
  ok(S.areas.length === 2 && !R.area(S, 'town') && S.links.join('|') === 'ring,field', 'one area, no loose links');
  ok(near(people(S), people(G)) && near(k.size, 100 * R.pops.people(k) / k.start) && near(k.pops.old.n, R.area(G, 'town').pops.old.n + R.area(G, 'ring').pops.old.n) && near(k.weight, 2), 'nobody is lost, weights add up'); ok(near(S.coins, G.coins), 'coins stay');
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
  const types = new Set(['project-start', 'project-done', 'project-worn', 'grow', 'shrink', 'moving', ...KEYS.flatMap(k => ['up', 'down', 'more', 'less'].map(x => `pop-${x}-${k}`)), 'chest-low', 'chest-full', 'debt-start', 'debt-out', 'bank-no', 'state-grows', 'streak', 'ask', 'ask-yes', 'ask-no', 'mood-up', 'mood-down', 'idle', 'change']);
  for (const [l, c] of CHOICES) if (l !== 'project') types.add(l + '-' + c);
  let s = 7; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, seen = new Set();
  for (let g = 0; g < 40; g++) {
    const S = game(g);
    while (!S.over) {
      const [l, c] = CHOICES[Math.floor(r() * 8)], a = S.areas[Math.floor(r() * S.areas.length)], ev = g ? R.pull(S, a.id, l, c).events : [];
      ev.push(...R.tick(S));
      for (const e of ev) { seen.add(e.type); ok(types.has(e.type), 'type ' + e.type); ok(!e.area || E.areas.some(x => x.id === e.area), 'area'); }
      for (const x of S.areas) ok(x.history.length <= T.history && x.size > 10 && x.size < 400, 'size ' + x.size);
      ok(S.areas.every(x => near(x.size, x.history.at(-1))), 'history ends at the size');
    }
  }
  const missing = [...types].filter(t => !seen.has(t)); ok(missing.every(t => t === 'idle' || t.startsWith('pop-')) && missing.length < 14, 'never seen: ' /* requests leave no 8 silent months */ + missing);
  if (R.lines) for (const t of [...types, 'grow-many', 'shrink-many']) ok(t === 'change' || R.lines[t], 'no lines for ' + t);
  ok(Object.values(R.lines).flat().every(l => !/\{(?!area\}|to\})/.test(l)), 'no unknown words to fill in');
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
