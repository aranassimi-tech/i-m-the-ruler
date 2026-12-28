// A quick model of the pop core in docs/pops-design.md. Run: node tools/sim/popsim.js   (a few seconds)
// EVERY NUMBER IS A GAME NUMBER. The start mixes are dealt by a seed: they are not any real landskap's figures.
'use strict';
const R = require('../load.js')(), E = R.packs.sweden.eras.folkhemmet, MONTHS = 324, REIGNS = 20;
const IDS = E.areas.map(a => a.id), NB = IDS.map(id => E.links.filter(l => l.a === id || l.b === id).map(l => IDS.indexOf(l.a === id ? l.b : l.a)));
const P = ['farm', 'hand', 'work', 'office', 'staff', 'owner', 'home', 'old'], [FARM, HAND, WORK, OFFICE, STAFF, OWNER, HOME, OLD] = P.keys();
const PAY = [44, 36, 54, 66, 58, 84, 44, 34];              // income index at the start
const POWER = [1.3, 0.7, 1, 1.3, 1.1, 2.5, 0.6, 0.7];      // clout per person
const VOICE = { countryside: [1, .5, 0, 0, 0, 0, 0, 0], works: [0, .5, 1, 0, 0, 0, 0, 0], offices: [0, 0, 0, 1, 1, 0, 0, 0], shops: [0, 0, 0, 0, 0, 1, 0, 0], homes: [0, 0, 0, 0, 0, 0, 1, 1] };
// Each law: options in a row, where it starts, and per option: like[8] (for or against), sol[8] (living standard), cost a month, growth a year, income share
const o = (like, sol, cost = 0, grow = 0, inc = 0) => ({ like, sol, cost, grow, inc }), Z = [0, 0, 0, 0, 0, 0, 0, 0];
const LAWS = {
  week: { at: 0, opt: [o(Z, Z), o([-1, 1, 2, 1, 1, -2, 0, 0], [-1, 2, 3, 2, 2, -3, 1, 0], 0, -.001, -.01), o([-2, 1, 3, 1, 1, -4, 0, 0], [-2, 3, 5, 3, 3, -6, 1, 0], 0, -.003, -.03)] },
  pension: { at: 0, opt: [o(Z, Z), o([1, 1, 1, 0, 0, -1, 1, 3], [0, 0, 1, 0, 0, 0, 1, 8], 9), o([-1, 0, 2, 2, 1, -3, 1, 4], [0, 1, 2, 3, 2, -1, 1, 12], 20)] },
  school: { at: 0, opt: [o(Z, Z), o([-1, 0, 1, 1, 2, 0, 1, 0], [0, 1, 1, 1, 2, 1, 2, 0], 8, .002), o([-2, 1, 2, 0, 3, -1, 1, -1], [0, 2, 2, 1, 3, 1, 3, 0], 18, .004)] },
  care: { at: 0, opt: [o(Z, Z), o([1, 1, 1, 0, 1, -1, 1, 2], [2, 3, 2, 1, 2, 0, 3, 4], 9), o([0, 2, 2, -1, 2, -2, 2, 3], [3, 5, 4, 1, 3, -1, 5, 7], 20)] },
  homes: { at: 0, opt: [o(Z, Z), o([0, 1, 1, 0, 0, -1, 1, 0], [1, 2, 3, 1, 1, -1, 2, 1], 7), o([-1, 1, 2, 1, 1, -3, 1, 0], [0, 3, 6, 3, 3, -3, 4, 1], 16)] },
  land: { at: 1, opt: [o([3, 1, -1, -1, 0, -1, 0, 1], [9, 3, -1, -1, 0, 0, 1, 2], 6, -.001), o(Z, Z), o([-3, -1, 1, 1, 0, 2, 0, -1], [-4, -2, 1, 1, 0, 2, 0, 0], -4, .002)] },
  child: { at: 1, opt: [o([2, 1, 0, -1, -1, 0, 2, 1], [2, 2, 1, 0, 0, 0, 6, 0], 9), o(Z, Z), o([-1, 0, 1, 2, 2, 1, 0, -1], [0, 1, 2, 3, 4, 1, 3, 0], 11, .003)] },
  share: { at: 1, opt: [o([1, -1, -1, 1, 0, 3, 0, -1], [2, -2, -2, 2, 0, 5, 0, -1], 0, .001, -.08), o(Z, Z), o([-1, 2, 2, -1, 1, -4, 1, 1], [-1, 2, 2, -2, 0, -8, 1, 1], 0, -.002, .07)] },
  trade: { at: 1, opt: [o([2, 1, 1, -1, 1, -3, 0, 1], [4, 2, 2, -1, 1, -4, 1, 1], 2, -.002), o(Z, Z), o([-1, -1, -1, 1, -1, 3, 1, 0], [-1, -2, -2, 2, -1, 5, 1, 0], 0, .002)] },
};
const NAMES = Object.keys(LAWS), TAX = { low: { inc: .85, sol: 2.5 }, normal: { inc: 1, sol: 0 }, high: { inc: 1.16, sol: -3.5 } };
const T = { hope: .7, hopeAll: 1.1, lawCost: 1.5, start: 120, state: .010, grow: .012, credit: -200, interest: .015, steps: [33, 66] };
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, sum = (a, f = x => x) => a.reduce((s, x, i) => s + f(x, i), 0);

