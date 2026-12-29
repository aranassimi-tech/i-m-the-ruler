// The rules side of the acceptance checks 3 and 5-10 in docs/v0-spec.md, 1, 5, 6, 7 of step 1 2, 3, 4 of step 2 in docs/v02-spec.md, and steps P1 and P2a of docs/pops-design.md (government alone: govern.js). Run: node tools/test/rules.js
'use strict';
const R = require('../load.js')(), T = R.TUNE, P = R.packs.sweden, E = P.eras.folkhemmet;
let n = 0, bad = 0;
const S0 = g => { const S = game(g); R.gov.form(S, IDS.slice(0, 2)); return S; };
const month = R.tick, LUCK = R.luck; R.tick = S => { if (!S.still && R.vote.due(S) === 'vote') R.vote.count(S); return month(S); }; // election days are counted at once here; what they do: vote.js
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAILED: ' + what); } };
const near = (a, b) => Math.abs(a - b) < 1e-9, copy = x => JSON.parse(JSON.stringify(x));
const game = (seed = 1) => R.newGame(P, 'folkhemmet', seed), run = (S, m) => { const ev = []; while (m--) ev.push(...R.tick(S)); return ev; };
const CHOICES = [['tax', -1], ['tax', 0], ['tax', 1], ['step', -1], ['step', 0], ['step', 1], ['project', 'homes'], ['project', 'school'], ['project', 'clinic']], IDS = R.PARTIES.map(p => p.id);
const noAsks = f => () => { const m = T.ask.max; T.ask.max = 0; f(); T.ask.max = m; }; // for checks that look at one lever alone
const finish = (S, id) => { const p = R.area(S, id).projects.at(-1); p.left = 0; }; // the crane leaves at once
const targets = S => Object.fromEntries(S.areas.map(a => [a.id, R.target(S, a.id)]));
const check = (no, f) => { const b = bad; f(); console.log((bad > b ? 'FAIL ' : 'ok   ') + no); };