function newGame(seed) {
  const r = rng(seed * 7919 + 1); for (let i = 0; i < 5; i++) r();
  const S = { r, m: 0, coins: T.start, tax: 'normal', law: Object.fromEntries(NAMES.map(n => [n, LAWS[n].at])), prod: 1, trust: 50, bill: null, move: null, strike: 0, wishes: [], nextWish: 3, taxWait: 0, moveWait: 30, passed: 0, base: 0,
    areas: IDS.map(id => { const rural = .1 + .8 * r(), n = [6 + 22 * rural, 4 + 10 * rural, 30 - 18 * rural, 10 - 6 * rural, 6 - 2 * rural, 5, 18, 14], t = sum(n); // dealt, not history
      return { id, n: n.map(x => x * 100 / t), young: 45, sol: PAY.map(x => x), used: PAY.map(x => x), hope: 50, mem: P.map(() => 0), built: 0 }; }) };
  S.base = income(S) - 3; S.k = 1; for (const a of S.areas) a.start = sum(a.n) + a.young; return S;
}
const optOf = (S, n) => LAWS[n].opt[S.law[n]], all = (S, f) => sum(NAMES, n => f(optOf(S, n)));
const people = S => P.map((_, p) => sum(S.areas, a => a.n[p]));
const income = S => sum(S.areas, a => sum(a.n, (n, p) => n * PAY[p])) * .0021 * S.prod * TAX[S.tax].inc * (1 + all(S, x => x.inc)) * (S.strike ? .92 : 1) * (.85 + .3 * Math.min(.5, S.trust / 100));
const spend = S => S.base * (1 + S.m / 12 * T.state) + T.lawCost * all(S, x => x.cost) * sum(S.areas, a => sum(a.n)) / 2500 + sum(S.areas, a => a.built) * .5 + Math.min(10, Math.max(0, -S.coins) * T.interest);
const mood = (a, p) => Math.max(0, Math.min(100, 50 + 2.5 * (a.sol[p] - a.used[p]) + (a.sol[p] - a.hope) * .15 + a.mem[p])); // hope: what people count on, and it rises every year
const clout = S => { const n = people(S), c = n.map((x, p) => x * POWER[p]), t = sum(c); return c.map(x => x / t); };
const national = S => { const n = people(S); return P.map((_, p) => sum(S.areas, a => a.n[p] * mood(a, p)) / n[p]); };
const opinion = (n, from, to) => LAWS[n].opt[to].like.map((x, p) => x - LAWS[n].opt[from].like[p]);
const support = (S, n, to) => { const c = clout(S), v = opinion(n, S.law[n], to); return sum(v, (x, p) => c[p] * Math.max(0, x)) / sum(v, (x, p) => c[p] * Math.abs(x)); };
const remember = (S, v, k) => S.areas.forEach(a => v.forEach((x, p) => { a.mem[p] = Math.max(-35, Math.min(35, a.mem[p] + x * k)); }));

function month(S, ruler) {
  const ev = []; S.m++; const r = S.r, net = () => income(S) - spend(S);
  // ---- living standard, getting used to it, memory
  const lawSol = P.map((_, p) => all(S, x => x.sol[p]));
  for (const a of S.areas) a.hope += T.hopeAll / 12;
  for (const a of S.areas) for (const p of P.keys()) {
    a.sol[p] += (PAY[p] * (.6 + .4 * S.prod) + TAX[S.tax].sol + lawSol[p] + a.built * 2 - a.sol[p]) * .06; a.used[p] += (a.sol[p] - a.used[p]) * .012 + T.hope / 12; a.mem[p] *= .97;
  }
  // ---- people: work, school, age, moving
  const L = S.law, staffWant = .05 + .012 * (L.school + L.care) + (L.child === 2 ? .03 : 0);
  for (const a of S.areas) { const n = a.n, tot = sum(n), go = (p, y, to) => { const x = n[p] * y / 12; n[p] -= x; to.forEach(([q, w]) => { n[q] += x * w; }); };
    go(FARM, [.006, .032, .065][L.land], [[WORK, .5], [HAND, .1], [OFFICE, .2], [STAFF, .1], [OLD, .1]]); go(HAND, [.03, .045, .06][L.land], [[WORK, .7], [STAFF, .1], [OFFICE, .2]]);
    go(HOME, [.004, .015, .06][L.child], [[STAFF, .35], [OFFICE, .35], [WORK, .3]]); go(WORK, .006 + .01 * L.school, [[OFFICE, 1]]);
    go(OWNER, [.03, .02, .005][L.trade], [[OFFICE, .6], [WORK, .4]]); if (L.trade === 2) go(OFFICE, .012, [[OWNER, 1]]);
    const gap = staffWant * tot - n[STAFF]; const x = gap * .03; n[STAFF] += x; n[HOME] -= x * .4; n[WORK] -= x * .4; n[OFFICE] -= x * .2;
    const grown = a.young / 18 / 12, born = tot * .034 / 12; a.young += born - grown; const w = [[.17, .10, .06][L.land], .06, .34 - .05 * L.school, .18 + .06 * L.school, .08, .05, .19 - .03 * L.school - (L.child === 2 ? .08 : 0), 0], ws = sum(w); w.forEach((v, p) => { n[p] += grown * v / ws; });
    for (let p = 0; p < 7; p++) { const g = n[p] / 44 / 12; n[p] -= g; n[OLD] += g; } n[OLD] -= n[OLD] / 15 / 12;
  }
  const pull = S.areas.map(a => { const t = sum(a.n); return 100 * (a.n[WORK] + a.n[OFFICE] + a.n[STAFF]) / t + 9 * a.built - .12 * t; });
  S.areas.forEach((a, i) => NB[i].forEach(j => { const d = pull[j] - pull[i]; if (d > 4) for (const p of [HAND, WORK, OFFICE, STAFF, HOME]) { const x = a.n[p] * Math.min(.0012, d * .00003); a.n[p] -= x; S.areas[j].n[p] += x; if (p === WORK) { const y = a.young * x / a.n[p] * .6; a.young -= y; S.areas[j].young += y; } } }));
  S.prod *= 1 + (T.grow + .6 * all(S, x => x.grow)) / 12;
  // ---- money and trust
  if (S.m % 12 === 0) S.base += Math.max(0, S.coins - 200) / 60; // hoarding feeds the state, as today
  S.coins = Math.min(999, S.coins + net()); if (S.strike) S.strike--; if (S.taxWait) S.taxWait--;
  const c = clout(S), nat = national(S), sup = sum(nat, (x, p) => x * c[p]);
  S.trust += (Math.max(10, Math.min(95, sup * 1.1 - Math.min(12, Math.max(0, -S.coins) / 40))) - S.trust) * .05;
  // ---- the bill on the table
  if (S.bill) { const b = S.bill, f = support(S, b.n, b.to); b.p += Math.max(.5, 4 + 14 * (f - .35)) * (.6 + .8 * S.trust / 100);
    if (b.step < 2 && b.p >= T.steps[b.step]) { b.step++; ev.push('hearing'); S.log.f += f; const does = ruler.hearing(S, f); S.log[does]++;
      if (does === 'deal') { S.coins -= 40; b.p += 12; } else if (does === 'force') { b.p += 25; S.trust -= 7; remember(S, opinion(b.n, S.law[b.n], b.to).map(x => Math.min(0, x)), 2); } }
    if (b.p >= 100) { remember(S, opinion(b.n, S.law[b.n], b.to), 4); S.law[b.n] = b.to; S.bill = null; S.passed++; S.wait = 2; }
  } else if (--S.wait > 0 || S.trust < 20 && !S.move) { /* a pause, or nobody listens */ } else {
    const can = NAMES.flatMap(n => [-1, 1].map(d => ({ n, to: S.law[n] + d }))).filter(x => LAWS[x.n].opt[x.to]); const b = ruler.bill(S, can); if (b) { S.bill = { ...b, p: 0, step: 0 }; ev.push('law'); } }
  // ---- a movement: the angriest voice wants one law
  if (S.move) { if (--S.move.left <= 0) { S.strike = 6; S.trust -= 5; S.log.strikes++; S.move = null; S.moveWait = 12; } else if (S.law[S.move.n] === S.move.to) { S.move = null; S.moveWait = 12; } }
  else if (--S.moveWait <= 0) { const v = Object.entries(VOICE).map(([k, w]) => [sum(w, (x, p) => x * nat[p] * c[p]) / sum(w, (x, p) => x * c[p]), k, w]).sort((x, y) => x[0] - y[0])[0];
    if (v[0] < 46) { const best = NAMES.flatMap(n => [-1, 1].map(d => ({ n, to: S.law[n] + d }))).filter(x => LAWS[x.n].opt[x.to]).map(x => [sum(opinion(x.n, S.law[x.n], x.to), (o, p) => o * v[2][p] * c[p]), x]).sort((x, y) => y[0] - x[0])[0][1]; S.move = { ...best, voice: v[1], left: 30 }; S.log.moves++; ev.push('movement'); } else S.moveWait = 3; }
  // ---- wishes: the worst mood asks for a building
  for (const w of S.wishes) if (--w.left <= 0) w.a.mem = w.a.mem.map(x => x - 6);
  S.wishes = S.wishes.filter(w => w.left > 0);
  if (--S.nextWish <= 0 && S.wishes.length < 3) { S.nextWish = 6 + Math.floor(r() * 4); const w = S.areas.filter(a => a.built < 4 && !S.wishes.some(w => w.a === a)).map(a => [sum(a.n, (n, p) => n * mood(a, p)) / sum(a.n) + r() * 12, a]).sort((x, y) => x[0] - y[0])[0]; if (w) { S.wishes.push({ a: w[1], left: 12 }); ev.push('wish'); } }
  const site = ruler.build(S); const price = site ? 60 + 30 * site.built : 0; if (site && S.coins > price + 10) { S.coins -= price; site.built++; const w = S.wishes.find(w => w.a === site); if (w) { site.mem = site.mem.map(x => x + 6); S.wishes.splice(S.wishes.indexOf(w), 1); } }
  if (!S.taxWait) { const t = ruler.tax(S, net()); if (t && t !== S.tax) { S.tax = t; S.taxWait = 12; ev.push('tax'); } }
  return ev;
}
// Three rulers with different ideas, one who listens, one who sleeps. None of them is the right one.
const plan = (goal, tax, where, hearing) => ({
  bill(S, can) { const net = income(S) - spend(S), ok = can.filter(x => Math.abs(x.to - goal[x.n]) < Math.abs(S.law[x.n] - goal[x.n]) || S.move && S.move.n === x.n && S.move.to === x.to && S.trust < 35)
    .filter(x => LAWS[x.n].opt[x.to].cost * T.lawCost - LAWS[x.n].opt[S.law[x.n]].cost * T.lawCost < net + Math.max(0, S.coins) / 40); return ok.map(x => [support(S, x.n, x.to), x]).sort((a, b) => b[0] - a[0]).map(x => x[1])[0]; },
  hearing, build: S => S.coins < 110 ? null : S.areas.filter(a => a.built < 4).sort(where)[0], tax: (S, net) => S.coins < 0 && net < 2 ? (S.tax === 'low' ? 'normal' : 'high') : S.coins > 150 && net > 2 ? tax : null });