check('new game', () => {
  const S = game();
  ok(S.year === E.start.year && S.month === E.start.month && S.coins === T.startCoins && !S.over, 'start');
  ok(S.areas.length === E.areas.length && S.links.length === E.links.length, 'areas and links'); const W = id => R.area(S, id).weight; ok(near(W('skane') / W('harjedalen'), 841231 / 14432) && W('vastergotland') === Math.max(...S.areas.map(a => a.weight)), 'as many people as the census of 1950 counted');
  ok(S.areas.length === 25 && S.links.length === 46 && E.links.filter(l => l.sea).length === 3, '25 landskap, 46 links, 3 over the sea');
  ok(near(S.areas.reduce((s, a) => s + a.weight, 0), 25), 'weights add up to 25'); ok(Math.abs(S.net - 2) < 1e-6, 'two coins a month at the start');
  ok([['gotaland', 10], ['svealand', 6], ['norrland', 9]].every(([p, n]) => E.areas.filter(a => a.part === p).length === n), 'three parts');
  ok(E.areas.every(a => a.emblem && a.emblem.fact === 'emblem-' + a.id), 'every landskap has an emblem entry');
  ok(S.areas.every(a => a.size === 100 && a.step === 0 && !a.stepWait && a.name) && S.tax === 0 && !S.gov.length && !S.bill && S.v === 5, 'areas start equal');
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
const thumb = seed => { let s = seed; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; return S => { const [l, c] = CHOICES[Math.floor(rnd() * 9)], id = S.areas[Math.floor(rnd() * S.areas.length)].id;
  if (!S.gov.length || rnd() < 0.02) R.gov.form(S, IDS.filter(() => rnd() < 0.5)); if (S.hearing) R.laws.answer(S, ['mend', 'promise', 'force', 'wait'][Math.floor(rnd() * 4)]) || R.laws.answer(S, 'wait'); const can = R.laws.open(S); if (can.length && rnd() < 0.3) { const x = can[Math.floor(rnd() * can.length)]; R.laws.lay(S, x.law, x.to); }
  return R.pull(S, l === 'tax' ? null : id, l, c); }; };

check('P1 the start: the same people everywhere', () => {
  ok(KEYS.join() === 'farm,hand,work,desk,staff,shop,home,old' && R.POPS.every(p => p.name), 'eight kinds');
  for (const seed of [1, 77]) { const S = game(seed), mix = a => KEYS.map(k => [a.pops[k].n / a.weight, a.pops[k].living, a.pops[k].mem]).concat([[a.young / a.weight]]).flat(), one = mix(S.areas[0]); ok(S.areas.every(a => mix(a).every((x, i) => near(x, one[i]))), 'all alike, person for person'); ok(near(KEYS.reduce((s, k) => s + R.pops.share(S.areas[3], k), 0), 1), 'shares add up'); }
  ok(JSON.stringify(game(1).areas) === JSON.stringify(game(2).areas), 'the seed does not decide who lives where');
  const real = R.value; R.value = id => id === 'mix-1950-skane' ? { value: { farm: 50, hand: 0, work: 30, desk: 5, staff: 5, shop: 5, home: 3, old: 2 }, placeholder: false } : real(id);
  const S = game(); R.value = real; ok(near(R.pops.share(R.area(S, 'skane'), 'farm'), 0.5) && near(R.pops.share(R.area(S, 'narke'), 'farm'), R.pops.share(game().areas[0], 'farm')), 'a checked figure replaces the start, one landskap at a time'); ok(close(S.net, 2, 0.5), 'and the chest starts the same');
});

check('P1 people only come by birth and go by death; every why and part adds up', () => {
  let worst = 0, moved = 0;
  for (let g = 1; g <= 8; g++) {
    const S = game(g), pull = thumb(g * 31), first = total(S);
    while (!S.over) {
      if (g > 1) for (let i = 0; i < g % 4 + 1; i++) pull(S); if (S.hearing) R.laws.answer(S, 'wait'); if (g === 5) S.coins = Math.max(S.coins, 300);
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

const law = (S, id, at) => { S.law[id] = { at, age: 0, times: 0 }; S.net = R.budget.net(S); };
check('P1 kinds feel a law, a tax and a building differently, and change with it', noAsks(() => {
  const S = game(), a = R.area(S, 'narke'), b = R.area(S, 'skane'), c = R.area(S, 'jamtland'); S.coins = 900; R.pull(S, 'narke', 'project', 'clinic'); R.pull(S, 'skane', 'step', 1);
  const p = R.preview(S, 'dalarna', 'project', 'clinic').pops; ok(near(p.old.to - p.old.from, 5) && near(p.desk.to - p.desk.from, 1), 'a clinic is for the old'); const t = R.preview(S, 'dalarna', 'step', 1).pops; ok(t.shop.to - t.shop.from < 3 * (t.old.to - t.old.from), 'tax is felt by the shops');
  run(S, 60); ok(a.pops.old.living > c.pops.old.living + 3 && b.pops.shop.living < c.pops.shop.living - 2, 'living moved'); ok(a.size > c.size + 0.5 && c.size > b.size + 0.5, 'people went where life is better'); ok(R.pops.trend(c, 'farm') === -1 && R.pops.trend(c, 'desk') === 1, 'trends');
  const A = game(), Z = game(); for (const [l, x] of [['land', 0], ['child', 2], ['school', 2], ['care', 2], ['trade', 2]]) law(Z, l, x); const old = Z.areas[0].pops.old.living; run(A, 120); run(Z, 120); const sh = (S, k) => R.pops.nation(S, k).share;
  ok(sh(Z, 'farm') > sh(A, 'farm') * 1.15 && sh(Z, 'home') < sh(A, 'home') * 0.9 && sh(Z, 'staff') > sh(A, 'staff') * 1.4 && sh(Z, 'shop') > sh(A, 'shop') * 1.15, 'laws change who lives there'); ok(Z.areas[0].pops.old.living > A.areas[0].pops.old.living + 5 && old < A.areas[0].pops.old.living + 5, 'free care is for the old');
  const m = R.pops.moves(S, b, 'work'); ok(m.out.length > 0 && m.out.length <= 2 && m.out.every(x => R.neighbours(S, 'skane').includes(x)), 'where they move'); const f = R.pops.moves(S, c, 'farm'); ok(f.work.length <= 2 && f.work[0].to === 'work' && f.work[0].dir === 1 && !f.out.length, 'what they become');
  const U = game(), sad = R.area(U, 'narke'); for (const k of KEYS) sad.pops[k].mem = -40; run(U, 1); for (let i = 0; i < 36; i++) { for (const k of KEYS) sad.pops[k].mem = -40; R.tick(U); } ok(sad.face === 'sulk' && sad.size < 0.99 * R.area(U, 'jamtland').size && R.mood.face(sad).pay < 0.5, 'a landskap that sulks loses people and pays less than half');
}));

check('P1 equal landskap grow apart, and not in step', () => {
  let most = 0; for (let g = 1; g <= 4; g++) { const S = game(g); while (!S.over) most = Math.max(most, R.tick(S).filter(e => /^mood/.test(e.type)).length); } ok(most <= 10, 'faces of one month: ' + most);
  let off = 0; for (let g = 1; g <= 8; g++) {
    const S = game(g); // answers wishes it can pay for, one lever every second month
    for (let i = 0; i < 60; i++) { if (i % 2) { const q = S.asks.find(q => { const p = R.quote(S, q.area, q.lever, q.choice); return S.coins - p.cost > 30 && S.net + p.perMonth > 1 && R.can(S, q.area, q.lever, q.choice).ok; }); if (q) R.pull(S, q.area, q.lever, q.choice); else if (S.net < 3 && S.coins < 60) R.pull(S, null, 'tax', 1); } R.tick(S); }
    const mid = f => S.areas.map(f).sort((x, y) => x - y)[12], ms = mid(a => a.size), mm = mid(a => a.mood);
    off += S.areas.filter(a => Math.abs(a.size - ms) >= 3 || Math.abs(a.mood - mm) >= 4 || KEYS.some(k => Math.abs(R.pops.share(a, k) - mid(b => R.pops.share(b, k))) >= 0.01)).length / 8;
  }
  console.log(`     after 5 years ${off.toFixed(1)} of ${LAND} landskap are clearly off the middle; ${most} faces at most change in one month`); ok(off >= 8, 'different enough after 5 years: ' + off);
});

// Every choice; fresh or lived-in, with and without a request, in the black, going into debt and in debt. The money and living at once, size and mood by playing on.
check('5 preview equals what happens', () => {
  let grants = 0, far = 0; const max = T.ask.max, lands = E.areas.map(a => a.id);
  for (const id0 of lands) for (const [n8, [lever, choice]] of CHOICES.entries()) for (const busy of [false, true]) for (const asked of [false, true]) for (const coins of [900, 100, -40]) {
    const nation = lever === 'tax', id = nation ? null : id0; if ((lands.indexOf(id0) + n8 + busy * 3 + asked * 5 + coins / 20) % 4 || (nation && (asked || lands.indexOf(id0) > 7))) continue; // every fourth, spread over all
    const S = game(), a = R.area(S, id0), what = [id, lever, choice, busy ? 'busy' : 'fresh', asked ? 'asked' : '', coins].join(' ');
    if (busy) { S.coins = 900; law(S, 'care', 1); R.pull(S, id0, 'project', 'homes'); R.pull(S, R.neighbours(S, id0)[0], 'step', -1); R.pull(S, id0, 'step', 1); run(S, 10); a.stepWait = 0; }
    if (nation && S.tax === choice) S.tax = choice ? 0 : 1; if (lever === 'step' && a.step === choice) a.step = choice ? 0 : 1;
    S.asks = asked ? [{ area: id0, pop: 'home', lever, choice, left: 5 }] : []; S.coins = coins; S.net = R.budget.net(S);
    const was = JSON.stringify(S), p = R.preview(S, id, lever, choice), O = copy(S), quick = R.quote(S, id, lever, choice), L = nation ? S.areas : [a], mean = (S, f) => { let s = 0, t = 0; for (const b of nation ? S.areas : [R.area(S, id)]) { const n = R.pops.adults(b); s += n * f(b); t += n; } return s / t; };
    ok(JSON.stringify(S) === was, what + ': preview changes nothing'); ok(quick.cost === p.cost && quick.perMonth === p.perMonth, what + ': quote');
    const goal = k => { let s = 0, t = 0; for (const b of L) { s += b.pops[k].n * R.pops.goal(S, b, k); t += b.pops[k].n; } return s / t; }, goals = KEYS.map(goal), net = R.budget.net(S), r = R.pull(S, id, lever, choice);
    if (!r.ok) { ok(r.why === 'coins' && coins - p.cost < T.credit, what + ': refused, ' + r.why); continue; }
    ok(near(coins - S.coins, p.cost) && p.cost === r.cost, what + ': price'); ok(p.granted === asked && r.events.some(e => e.type === 'ask-yes') === asked && !S.asks.length, what + ': the request'); if (asked) grants++;
    if (lever === 'project') { ok(p.months === T.project.build && KEYS.every((k, i) => near(goal(k), goals[i])), what + ': nothing before it is built'); finish(S, id); }
    ok(close(R.budget.net(S) - net, p.perMonth, 1e-9), what + ': coins a month');
    KEYS.forEach((k, i) => { const to = goal(k), q = p.pops[k]; ok(q ? close(q.from, goals[i]) && close(q.to, to) : close(to, goals[i]), what + ': living of ' + k); });
    if (far++ % 3) continue; // the two years ahead, against the same two years without it
    S.asks = []; O.asks = []; T.ask.max = 0; run(S, 12); run(O, 12);
    ok(close(p.mood.to - p.mood.from, mean(S, x => x.mood) - mean(O, x => x.mood)), what + ': mood after a year'); run(S, 12); run(O, 12); T.ask.max = max; if (nation) { ok(p.own === null && !p.neighbours.length, 'the nation has no neighbours here'); continue; }
    ok(close(p.own.from, R.area(O, id).size) && close(p.own.to, a.size), what + ': size after two years'); ok(p.neighbours.length === R.neighbours(S, id).length && p.neighbours.every(x => close(x.points, R.area(S, x.id).size - R.area(O, x.id).size)), what + ': neighbours');
  }
  ok(grants > 100 && far > 250, `tried: ${grants} requests, ${far} pulls`);
  const F = game(), gold = R.area(F, 'gotland'); gold.weight = 0.01; ok(R.budget.price(F, 'gotland') === Math.round(60 * T.priceFloor), 'the lowest price'); gold.weight = 2; gold.projects = [{ kind: 'homes', left: 0 }]; ok(R.budget.price(F, 'gotland') === Math.round(90 * 2 ** T.priceBig), 'above it the price follows the people, and each building makes the next one dearer');
  const S = game(); ok(R.preview(S, 'nowhere', 'step', 1) === null && R.preview(S, 'uppland', 'step', 'toString') === null && R.preview(S, 'uppland', 'project', 'castle') === null && R.preview(S, null, 'services', 1) === null, 'unknown: null');
});

check('6 the neighbours feel it: better pulls people over the border, worse sends them', () => {
  for (const [lever, choice, sign] of [['step', -1, 1], ['step', 1, -1], ['project', 'homes', 1], ['project', 'school', 1], ['project', 'clinic', 1]]) for (const { id } of E.areas) {
    const p = R.preview(game(), id, lever, choice), what = [lever, choice, id].join(' ');
    ok(Math.sign(p.own.to - p.own.from) === sign && p.neighbours.every(n => Math.sign(n.points) === -sign), what);
  }
  const g = R.preview(game(), 'gotland', 'project', 'homes').neighbours; ok(g.map(x => x.id).sort().join() === 'oland,smaland', 'Gotland reaches Oland and Smaland');
});

check('7 the nation and five marks, buildings, coins', noAsks(() => {
  const S = game(), id = 'uppland', a = R.area(S, id);
  const refuse = (l, c, why, to = l === 'tax' ? null : id) => { const was = JSON.stringify(S), r = R.pull(S, to, l, c); ok(!r.ok && r.why === why && JSON.stringify(S) === was, `${l} ${c} should be refused (${why}), got ${r.why}`); };
  refuse('tax', 0, 'same'); refuse('step', 0, 'same'); S.coins = -141; refuse('project', 'homes', 'coins'); S.coins = 120;
  ok(R.pull(S, null, 'tax', 1).events[0].type === 'nation-high' && near(R.budget.rate(S, a), 1.16), 'the nation'); ok(R.pull(S, id, 'step', -1).events[0].type === 'tax-low' && near(R.budget.rate(S, a), 1.06), 'and one landskap below it');
  for (let i = 0; i < T.cooldown; i++) { refuse('tax', 0, 'wait'); refuse('step', 0, 'wait'); R.tick(S); }
  ok(R.can(S, null, 'tax', 0).ok && R.can(S, id, 'step', 1).ok, 'both open again after a year');
  for (const x of ['skane', 'narke', 'dalarna', 'gotland']) R.pull(S, x, 'step', 1); ok(R.marks(S) === 5, 'five marks'); refuse('step', 1, 'marks', 'halland'); ok(R.can(S, id, 'step', 1).ok, 'one of the five may turn'); R.pull(S, id, 'step', 0); ok(R.marks(S) === 4 && R.can(S, 'halland', 'step', -1).ok && a.stepWait === 0, 'taken back, it is free for another');
  S.coins = 900; ok(R.pull(S, id, 'project', 'homes').events[0].type === 'project-start', 'start'); refuse('project', 'school', 'building');
  run(S, T.project.build); ok(a.projects[0].left === 0, 'built in 9'); for (const c of ['school', 'clinic', 'homes']) { S.coins = 900; ok(R.pull(S, id, 'project', c).ok, 'another one'); run(S, 9); }
  refuse('project', 'clinic', 'slots'); ok(near(R.pops.parts(S, a, 'work')[3].points, 12), 'all four count'); run(S, 150); ok(a.projects.length === 4, 'and they stay');
  const G = game(); R.area(G, id).weight = 1; G.coins = -140.1; ok(R.can(G, id, 'project', 'homes').why === 'coins', 'a hair past the line of the bank'); G.coins = -140; ok(R.can(G, id, 'project', 'homes').ok, 'exactly on it');
}));

// P2a's check 6
check('a tax nobody touched is never asked for', () => {
  for (let g = 1; g <= 8; g++) { const S = game(g), was = []; for (let i = 0; i < 90; i++) for (const e of R.tick(S)) if (e.type === 'ask') was.push(R.asks.at(S, e.area).lever); ok(was.length > 9 && was.every(l => l === 'project' || l === 'hand') && was[0] === 'hand', 'only buildings and hands are asked for, a hand first'); }
  let seen = 0; for (let g = 1; g <= 12; g++) { const S = game(g); for (const a of S.areas.slice(0, 5)) R.pull(S, a.id, 'step', 1); for (let i = 0; i < 200; i++) for (const e of R.tick(S)) if (e.type === 'ask') { const q = R.asks.at(S, e.area); if (q.lever === 'step') { seen++; ok(q.choice === 0 && R.area(S, e.area).step === 1 && [null, 'coins'].includes(R.can(S, e.area, 'step', 0).why), 'only an end to one you raised'); } } } ok(seen > 3, 'and that is asked for: ' + seen);
});

// Step 2's check 3
check('8 debt: nothing is cut for you, and the line of the bank', () => {
  const S = game(), id = 'narke', a = R.area(S, id), can = (l, c) => R.can(S, l === 'tax' ? null : id, l, c).ok;
  R.pull(S, null, 'tax', -1); law(S, 'care', 2); law(S, 'pension', 1); const at0 = JSON.stringify(Object.values(S.law).map(l => l.at));
  const ev = run(S, 100); ok(S.coins < T.credit && S.tax === -1 && JSON.stringify(Object.values(S.law).map(l => l.at)) === at0, 'laws stay as they are: ' + S.coins);
  ok(ev.filter(e => e.type === 'debt-start').length === 1 && !ev.some(e => e.type === 'debt-out'), 'debt starts once');
  S.tax = 0; S.taxWait = 0; S.coins = -201; ok(can('tax', 1) && !can('tax', -1) && can('step', 1) && !can('step', -1) && !can('project', 'homes'), 'at -201 only what earns');
  const r = R.pull(S, id, 'step', -1); ok(!r.ok && r.why === 'coins' && r.events[0].type === 'bank-no', 'the bank says no'); a.step = 1; ok(!can('step', 0), 'nor back from high'); a.step = 0;
  S.coins = -199; ok(can('tax', 1) && can('tax', -1) && can('step', -1) && !can('project', 'homes'), 'at -199 all tax does'); S.coins = -140; ok(can('project', 'homes'), 'a building down to -200');
  R.gov.form(S, IDS.slice(0, 3)); S.trust = 60; S.coins = -201; ok(R.laws.open(S).every(x => (R.laws.why(S, x.law, x.to) === 'coins') === (R.laws.coins(S, x.law, x.to) < 0)), 'past the line only laws that cost nothing');
  const at = (coins, state = 98) => { const G = game(); G.coins = coins; G.state = state; G.wealth = R.budget.wealth(G); return [R.budget.interest(G), R.budget.stateStep(G)]; }, B0 = T.belt, g = T.greed;
  ok(at(100)[0] === 0 && near(at(-100)[0], 1.5) && at(-5000)[0] === 10, 'interest, ten at most');
  ok(near(at(0)[1], T.stateGrow) && near(at(320)[1], T.stateGrow + 120 / g.per) && near(at(998)[1], T.stateGrow + g.max) && at(-1)[1] === 0 && at(-200)[1] === 0 && at(-201)[1] === -B0 && at(-201, T.stateMin + 2)[1] === -2 && at(-201, T.stateMin)[1] === 0 && near(at(0, 60)[1], T.stateGrow + B0) && near(at(0, 95)[1], T.stateGrow + 3), 'the step of the state in January');
  const J = game(); run(J, 11); J.coins = 398; const w0 = J.wealth, s0 = J.state; R.tick(J); ok(close(J.state, s0 * (1 + T.stateFollow * (J.wealth / w0 - 1)) + T.stateGrow + (J.coins - g.over) / g.per) && J.wealth > w0 && J.month === 1, 'January does it, and follows the country'); R.tick(J); const st = J.state; run(J, 10); ok(J.state === st, 'and only January');
  const U = game(); U.areas[0].weight = 1; U.areas[0].projects = [{ kind: 'homes', left: 0 }, { kind: 'clinic', left: 3 }]; { const V = JSON.parse(JSON.stringify(U)); V.areas[0].projects = []; ok(near(R.budget.net(V) - R.budget.net(U), T.upkeep), 'upkeep for what stands'); } U.areas[0].projects[1].left = 0; U.areas[0].weight = 0.01; ok(near(R.budget.upkeep(U.areas[0]), 2 * T.upkeep * T.priceFloor), 'a little at least');
  const B = game(); B.coins = 1; B.state = 105; const e1 = run(B, 1); ok(B.coins < 0 && e1.some(e => e.type === 'debt-start'), 'into debt'); B.state = 80; ok(run(B, 2).some(e => e.type === 'debt-out') && B.coins >= 0, 'and out');
});

check('a debt has a floor and a way out, and the chest looks ahead', () => {
  const { rulers, rule } = require('../sim/rulers.js')(R), T = R.TUNE, big = S => [...S.areas].sort((a, b) => R.pops.people(b) - R.pops.people(a)), saves = (S, x) => R.laws.coins(S, x.law, x.to);
  // Restraint: high tax, five landskap above it, nothing built, only laws that cost nothing
  const strict = { ...rulers.careful, hearing: () => 'wait', crowd: () => null, bill: (S, can) => can.filter(x => saves(S, x) >= 0).sort((x, y) => saves(S, y) - saves(S, x))[0], land: S => (S.tax < 1 && R.pull(S, null, 'tax', 1).ok) || big(S).some(a => !a.step && R.pull(S, a.id, 'step', 1).ok) };
  const months = []; for (let g = 1; g <= 6; g++) for (const year of [1954, 1960]) {
    const S = game(g); let i = 0, was = 0, hurt = 0; while (S.year < year) { rule(S, rulers.reckless, i++); was = S.trust; R.tick(S); ok(S.coins >= T.floor, 'never below the floor'); if (S.coins === T.floor) hurt++; } ok(hurt > 6 && !S.over, 'a wild ruler gets there, and it goes on');
    if (S.coins < T.credit) { const x = R.gov.thrift(S), best = Math.max(...R.gov.moves(S).map(x => saves(S, x))); ok(best <= 1 || (x && saves(S, x) > 1 && R.laws.open(S).some(y => y.law === x.law && y.to === x.to)), 'a law that saves is open'); }
    let m = 0; while (S.coins < 0 && m < 200) { rule(S, strict, i++); R.tick(S); m++; } months.push(m);
  }
  months.sort((a, b) => a - b); console.log('     out of the deepest debt with tax and restraint, in months: ' + months.join(' ')); ok(months.at(-1) <= 60 && months[6] <= 24, 'a few years at most');
  const D = game(); D.coins = T.floor; D.state = 400; const t = D.trust; R.budget.settle(D); ok(D.coins === T.floor && near(D.trust, t - T.floorTrust), 'a month at the floor costs trust');
  let seen = 0; for (let g = 1; g <= 6; g++) for (const [state, coins] of [[140, 200], [150, 548], [115, 60], [98, 120]]) { const S = game(g); S.state = state; S.coins = coins; const was = JSON.stringify(S), f = R.budget.forecast(S); ok(JSON.stringify(S) === was, 'looking changes nothing'); S.asks = []; S.nextAsk = 1e9; const C = R.copy(S); let m = 0; while (C.coins >= 0 && m < 13) { R.tick(C); m++; } ok(f ? f.months === m && m <= 12 : m > 12, 'the month it says'); if (f) { seen++; ok(f.why === 'crown', 'the state grew most'); } } ok(seen > 5, 'warned');
});

// P2a's checks 1, 2 and 3
check('laws: the preview comes true, readings, hearings, promises', noAsks(() => {
  const three = seed => { const S = game(seed); S.coins = 400; R.gov.form(S, IDS.slice(0, 3)); return S; }, reading = R.luck;
  let n1 = 0; for (let g = 1; g <= 12; g++) for (const x of R.laws.open(three(g))) for (const coins of [400, -60]) { // every open step, all readings won
    const S = three(g); S.coins = coins; const was = JSON.stringify(S), p = R.laws.preview(S, x.law, x.to), what = [g, x.law, x.to, coins].join(' '); ok(JSON.stringify(S) === was, what + ': the preview changes nothing');
    const Z = copy(S); law(Z, x.law, x.to); ok(near(R.budget.net(Z) - R.budget.net(S), p.coins), what + ': coins'); for (const k of KEYS) { const a = S.areas[3], b = Z.areas[3]; ok(close(R.pops.goal(Z, b, k) - R.pops.goal(S, a, k), p.pops[k].living + (R.pops.parts(Z, b, k)[0].points - R.pops.parts(S, a, k)[0].points)), what + ': living of ' + k); }
    if (p.price && p.price > coins) { ok(R.laws.why(S, x.law, x.to) === 'coins' && !R.laws.lay(S, x.law, x.to) && !S.bill && S.coins === coins, what + ': no coins, no law'); continue; }
    ok(p.price === Math.round(R.LAWTUNE.start * Math.max(0, -p.coins)), what + ': its price'); const mem = S.areas[0].pops.shop.mem; ok(R.laws.lay(S, x.law, x.to) && near(S.bill.odds, p.odds) && R.laws.why(S, x.law, x.to) === 'busy' && R.laws.lay(S, x.law, x.to) === false && near(S.coins, coins - p.price), what + ': on the table, paid once'); R.luck = () => 0; let m = 0; while (S.bill && m < 60) { R.tick(S); m++; } R.luck = reading; n1++;
    ok(S.law[x.law].at === x.to && Math.abs(m - p.months) <= 1, `${what}: law after ${m} months, said ${p.months}`); ok(Math.sign(S.areas[0].pops.shop.mem - mem) === Math.sign(p.pops.shop.like), what + ': friends are glad, foes sulk');
  }
  ok(n1 > 60, 'tried ' + n1);
  // The odds are the odds: how often a reading is lost
  let lost = 0, said = 0, N = 0; for (let g = 1; g <= 400; g++) { const S = three(g), x = R.laws.open(S)[g % R.laws.open(S).length]; R.laws.lay(S, x.law, x.to); while (S.bill && !S.bill.step && !S.hearing) R.tick(S); if (!S.bill) continue; N++; said += 1 - S.bill.odds; if (S.hearing) lost++; } ok(Math.abs(lost - said) < 0.08 * N, `readings lost: ${lost}, by the odds ${said.toFixed(0)}, of ${N}`);
  // A hearing holds the clock, and each answer does what it says
  const held = g => { const S = three(g); R.luck = () => 1; const x = R.laws.open(S)[0]; R.laws.lay(S, x.law, x.to); let ev = [], t = 0; while (!S.hearing) { t = S.trust; ev = R.tick(S); } R.luck = reading; ok(t - S.trust > R.LAWTUNE.stood - 1.5, 'and trust is hurt'); ok(ev.some(e => e.type === 'hearing' && R.GROUPS.some(q => q.id === e.group)), 'a group stands up, never a party'); return S; }; let promised = 0;
  for (let g = 1; g <= 20; g++) {
    const H = held(g), was = JSON.stringify(H), b = H.bill, G = R.GROUPS.find(q => q.id === H.hearing.group); ok(R.gov.heard(H, G, b) < 0, 'and one that loses by it'); ok(!R.tick(H).length && JSON.stringify(H) === was, 'the clock stands still'); ok(R.laws.answer(H, 'dance') === false, 'only four answers'); const again = () => JSON.parse(was); ok(R.preview(H, 'skane', 'step', 1).own.to !== 0 && JSON.stringify(H) === was, 'other previews still work');
    let S = again(); ok(R.laws.answer(S, 'mend') && S.coins === H.coins - R.LAWTUNE.mend && S.bill.step === 1 && !S.hearing, 'made up for'); S = again(); S.coins = -170; ok(R.laws.answer(S, 'mend') === false && S.hearing, 'not past the line of the bank');
    S = again(); ok(R.laws.answer(S, 'force') && near(S.trust, H.trust - R.LAWTUNE.force) && S.areas[0].pops.shop.mem <= H.areas[0].pops.shop.mem, 'forced');
    S = again(); for (let i = 1; i <= 3; i++) { ok(R.laws.answer(S, 'wait') && !S.hearing, 'waits'); if (i < 3) { ok(S.bill.stuck === i && S.bill.step === 0 && S.bill.p === 0, 'the reading starts over'); R.luck = () => 1; while (!S.hearing) R.tick(S); R.luck = reading; } } ok(!S.bill && S.law[b.law].at !== b.to, 'three waits and it falls');
    S = again(); const pr = S.hearing.promise; if (!pr) { ok(R.laws.answer(S, 'promise') === false, 'nothing to promise'); continue; } promised++; R.laws.answer(S, 'promise'); ok(S.owed.filter(o => o.promise).length === 1 && R.laws.open(S).some(x => x.law === pr.law && x.to === pr.to), 'what you promised is open'); S.bill = null;
    const K = copy(S); K.owed.find(o => o.promise).left = 3; const Z = copy(K); Z.owed = []; let ev = run(K, 3); run(Z, 3); ok(ev.some(e => e.type === 'promise-broken') && !K.owed.some(o => o.promise) && K.trust < Z.trust - 7, 'broken: trust and bad memory'); R.luck = () => 0; ok(R.laws.lay(S, pr.law, pr.to), 'laid'); ev = []; for (let i = 0; i < 40 && S.bill; i++) ev.push(...R.tick(S)); R.luck = reading; ok(ev.some(e => e.type === 'promise-kept') && !S.owed.some(o => o.promise), 'kept');
  }
  ok(promised > 3, 'promises tried: ' + promised);
  const S = three(3); S.trust = 10; ok(R.laws.open(S).every(x => R.laws.why(S, x.law, x.to) === (S.gov.some(p => R.gov.stance(S, p, x.law, x.to) > 0) && S.gov.every(p => R.gov.stance(S, p, x.law, x.to) > 0 || !S.parties[p].stance[x.law]) || (y => y.law === x.law && y.to === x.to)(R.gov.back(S)) ? null : 'trust')) && R.laws.open(S).some(x => !R.laws.why(S, x.law, x.to)), 'below 20 only what a partner wants and no other has a word against, or the way back'); S.trust = 60; ok(R.laws.open(S).every(x => R.laws.why(S, x.law, x.to) === null) && R.laws.why(S, 'week', 2) === 'shut', 'else all that is open');
  const m35 = (S.trust = 36, R.laws.months(S)); S.trust = 12; ok(R.laws.months(S) > m35, 'poor trust: readings crawl'); const E0 = game(); ok(R.laws.open(E0).length === 3 && R.laws.open(E0).every(x => !R.laws.why(E0, x.law, x.to) || R.laws.why(E0, x.law, x.to) === 'coins'), 'without a government the three steps people want most are open');
  { // Two parties swapped, and one that is silent: the odds belong to the data, not to the slot
    const S = three(9), Z = copy(S), [a, b] = [IDS[0], IDS[3]], sw = p => p === a ? b : p === b ? a : p; S.seats[a] = 31; S.seats[b] = 9; Z.seats[a] = 9; Z.seats[b] = 31; for (const f of ['parties', 'support', 'programme']) { const x = Z[f][a]; Z[f][a] = Z[f][b]; Z[f][b] = x; } Z.gov = S.gov.map(sw);
    ok(R.gov.moves(S).every(x => near(R.laws.odds(S, x.law, x.to), R.laws.odds(Z, x.law, x.to)) && R.laws.why(S, x.law, x.to) === R.laws.why(Z, x.law, x.to)), 'swapped slots swap'); ok(!/['"`]p\d['"`]|\.p[1-9]\b/.test(['laws', 'rules', 'budget', 'pops', 'asks', 'ticker', 'save'].map(f => require('fs').readFileSync(`${__dirname}/../../game/js/${f}.js`, 'utf8')).join()), 'no rule names a slot');
    const p = IDS[2], x = R.gov.moves(S).find(x => R.gov.stance(S, p, x.law, x.to)); S.parties[p].stance[x.law] = null; S.parties[p].ask = {}; const o = R.laws.odds(S, x.law, x.to); S.seats[p] = 0; ok(near(o, R.laws.odds(S, x.law, x.to)) && R.laws.preview(S, x.law, x.to).parties[p] === 0, 'a silent party counts for nobody'); }
  let far = 0; for (let g = 1; g <= 6; g++) { const S = three(g); S.coins = 120; S.nextVote = S.moveWait = 1e9; for (let i = 0; i < 60; i++) { for (const o of S.owed) o.left = 9; R.tick(S); } far = Math.max(far, Math.abs(S.trust - R.gov.worth(S, S.gov).trust)); } ok(far < 4, 'trust ends where worth says, after 5 quiet years: ' + far);
}));

check('moods and faces', noAsks(() => {
  const at = (face, mood) => R.mood.faceAt({ face }, mood).id, k = T.mood.sticky;
  for (const [lo, hi, line] of [['sulk', 'grumpy', 20], ['grumpy', 'calm', 34], ['calm', 'happy', 80]]) ok(at(lo, line + k - 0.01) === lo && at(lo, line + k) === hi && at(hi, line - k) === hi && at(hi, line - k - 0.01) === lo, 'no flicker at ' + line);
  ok(at('happy', 5) === 'sulk' && at('sulk', 90) === 'happy', 'more than one step at once');
  const S = game(), a = R.area(S, 'skane'); R.pops.remember(a, 'old', -60); ok(a.pops.old.mem === -R.POPRULES.memMax, 'memory has an end'); run(S, 17); ok(Math.abs(a.pops.old.mem + R.POPRULES.memMax / 2) < 0.5, 'and is half gone after 17 months');
  R.pull(S, null, 'tax', 1); R.pull(S, 'skane', 'step', 1); const ev = run(S, 36); ok(a.face !== 'calm' && ev.some(e => e.type === 'mood-down' && e.area === 'skane'), 'high tax twice over is not borne');
  const t = R.budget.taxOf(S, a), pay = R.mood.face(a).pay; a.face = 'calm'; ok(pay < 1 && near(t, R.budget.taxOf(S, a) * pay), 'and they pay less');
  const C = game(); C.coins = 800; run(C, 2); ok(R.pops.why(C, C.areas[0], 'work').find(x => x.icon === 'chest').points < -15, 'coins heaped up weigh on everybody');
  const G = game(), b = R.area(G, 'narke'); law(G, 'care', 1); law(G, 'homes', 1); law(G, 'pension', 1); G.coins = 150; R.pull(G, 'narke', 'project', 'clinic'); let glad = false; for (let i = 0; i < 48; i++) { R.tick(G); glad = glad || KEYS.some(q => R.pops.face(b, q) === 'happy'); } ok(glad, 'good care makes somebody happy');
}));

check('partners wait for their law; election day holds the clock', () => {
  const S = game(6); R.gov.form(S, IDS.slice(0, 2)); ok(S.owed.length === 2 && S.owed.every(o => !o.promise && S.programme[o.party].includes(o.law) && o.left === R.LAWTUNE.partner), 'each expects one law');
  const L = copy(S), x = R.laws.open(L).find(x => x.by.length && !R.laws.why(L, x.law, x.to)); for (let i = 0; i < 6; i++) R.tick(L); L.coins = 400; R.luck = (r => () => 0)(R.luck); ok(R.laws.lay(L, x.law, x.to), 'laid'); while (L.bill) R.tick(L); R.luck = LUCK; R.tick(L); ok(L.owed.find(o => o.party === x.by[0]).left >= R.LAWTUNE.partner - 1, 'who got it waits anew');
  const gone = []; for (let i = 0; i < 50; i++) for (const e of R.tick(S)) if (e.type === 'gov-walk') gone.push(e.party); ok(gone.length >= 1 && gone.every(p => !S.gov.includes(p)) && !S.govWait, 'who got nothing walks out, and you may form anew at once');
  { const W = game(6); R.gov.form(W, IDS.slice(0, 2)); const ev = []; let ok1 = true; for (let i = 0; i < 50; i++) for (const e of R.tick(W)) { if (/^gov-w/.test(e.type)) ev.push([e, i]); } for (const [e, i] of ev) if (e.type === 'gov-walk') ok1 = ok1 && ev.some(([w, j]) => w.type === 'gov-warn' && w.party === e.party && i - j >= R.LAWTUNE.warn - 1) && Number.isFinite(e.seats) && typeof e.held === 'boolean'; ok(ev.some(x => x[0].type === 'gov-walk') && ok1, 'nobody walks out without a warning half a year before');
    const w = R.gov.waits(copy(S0(6))); ok(w.length === 2 && w[0].left <= w[1].left && w.every(x => x.law && !x.warned), 'what the partners wait for'); }
  // At low trust there is always something to do: any government or none, any chest, also when nobody wants anything
  let stuck = []; for (let g = 1; g <= 12; g++) for (const set of [[], IDS.slice(0, 1), IDS.slice(1, 3), IDS.slice(0, 4), IDS]) for (const t of [6, 17, 21, 34]) for (const c of [-900, 0, 300]) for (const mute of [0, 1]) { const S = game(g); if (set.length) R.gov.form(S, set); S.trust = t; S.coins = c; if (mute) { for (const p of IDS) for (const l of R.LAWS) S.parties[p].stance[l.id] = null; R.gov.write(S, true); }
    const x = R.laws.open(S).find(x => !R.laws.why(S, x.law, x.to)); if (!x || !R.laws.lay(S, x.law, x.to)) { stuck.push([g, set.length, t, c, mute]); continue; } R.luck = () => 0; let ev = [], n = 0; while (S.bill && n++ < 40) ev.push(...R.tick(S)); R.luck = LUCK; if (!ev.some(e => e.type === 'law-pass')) stuck.push([g, set.length, t, c, mute, ev.map(e => e.type).filter(t => /law/.test(t)).join()]); }
  ok(!stuck.length, 'low trust, always something to do: ' + stuck.length + ' ' + JSON.stringify(stuck.slice(0, 6)));
  const V = game(7); R.gov.form(V, IDS.slice(0, 3)); let ev = [], n = 0; while (R.vote.due(V) !== 'vote') { ev.push(...month(V)); n++; } const was = JSON.stringify(V); ok(n === R.vote.dates(V)[0].at - (R.eraOf(V).start.year * 12 + R.eraOf(V).start.month - 1) && ev.filter(e => e.type === 'campaign').length === 1 && ev.filter(e => e.type === 'election').length === 1 && !month(V).length && JSON.stringify(V) === was, 'a campaign, then a day that waits for the count'); R.vote.count(V); ok(month(V) && JSON.stringify(V) !== was, 'then it goes on');
});

check('low trust by your own doing is not paid back', () => {
  const real = R.luck, at = (g, t) => { const S = game(g); R.gov.form(S, IDS.slice(0, 3)); S.trust = t; S.coins = 200; S.owed = []; S.nextVote = S.moveWait = 1e9; return S; };
  // The same law, readings all won, forced from 38 or fallen to the same trust by bad luck
  const end = (g, own, broken) => {
    const S = at(g, 38), x = R.gov.back(Object.assign(copy(S), { trust: 30 })); if (!x) return null; S.bill = { law: x.law, to: x.to, back: false, step: 0, p: 1, stuck: 0, odds: 0.5 };
    if (broken) { S.bill = null; S.owed = own ? [{ party: null, group: R.GROUPS[0].id, law: x.law, to: 99, left: 1, promise: true }] : []; R.laws.tick(S); if (!own) S.trust -= R.LAWTUNE.broken; R.luck = () => 0; R.laws.lay(S, x.law, x.to); }
    else { S.hearing = { group: R.GROUPS[0].id, promise: null }; if (own) R.laws.answer(S, 'force'); else { S.trust -= R.LAWTUNE.force; S.hearing = null; } R.luck = () => 0; if (!own) S.bill.p = 1; }
    for (let i = 0; i < 40 && S.bill; i++) R.laws.tick(S); R.luck = real; return S;
  };
  let n = 0; for (let g = 1; g <= 8; g++) for (const broken of [false, true]) { const A = end(g, true, broken), B = end(g, false, broken); if (!A || !B) continue; n++; ok(!A.bill && !B.bill && B.trust - A.trust > 4, `what you threw away stays away: ${A.trust.toFixed(1)} against ${B.trust.toFixed(1)}`); ok(!B.guilt && B.trust > 35, 'bad luck is helped'); ok(A.trust < 31, 'the price of it stands');  }
  ok(n > 8, 'seen often enough: ' + n);
  const S = at(1, 28), y = R.gov.back(S); S.guilt = 8; for (const c of [-900, 0, 5, 300]) { S.coins = c; const p = R.laws.price(S, y.law, y.to); ok(p <= Math.max(0, c) && R.laws.why(S, y.law, y.to) === null, 'always something to do'); }
  const Q = at(2, 60); Q.guilt = 8; delete S.guilt; R.laws.tick(Q); R.laws.tick(S); ok(Q.guilt < 8 && !S.guilt, 'it fades, and an old save has none'); for (let i = 0; i < 90; i++) R.laws.tick(Q); ok(Q.guilt === 0, 'forgotten in the end');
});

check('news of laws, and the way back from low trust', () => {
  const S = game(8); S.coins = 400; R.gov.form(S, IDS.slice(0, 3)); const x = R.laws.open(S)[0], p = R.laws.preview(S, x.law, x.to), card = e => e && e.law === x.law && e.to === x.to && KEYS.every(k => near(e.pops[k].like, p.pops[k].like) && near(e.pops[k].living, p.pops[k].living));
  const A = copy(S); R.laws.lay(A, x.law, x.to); R.luck = () => 0; let ev = [], keys = new Set(), fresh = 0; const key = y => y.law + y.to; R.tick(A); let was = R.laws.open(A).map(key);
  for (let i = 0; i < 40; i++) { const l = R.tick(A), now = R.laws.open(A).map(key), add = now.filter(y => !was.includes(y)), e = l.filter(e => e.type === 'open-new'); ok(e.length === (add.length ? 1 : 0) && (!add.length || e[0].laws.map(key).join() === add.join()), 'open-new names what opened'); fresh += add.length; was = now; ev.push(...l); } R.luck = LUCK; ok(fresh > 0, 'something opened');
  const won = ev.find(e => e.type === 'law-pass'); ok(card(won) && won.passed === true, 'a law that passes says what it does to each kind');
  const B = copy(S); R.laws.lay(B, x.law, x.to); R.luck = () => 1; let fell; for (let i = 0; i < 60 && !fell; i++) { if (B.hearing) fell = R.laws.answer(B, 'wait').events.find(e => e.type === 'law-fell'); else R.tick(B); } R.luck = LUCK; ok(card(fell) && fell.passed === false, 'and one that falls what it would have done');
  // Below 35: a law the whole government wants is open, free to lay and fast; below 20 a new government costs nothing
  const C = copy(S); C.trust = 18; C.gov = []; R.gov.form(C, IDS.slice(0, 1)); C.coins = 0; const w = R.laws.open(C).find(y => R.gov.united(C, y)); ok(w && R.laws.price(C, w.law, w.to) === 0 && R.laws.why(C, w.law, w.to) === null && R.laws.months(C, w.law, w.to) <= 9, 'the way back'); R.gov.form(C, IDS.slice(1, 3)); ok(C.trust === 18, 'a new start is free'); C.trust = 25; C.govWait = 0; R.gov.form(C, IDS.slice(0, 1)); ok(C.trust === 25 - R.LAWTUNE.rebuild, 'but not above 20');
  const { rulers, rule } = require('../sim/rulers.js')(R), months = []; for (let g = 1; g <= 36; g++) { const Z = game(g); let i = 0; while (Z.trust >= 20 && i < 200) { rule(Z, rulers.greedy, i++); R.tick(Z); } const at = i; while (Z.trust < 35 && i < at + 100) { rule(Z, rulers.careful, i++); R.tick(Z); } months.push(i - at); } months.sort((a, b) => a - b); console.log('     back above 35 after a greedy start, in months: ' + months.join(' ')); ok(months[18] <= 14, 'about a year');
});

check('requests and streak', () => {
  let seen = 0, worst = 0; const who = {};
  for (let g = 1; g <= 12; g++) {
    const S = game(g), last = {}; if (g % 4 === 1) for (const a of S.areas.slice(0, 5)) R.pull(S, a.id, 'step', 1); let when = 0, m = 0;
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
  ok(G('step', 0, 'step', 0) && G('step', 0, 'step', -1) && !G('step', 0, 'step', 1) && G('project', 'homes', 'project', 'homes') && !G('project', 'homes', 'project', 'school') && !G('project', 'homes', 'step', -1), 'that grants it, and for tax a lower one too');
  const S = game(); S.nextAsk = 1e9; S.coins = 900; const pull = (id, l, c) => R.pull(S, id, l, c).events.map(e => e.type).join();
  pull('narke', 'step', -1); ok(S.streak === 0 && S.last === 'narke', 'the first kind thing only starts it'); pull('gotland', 'step', -1); ok(S.streak === 0, 'far away does not count'); pull('oland', 'project', 'homes'); ok(S.streak === 1, 'next door does');
  pull('smaland', 'step', 1); ok(S.streak === 1 && S.last === 'oland', 'unkind neither counts nor breaks'); ok(pull('smaland', 'project', 'clinic') === 'project-start,streak' && S.streak === 2, 'two in a row get a line'); S.streakMax === 12 || ok(false, 'ring');
  run(S, 11); ok(S.streak === 2, 'holds 11'); R.tick(S); ok(S.streak === 1 && S.streakLeft === 3, 'drops at 12'); run(S, 3); ok(S.streak === 0 && S.best === 2, 'gone 3 later, the best stays'); run(S, 9); ok(S.streak === 0, 'never below 0');
});

// Step 2's check 4
check('save and reload, the same luck', () => {
  const store = {}, fake = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const put = v => Object.defineProperty(globalThis, 'localStorage', { value: v, configurable: true, writable: true }), had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  put(fake); let s = 5; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  ok(R.save.read() === null && R.save.best() === 0, 'nothing saved yet'); let held = 0;
  for (let g = 0; g < 10; g++) {
    let S = game(100 + g), L = copy(S), loads = 0; // L is reloaded now and then, S never
    while (!S.over) {
      if (!S.gov.length || (S.month === 6 && rnd() < 0.2)) { const set = IDS.filter(() => rnd() < 0.5); ok(JSON.stringify(R.gov.form(S, set)) === JSON.stringify(R.gov.form(L, set)), 'the same government'); }
      if (S.hearing) { held++; if (rnd() < 0.5) { R.save.write(L); L = R.save.read(); } ok(L.hearing && L.hearing.group === S.hearing.group, 'the hearing came back'); const how = ['mend', 'promise', 'force', 'wait'][Math.floor(rnd() * 4)], a = R.laws.answer(S, how), b = R.laws.answer(L, how); ok(JSON.stringify(a) === JSON.stringify(b), 'the same outcome'); if (!a) { R.laws.answer(S, 'wait'); R.laws.answer(L, 'wait'); } }
      const can = R.laws.open(S); if (can.length && rnd() < 0.3) { const x = can[Math.floor(rnd() * can.length)]; R.laws.lay(S, x.law, x.to); R.laws.lay(L, x.law, x.to); }
      if (rnd() < 0.4) { const [l, c] = CHOICES[Math.floor(rnd() * 9)], id = l === 'tax' ? null : S.areas[Math.floor(rnd() * 25)].id, a = R.pull(S, id, l, c), b = R.pull(L, id, l, c); ok(JSON.stringify(a) === JSON.stringify(b), 'the same answer'); R.ticker.filter(a.events, S); R.ticker.filter(b.events, L); }
      if (rnd() < 0.1 || S.cards.length) { ok(R.save.write(L), 'written'); L = R.save.read(); loads++; ok(L && JSON.stringify(L) === JSON.stringify(S), 'back as it was'); }
      if (S.cards.length && rnd() < 0.5) { ok(L.cards.join() === 'merge-1968', 'the open card came back, once'); R.closeCard(S, 'merge-1968'); R.closeCard(L, 'merge-1968'); R.save.write(L); ok(!R.save.read().cards.length, 'a closed card stays closed'); }
      const a = R.tick(S), b = R.tick(L); ok(JSON.stringify(a) === JSON.stringify(b), 'the same month'); ok(JSON.stringify(R.ticker.filter(a, S)) === JSON.stringify(R.ticker.filter(b, L)), 'the same lines');
      ok(!b.some(e => e.type === 'change') || (L.year === 1968 && L.month === 1), 'no card twice');
    }
    R.save.write(L); L = R.save.read(); ok(L.over && JSON.stringify(L) === JSON.stringify(S) && !R.tick(L).length, 'after the last month too'); ok(loads > 5, 'reloaded'); ok(R.save.best() >= S.best, 'the best streak is kept');
  }
  ok(held > 5, 'hearings: ' + held); const best = R.save.best(); R.save.write(game()); ok(best > 0 && R.save.best() === best, 'a new reign keeps the best ever'); R.save.clear(); ok(R.save.read() === null && R.save.best() === best, 'cleared');
  { // a reign of version 4 goes on, without what this version doesn't know, and with its next election still to come
    const O = game(4); R.gov.form(O, IDS.slice(0, 2)); run(O, 100); for (const f of ['tour', 'pledge', 'terms', 'nextVote', 'votes', 'votesWas', 'move', 'moveWait', 'moved', 'strike', 'talked']) delete O[f]; O.v = 4; O.owed = []; O.areas[0].projects = [{ kind: 'nursery', left: 0, pop: null }, { kind: 'homes', left: 0, pop: null }]; localStorage.setItem('itr_save', JSON.stringify({ v: 4, S: O }));
    const S = R.save.read(); ok(S && S.v === 5 && S.year === O.year && S.coins === O.coins && S.areas[0].projects.length === 1 && S.owed.length === S.gov.length && !R.vote.due(S), 'an older reign goes on'); if (S) { let n = 0; for (let i = 0; i < 60; i++) if (R.tick(S).some(e => e.type === 'election')) n++; ok(n >= 1 && Number.isFinite(S.coins), 'and votes'); ok(R.save.write(S) && R.save.read(), 'and is saved as a new one'); }
    const U = game(5); U.areas[0].projects = [{ kind: 'moose', left: 0, pop: null }]; run(U, 3); ok(U.areas.every(a => KEYS.every(k => Number.isFinite(a.pops[k].n) && Number.isFinite(R.pops.goal(U, a, k)))), 'an unknown building gives nothing');
  }
  const good = { v: 5, S: game() }; for (const [bad, why] of [['{oh', 'broken'], ['null', 'null'], ['7', 'a number'], [JSON.stringify({ ...good, v: 3 }), 'an old one'], [JSON.stringify({ v: 5, S: { ...good.S, v: 3 } }), 'old inside'], [JSON.stringify({ v: 5, S: { ...good.S, law: {} } }), 'without laws'], [JSON.stringify({ v: 5 }), 'empty'], [JSON.stringify({ v: 5, S: { ...good.S, pack: 'mars' } }), 'another land'], [JSON.stringify({ v: 5, S: { ...good.S, areas: [{ id: 'uppsala', size: 1, mood: 1 }] } }), 'an unknown area'], [JSON.stringify({ v: 5, S: { ...good.S, areas: good.S.areas.map(a => ({ ...a, pops: undefined })) } }), 'without people'], [JSON.stringify({ v: 5, S: { ...good.S, coins: null } }), 'no coins']]) { store.itr_save = bad; ok(R.save.read() === null, 'a save that is ' + why + ' is left alone'); }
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
  for (const c of ['homes', 'school', 'clinic']) { S.coins = 900; R.pull(S, 'town', 'project', c); R.pull(S, 'ring', 'project', c); run(S, 10); }
  run(S, 23); S.coins = 900; R.pull(S, 'town', 'project', 'homes'); R.pull(S, 'ring', 'step', -1);
  let ev = run(S, 6); ok(S.year === 5 && S.month === 12 && S.areas.length === 3 && !ev.some(e => e.type === 'change'), 'still three the month before');
  const G = copy(S), real = R.applyChanges; R.applyChanges = () => []; R.tick(G); R.applyChanges = real;
  const people = total;
  ev = R.tick(S); ok(ev.filter(e => e.type === 'change').length === 1, 'the event');
  ok(S.areas.length === 2 && !R.area(S, 'town') && S.links.join('|') === 'ring,field', 'one area, no loose links');
  ok(near(people(S), people(G)) && near(k.size, 100 * R.pops.people(k) / k.start) && near(k.pops.old.n, R.area(G, 'town').pops.old.n + R.area(G, 'ring').pops.old.n) && near(k.weight, 2), 'nobody is lost, weights add up'); ok(near(S.coins, G.coins), 'coins stay');
  ok(k.step === -1 && k.stepWait === R.area(G, 'ring').stepWait, 'the one that stays keeps its mark');
  ok(k.projects.length === 4 && k.projects.every(p => p.left === 0), 'four buildings stay, those that stand first: ' + JSON.stringify(k.projects));
  ok(k.history.length === T.history && near(k.history.at(-1), k.size), 'the graph ends at the new size');
  ok(R.preview(S, 'town', 'step', -1) === null && R.can(S, 'town', 'step', -1).why === 'unknown', 'the town is gone, nothing breaks');
  ok(!run(S, 100).some(e => e.type === 'change'), 'only once'); delete R.packs.mergeland; T.stateCost = state; T.ask.max = 3;
});

check('10 the end', () => {
  const S = game(), ev = run(S, 323); ok(!S.over && S.year === 1976 && S.month === 12, 'December 1976'); R.tick(S);
  ok(S.over && S.year === 1976 && S.month === 12, 'over after it'); const was = JSON.stringify(S);
  ok(!run(S, 5).length && !R.pull(S, 'uppland', 'step', -1).ok && R.laws.lay(S, 'week', 1) === false && JSON.stringify(S) === was, 'nothing moves after the end');
  const N = game(); ok(N.year === 1950 && N.areas.length === 25 && !R.tick(N).some(e => e.type === 'change'), 'a new game starts clean');
});

check('events and history', () => {
  const types = new Set(['project-start', 'project-done', 'grow', 'shrink', 'moving', ...KEYS.flatMap(k => ['up', 'down', 'more', 'less'].map(x => `pop-${x}-${k}`)), 'chest-low', 'chest-full', 'debt-start', 'debt-out', 'bank-no', 'state-grows', 'streak', 'open-new', 'ask', 'ask-yes', 'ask-no', 'mood-up', 'mood-down', 'idle', 'change']);
  const fresh = ['nation-low', 'nation-normal', 'nation-high', 'law-lay', 'law-read', 'law-pass', 'law-fell', 'law-dropped', 'hearing', 'promise', 'promise-kept', 'promise-broken', 'gov-new', 'gov-walk', 'gov-warn', 'campaign', 'pledge', 'election', 'move-start', 'move-grow', 'move-turn', 'move-won', 'move-home', 'strike', 'strike-over', 'trust-low', 'trust-lost', 'trust-back', 'hand-done', 'turn-loyal', 'turn-angry']; for (const t of ['tax-low', 'tax-normal', 'tax-high', ...fresh]) types.add(t);
  let s = 7; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, seen = new Set();
  for (let g = 0; g < 40; g++) {
    const S = game(g);
    while (!S.over) {
      const [l, c] = CHOICES[Math.floor(r() * 9)], a = S.areas[Math.floor(r() * S.areas.length)], ev = g ? R.pull(S, l === 'tax' ? null : a.id, l, c).events : [];
      if (g > 1) { if (!S.gov.length || r() < 0.02) ev.push(...R.gov.form(S, IDS.filter(() => r() < 0.5)).events); if (S.hearing) { const how = ['mend', 'promise', 'force', 'wait'][Math.floor(r() * 4)]; ev.push(...(R.laws.answer(S, how) || R.laws.answer(S, 'wait')).events); } const can = R.laws.open(S), x = can[Math.floor(r() * can.length)]; if (x) { const d = R.laws.lay(S, x.law, x.to); if (d) ev.push(...d.events); } }
      if (g > 1 && S.tour && !S.pledge && r() < 0.2 && R.laws.open(S).length) { const x = R.laws.open(S)[0]; ev.push(...R.vote.pledge(S, x.law, x.to).events); }
      if (g > 1 && r() < 0.05) R.hands.give(S, a.id, KEYS[Math.floor(r() * 8)], ['teach', 'move', 'home', 'listen'][Math.floor(r() * 4)]);
      ev.push(...R.tick(S));
      for (const e of ev) { seen.add(e.type); ok(types.has(e.type), 'type ' + e.type); ok(!e.area || E.areas.some(x => x.id === e.area), 'area'); }
      for (const x of S.areas) ok(x.history.length <= T.history && x.size > 10 && x.size < 400, 'size ' + x.size);
      ok(S.areas.every(x => near(x.size, x.history.at(-1))), 'history ends at the size');
    }
  }
  const missing = [...types].filter(t => !seen.has(t)); ok(missing.every(t => t === 'idle' || t.startsWith('pop-')) && missing.length < 14, 'never seen: ' /* requests leave no 8 silent months */ + missing);
  if (R.lines) for (const t of [...types, 'grow-many', 'shrink-many']) if (!fresh.includes(t)) ok(t === 'change' || t === 'open-new' || R.lines[t], 'no lines for ' + t);
  const due = fresh.filter(t => !R.lines[t]); if (due.length) console.log('     waiting for the Writer, lines for: ' + due.join(', '));
  ok(Object.values(R.lines).flat().every(l => !/\{(?!area\}|to\}|law\}|group\}|party\})/.test(l)), 'no unknown words to fill in');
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
        const a = S.areas[Math.floor(rnd() * 25)], [l, c] = CHOICES[Math.floor(rnd() * 9)], ev = R.pull(S, l === 'tax' ? null : a.id, l, c).events;
        ok(F(ev, S).length === ev.length, 'replies pass'); if (ev[0] && ev[0].area) named[a.id] = S.year * 12 + S.month;
      }
      const ev = R.tick(S), now = S.year * 12 + S.month, out = F(ev, S).filter(x => !/^(chest|debt|trust|campaign|election|move|strike|turn|hand-done)/.test(x.type));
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