const size = a => sum(a.n), care = (S, f) => f < .45 && S.trust > 45 ? 'force' : S.coins > 80 ? 'deal' : 'wait';
const RULERS = {
  'Shared (much in common)': plan({ week: 2, pension: 2, school: 2, care: 2, homes: 2, land: 1, child: 2, share: 2, trade: 1 }, 'high', (a, b) => size(b) - size(a), care),
  'Light (low tax, free trade)': plan({ week: 1, pension: 1, school: 1, care: 1, homes: 0, land: 2, child: 1, share: 0, trade: 2 }, 'low', (a, b) => a.built - b.built || size(b) - size(a), care),
  'Rooted (farms and homes)': plan({ week: 0, pension: 1, school: 0, care: 1, homes: 1, land: 0, child: 0, share: 1, trade: 0 }, 'normal', (a, b) => b.n[FARM] / size(b) - a.n[FARM] / size(a), care),
  'Listener (follows support)': { bill: (S, can) => can.map(x => [support(S, x.n, x.to), x]).filter(([f, x]) => f > .55 && LAWS[x.n].opt[x.to].cost * T.lawCost - LAWS[x.n].opt[S.law[x.n]].cost * T.lawCost < income(S) - spend(S) + Math.max(0, S.coins) / 40).sort((a, b) => b[0] - a[0]).map(x => x[1])[0], hearing: (S) => S.coins > 80 ? 'deal' : 'wait', build: S => S.coins > 90 && S.wishes.length ? S.wishes[0].a : null, tax: (S, net) => S.coins < 0 && net < 2 ? 'high' : S.coins > 300 ? 'normal' : null },
  'Forcer (same plan as Shared)': null,
  'Asleep': { bill: () => null, hearing: () => 'wait', build: () => null, tax: () => null },
};
RULERS['Forcer (same plan as Shared)'] = { ...RULERS['Shared (much in common)'], hearing: () => 'force' };
const out = {}, voices = {}; let fail = 0;
for (const [name, ruler] of Object.entries(RULERS)) {
  const G = []; for (let s = 1; s <= REIGNS; s++) { const S = newGame(s); S.log = { deal: 0, force: 0, wait: 0, moves: 0, strikes: 0, f: 0 }; const kinds = { law: 0, hearing: 0, movement: 0, wish: 0, tax: 0 }; let last = 0, gap = 0, n = 0, low = 99, debt = 0;
    for (let i = 1; i <= MONTHS; i++) { const ev = month(S, ruler); ev.forEach(e => kinds[e]++); if (ev.length) { n++; gap = Math.max(gap, i - last); last = i; } low = Math.min(low, S.trust); if (S.coins < 0) debt++; }
    const p = people(S), t = sum(p), nat = national(S), c = clout(S), sol = P.map((_, k) => sum(S.areas, a => a.n[k] * a.sol[k]) / p[k]), g = S.areas.map(a => sum(a.n) + a.young).map((x, i) => x / S.areas[i].start * 100).sort((a, b) => a - b);
    G.push({ farm: 100 * p[FARM] / t, work: 100 * p[WORK] / t, office: 100 * p[OFFICE] / t, staff: 100 * p[STAFF] / t, owner: 100 * p[OWNER] / t, home: 100 * p[HOME] / t, 'living': sum(sol, (x, k) => x * p[k]) / t, 'rich-poor': Math.max(...sol) - Math.min(...sol), smallest: g[0], biggest: g.at(-1), laws: S.passed, trust: S.trust, low, coins: S.coins, debt, moves: S.log.moves, strikes: S.log.strikes, forced: S.log.force, every: MONTHS / n, gap, ...kinds, forAtHearing: S.log.f / (kinds.hearing || 1) * 100,
      ...Object.fromEntries(Object.entries(VOICE).map(([k, w]) => ['_' + k, sum(w, (x, q) => x * nat[q] * c[q]) / sum(w, (x, q) => x * c[q])])) }); }
  const avg = k => +(sum(G, x => x[k]) / G.length).toFixed(1), row = Object.fromEntries(Object.keys(G[0]).map(k => [k, avg(k)]));
  out[name] = Object.fromEntries(Object.entries(row).filter(([k]) => k[0] !== '_')); voices[name] = Object.fromEntries(Object.entries(row).filter(([k]) => k[0] === '_').map(([k, v]) => [k.slice(1), v]));
  if (Object.values(row).some(x => !Number.isFinite(x)) || G.some(x => x.smallest < 20)) { fail++; console.log('FAIL', name); }
}
const show = (cols, t = out) => console.table(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, cols ? Object.fromEntries(cols.map(c => [c, v[c] ?? ''])) : v])));
{ const n = Array.from({ length: REIGNS }, (_, i) => people(newGame(i + 1))), t = sum(n, x => sum(x)); out.Start = Object.fromEntries(P.map((k, p) => [k, +(100 * sum(n, x => x[p]) / t).toFixed(1)])); }
console.log(`25 landskap, ${P.length} pops, ${MONTHS} months, ${REIGNS} reigns each, dealt starts\n\nThe country at the end (% of grown-ups; size of the landskap, start = 100)`); show(['farm', 'work', 'office', 'staff', 'owner', 'home', 'living', 'rich-poor', 'smallest', 'biggest']); delete out.Start;
console.log('How it was to rule'); show(['laws', 'trust', 'low', 'coins', 'debt', 'moves', 'strikes', 'forced', 'every', 'gap']); console.log('The choices, by kind (hearings: % of clout in favour)'); show(['law', 'hearing', 'movement', 'wish', 'tax', 'forAtHearing']); console.log('Mood of the five voices at the end'); show(null, voices);
const [A, B, C] = Object.values(out), want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } }, far = (k, d) => [[A, B], [B, C], [A, C]].filter(([x, y]) => Math.abs(x[k] - y[k]) >= d).length;
want(far('farm', 3) >= 2 && far('staff', 2) >= 2 && far('home', 3) >= 2, 'three rulers, three countries'); want([A, B, C].every(x => x.every <= 5), 'a choice at least every 5 months');
want(Math.max(A.trust, B.trust, C.trust) - Math.min(A.trust, B.trust, C.trust) < 12, 'no plan is the right one');
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
