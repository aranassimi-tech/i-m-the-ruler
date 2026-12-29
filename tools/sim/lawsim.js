// The model of POLITICS (laws, parties, elections, government) for steps P2a and P2b in docs/pops-design.md, with its own quick copy of the pops. Run: node tools/sim/lawsim.js [uneven] [silent]   (half a minute to two minutes)
// The game's own pops (game/js/pops.js) are played by popsim.js. This file goes when the laws are in the game.
// EVERY NUMBER IS A GAME NUMBER. Every landskap starts with the same people. The five parties are unnamed slots.
// WHO VOTES FOR THEM AND WHAT THEY WANT IS DEALT ANEW BY EACH SEED: no slot is, or is meant to look like, any real party.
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
const UNEVEN = process.argv.includes('uneven'), SILENT = process.argv.includes('silent'), HARD = UNEVEN || SILENT; // stress: very unequal first seats; half of all stances unknown
const NAMES = Object.keys(LAWS), GROUP = Object.keys(VOICE), PARTY = ['p1', 'p2', 'p3', 'p4', 'p5'], Q = PARTY.length;
const T = { start: 120, state: .010, grow: .012, credit: -200, interest: .015, hope: .7, hopeAll: 1.1, lawCost: 1.5, term: 48, first: 30, seats: 100, old: 72, faded: 168, fade: .5, marks: 5, topics: 2 };
// ---- the parties: { lean: share of each pop that starts with it, stance: { law: { step, how } | null } }. Proven data has the same shape
function deal(r) {
  const pops = [...P.keys()].map(p => [r(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]), home = [[0, 5], [1, 6], [2, 7], [3], [4]].map(l => l.map(i => pops[i]));
  const lean = PARTY.map((_, q) => P.map((_, p) => (home[q].includes(p) ? 1.9 : .55) * (.7 + .6 * r()))); // broad: at most about half of any pop
  P.forEach((_, p) => { const t = sum(lean, l => l[p]); lean.forEach(l => { l[p] /= t; }); });
  const head = [17, 9, 21, 7, 5, 5, 18, 14], likes = q => (n, s) => sum(lean[q], (l, p) => l * head[p] * LAWS[n].opt[s].like[p]) / sum(lean[q], (l, p) => l * head[p]);
  const stance = PARTY.map((_, q) => Object.fromEntries(NAMES.map(n => { const v = [0, 1, 2].map(s => likes(q)(n, s) - sum(PARTY, (_, k) => likes(k)(n, s)) / Q + (r() - .5) * .3 + likes(q)(n, s) * .35), top = v.indexOf(Math.max(...v)), gap = Math.max(...v) - Math.min(...v); return [n, gap < .35 || (SILENT && r() < .5) ? null : { step: top, how: gap > 1 ? 2 : 1 }]; })));
  return { lean, stance };
}
const TAXSOL = 3, rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, sum = (a, f = x => x) => a.reduce((s, x, i) => s + f(x, i), 0), clip = (x, a, b) => Math.max(a, Math.min(b, x));

function newGame(seed) {
  const r = rng(seed * 7919 + 1); for (let i = 0; i < 5; i++) r();
  const S = { r, m: 0, coins: T.start, tax: 0, law: Object.fromEntries(NAMES.map(n => [n, LAWS[n].at])), age: Object.fromEntries(NAMES.map(n => [n, 0])), prod: 1, trust: 50, bill: null, wait: 2, move: null, strike: 0, wishes: [], nextWish: 3, taxWait: 0, moveWait: 24, owed: [], base: 0, seats: Array(Q).fill(20), gov: [], terms: Array(Q).fill(0), pledge: null, times: Object.fromEntries(NAMES.map(n => [n, 0])), platform: [], votes: null, reshuffle: 0,
    areas: IDS.map(id => { const n = [17, 9, 21, 7, 5, 5, 18, 14], t = sum(n); return { id, n: n.map(x => x * 100 / t), young: 45, sol: PAY.slice(), used: PAY.slice(), hope: 50, mem: P.map(() => 0), built: 0, step: 0, start: 145, vote: null }; }) };
  Object.assign(S, deal(r)); S.bias = Array(Q).fill(0); S.first = UNEVEN ? [.42, .22, .17, .13, .06].map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : Array(Q).fill(.2); // uneven: a stress test, dealt too
  S.log = { law: 0, hearing: 0, movement: 0, election: 0, government: 0, wish: 0, tax: 0, passed: 0, renewed: 0, fell: 0, strikes: 0, kept: 0, broken: 0, walk: 0, force: 0, lost: 0, swing: 0, campaign: 0, f: 0 };
  S.base = income(S) - 3; write(S, true); // day one must give the seats of day one: each party gets one fixed push, found here (20 each until the real seats are proven)
  for (let i = 0; i < 40; i++) { for (const a of S.areas) a.vote = null; const t = PARTY.map((_, q) => sum(vote(S), v => v[q])), all = sum(t); S.bias = S.bias.map((b, q) => b + Math.log(S.first[q] / (t[q] / all))); }
  S.votes = vote(S); S.seats = seats(S.votes); return S;
}
// ---- laws: an old law is taken for granted; what it gives and takes fades by half between year 6 and 14. Renewing it brings it back.
const fresh = (S, n) => 1 - T.fade * clip((S.age[n] - T.old) / (T.faded - T.old), 0, 1);
const optOf = (S, n) => LAWS[n].opt[S.law[n]], all = (S, f) => sum(NAMES, n => f(optOf(S, n), fresh(S, n), n));
const people = S => P.map((_, p) => sum(S.areas, a => a.n[p])), grown = a => sum(a.n);
const income = S => sum(S.areas, a => sum(a.n, (n, p) => n * PAY[p]) * (1 + .16 * S.tax + .10 * a.step)) * .0021 * S.prod * (1 + all(S, x => x.inc)) * (S.strike ? .92 : 1) * (.85 + .3 * Math.min(.5, S.trust / 100));
const costOf = (S, x, n) => T.lawCost * x.cost * (1 + .2 * S.times[n]) * sum(S.areas, grown) / 2500;
const spend = S => S.base * (1 + S.m / 12 * T.state) + all(S, (x, f, n) => costOf(S, x, n)) + sum(S.areas, a => a.built) * .5 + Math.min(10, Math.max(0, -S.coins) * T.interest);
const mood = (a, p) => clip(50 + 2.5 * (a.sol[p] - a.used[p]) + (a.sol[p] - a.hope) * .15 + a.mem[p], 0, 100);
const clout = S => { const c = people(S).map((x, p) => x * POWER[p]), t = sum(c); return c.map(x => x / t); };
const group = S => { const c = clout(S); return GROUP.map(k => sum(VOICE[k], (w, p) => w * c[p])); };                     // clout of each group, 0..1
const national = S => { const n = people(S); return P.map((_, p) => sum(S.areas, a => a.n[p] * mood(a, p)) / n[p]); };
const approval = S => { const n = national(S), c = clout(S); return GROUP.map(k => sum(VOICE[k], (w, p) => w * c[p] * n[p]) / sum(VOICE[k], (w, p) => w * c[p])); };
// A move is { n, to }. The same step again = renewing: friends and foes feel half of it
const opinion = (S, x) => x.to === S.law[x.n] ? LAWS[x.n].opt[x.to].like.map((v, p) => .5 * (v - LAWS[x.n].opt[LAWS[x.n].at].like[p])) : LAWS[x.n].opt[x.to].like.map((v, p) => v - LAWS[x.n].opt[S.law[x.n]].like[p]);
const moves = S => NAMES.flatMap(n => [-1, 0, 1].map(d => ({ n, to: S.law[n] + d })).filter(x => LAWS[n].opt[x.to] && (x.to !== S.law[n] || (S.law[n] !== LAWS[n].at && S.age[n] > T.old))));
// Where a party stands on a move: closer to the step it wanted, or further off. No stance = silent, whatever the sim would like
const stance = (S, q, x) => { const w = S.stance[q][x.n]; return !w ? 0 : x.to === S.law[x.n] ? (w.step === x.to ? .5 * w.how : 0) : w.how * (Math.abs(S.law[x.n] - w.step) - Math.abs(x.to - w.step)); };
const feels = (S, w, x) => { const o = opinion(S, x), c = clout(S); return sum(o, (v, p) => v * w[p] * c[p]) / sum(w, (v, p) => v * c[p]); };
// A programme: up to T.topics LAWS (topics) it is proven to have an opinion on, those its voters want most now first; the step is always the next one towards
// what it wanted. The smallest party writes first, and nobody copies a topic somebody else already pulls the same way, if there is another. Topics stay until reached.
const next = (S, q, n) => { const w = S.stance[q][n], at = S.law[n]; if (!w) return null; const to = at + Math.sign(w.step - at); return to !== at || (at !== LAWS[n].at && S.age[n] > T.old) ? { n, to } : null; };
function write(S, anew) {
  const old = anew ? PARTY.map(() => []) : S.topics || PARTY.map(() => []); S.topics = old.map((l, q) => l.filter(n => next(S, q, n)));
  for (const q of [...PARTY.keys()].sort((x, y) => S.seats[x] - S.seats[y])) while (S.topics[q].length < T.topics) {
    const x = NAMES.filter(n => !S.topics[q].includes(n)).map(n => next(S, q, n)).filter(Boolean).map(x => [stance(S, q, x) + feels(S, S.lean[q], x) - (S.topics.some((l, k) => k !== q && l.includes(x.n) && same(next(S, k, x.n), x)) ? 4 : 0), x]).sort((a, b) => b[0] - a[0])[0]; if (!x) break; S.topics[q].push(x[1].n); }
  S.platform = S.topics.map((l, q) => l.map(n => next(S, q, n)));
}
const wantsOf = (S, g) => moves(S).map(x => [feels(S, VOICE[GROUP[g]], x), x]).filter(x => x[0] > .4).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
// ---- elections: every pop in every landskap votes. What a party wants, what the governing ones did to you, whom you are used to
function vote(S) {
  // each party tours six landskap before an election, drawn by the seed: the only luck in a vote
  const tour = PARTY.map(() => { const t = new Set(); while (S.m && t.size < 6) t.add(Math.floor(S.r() * IDS.length)); return t; });
  return S.areas.map((a, i) => { const v = P.map((_, p) => { const m = mood(a, p) - 50, u = PARTY.map((k, q) => Math.log(S.lean[q][p]) + S.bias[q] + .18 * sum(S.platform[q], x => opinion(S, x)[p]) + (S.gov.includes(q) ? m / 14 - .6 * S.terms[q] + (S.pledge ? .25 * opinion(S, S.pledge)[p] : 0) : -m / 28) + (a.vote ? 1 * a.vote[p][q] : 0) + (tour[q].has(i) ? 1.1 : 0)); const e = u.map(Math.exp), t = sum(e); return e.map(x => x / t); }); a.vote = v;
    const turn = P.map((_, p) => .7 + .25 * Math.min(1, Math.abs(mood(a, p) - 50) / 20)); return PARTY.map((_, q) => sum(a.n, (n, p) => n * turn[p] * v[p][q])); });
}
function seats(votes) { const t = PARTY.map((_, q) => sum(votes, v => v[q])), all = sum(t), x = t.map(v => v / all * T.seats), s = x.map(Math.floor); x.map((v, q) => [v - s[q], q]).sort((a, b) => b[0] - a[0]).slice(0, T.seats - sum(s)).forEach(([, q]) => s[q]++); return s; }
// ---- government: what a set of parties would be worth. Trust heads for this.
const harmony = (S, gov) => { let s = 0, n = 0; for (const a of gov) for (const b of gov) if (a < b) for (const l of NAMES) { const x = S.stance[a][l], y = S.stance[b][l]; if (x && y) { const w = x.how * y.how; s += w * (1 - Math.abs(x.step - y.step) / 2); n += w; } } return n ? s / n : gov.length > 1 ? .5 : 1; };
const behind = (S, c) => { const n = people(S), v = PARTY.map((_, q) => P.map((_, p) => sum(S.areas, a => a.n[p] * a.vote[p][q]) / n[p])); return v.map(l => sum(l, (x, p) => x * c[p])); }; // the clout of a party's voters
function worth(S, gov) {
  const s = sum(gov, q => S.seats[q]) / T.seats, g = group(S), b = behind(S, clout(S)), c = sum(gov, q => b[q]), ap = sum(approval(S), (x, k) => x * g[k]) / sum(g), big = S.seats.indexOf(Math.max(...S.seats));
  return clip(40 * Math.min(1, s / .5) + 15 * Math.min(1, c / .5) + 25 * harmony(S, gov) + 20 * clip((ap - 30) / 40, 0, 1) - (gov.includes(big) ? 0 : 5) - 6 * gov.filter(q => s - S.seats[q] / T.seats >= .5).length - Math.min(12, Math.max(0, -S.coins) / 40), 5, 95);
}
const GOVS = Array.from({ length: 2 ** Q - 1 }, (_, i) => PARTY.map((_, q) => q).filter(q => (i + 1) >> q & 1));
function form(S, ruler, cost) { const g = ruler.govern(S, GOVS); S.trust -= cost; S.gov = g; S.owed = S.owed.filter(o => o.promise || g.includes(o.q)); for (const q of g) if (!S.owed.some(o => o.q === q && !o.promise) && S.platform[q][0]) S.owed.push({ q, x: S.platform[q].slice(), left: 30 }); S.log.government++; }
// How a move stands: seats (governing ones count double) and clout, for and against. -> 0..1
function backing(S, x) {
  let f = 0, a = 0; PARTY.forEach((_, q) => { const st = stance(S, q, x), w = S.seats[q] * (S.gov.includes(q) ? 2 : 1); if (st > 0) f += w; else if (st < 0) a += w; });
  const c = clout(S), o = opinion(S, x), sf = sum(o, (v, p) => c[p] * Math.max(0, v)), sa = sum(o, v => 0) + sum(o, (v, p) => c[p] * Math.max(0, -v));
  return clip(.6 * f / (f + a || 1) + .4 * sf / (sf + sa || 1) + (S.move && same(S.move, x) ? .15 : 0), .02, .98);
}
const same = (x, y) => x.n === y.n && x.to === y.to, unopposed = (S, x, gov) => !gov.some(q => stance(S, q, x) < 0);
// What is open: the programmes of the governing parties, what the street demands, what you promised (if no partner is against it).
// Never nothing: if all that is empty, the step the loudest group wants that no partner opposes.
function open(S, gov = S.gov) {
  const l = gov.flatMap(q => S.platform[q]); if (S.move) l.push({ n: S.move.n, to: S.move.to }); for (const o of S.owed) if (o.promise && unopposed(S, o.x[0], gov)) l.push(o.x[0]);
  const all = moves(S), u = l.filter((x, i) => all.some(y => same(x, y)) && l.findIndex(y => same(x, y)) === i); if (u.length) return u;
  const g = group(S), k = g.indexOf(Math.max(...g)); return all.map(x => [feels(S, VOICE[GROUP[k]], x), x]).filter(x => unopposed(S, x[1], gov)).sort((a, b) => b[0] - a[0]).slice(0, 1).map(x => x[1]);
}
const remember = (S, v, k) => S.areas.forEach(a => v.forEach((x, p) => { a.mem[p] = clip(a.mem[p] + x * k, -35, 35); }));

// What partners change: for every pair, how many steps it opens, and how much of that no other pair shares
const key = x => x.n + x.to, PAIRS = GOVS.filter(g => g.length === 2), stats = { n: 0, sizes: [], alike: 0, twins: 0, pairs: 0, gov: [], none: 0 };
function survey(S) {
  const l = PAIRS.map(g => new Set(open(S, g).map(key))); stats.sizes.push(...l.map(x => x.size)); stats.gov.push(open(S).length); for (const g of GOVS) if (!open(S, g).length) stats.none++;
  l.forEach((a, i) => l.forEach((b, j) => { if (i < j) { const both = [...a].filter(x => b.has(x)).length, any = new Set([...a, ...b]).size; stats.alike += both / any; if (both === any) stats.twins++; stats.pairs++; } }));
}
function month(S, ruler) {
  const ev = [], r = S.r, add = k => { ev.push(k); S.log[k]++; }; S.m++; for (const n of NAMES) S.age[n]++;
  const lawSol = P.map((_, p) => all(S, (x, f) => x.sol[p] * f));
  for (const a of S.areas) { a.hope += T.hopeAll / 12; for (const p of P.keys()) { a.sol[p] += (PAY[p] * (.6 + .4 * S.prod) - TAXSOL * (S.tax + .6 * a.step) + lawSol[p] + a.built * 2 - a.sol[p]) * .06; a.used[p] += (a.sol[p] - a.used[p]) * .012 + T.hope / 12; a.mem[p] *= .97; } }
  // ---- people: work, school, age, moving
  const L = S.law, want = .05 + .012 * (L.school + L.care) + (L.child === 2 ? .03 : 0);
  for (const a of S.areas) { const n = a.n, tot = sum(n), go = (p, y, to) => { const x = n[p] * y / 12; n[p] -= x; to.forEach(([q, w]) => { n[q] += x * w; }); };
    go(FARM, [.006, .032, .065][L.land], [[WORK, .5], [HAND, .1], [OFFICE, .2], [STAFF, .1], [OLD, .1]]); go(HAND, [.03, .045, .06][L.land], [[WORK, .7], [STAFF, .1], [OFFICE, .2]]);
    go(HOME, [.004, .015, .06][L.child], [[STAFF, .35], [OFFICE, .35], [WORK, .3]]); go(WORK, .006 + .01 * L.school, [[OFFICE, 1]]); go(OWNER, [.03, .02, .005][L.trade], [[OFFICE, .6], [WORK, .4]]); if (L.trade === 2) go(OFFICE, .012, [[OWNER, 1]]);
    const x = (want * tot - n[STAFF]) * .03; n[STAFF] += x; n[HOME] -= x * .4; n[WORK] -= x * .4; n[OFFICE] -= x * .2;
    const up = a.young / 18 / 12; a.young += tot * .034 / 12 - up; const w = [[.17, .10, .06][L.land], .06, .34 - .05 * L.school, .18 + .06 * L.school, .08, .05, .19 - .03 * L.school - (L.child === 2 ? .08 : 0), 0], ws = sum(w); w.forEach((v, p) => { n[p] += up * v / ws; });
    for (let p = 0; p < 7; p++) { const g = n[p] / 44 / 12; n[p] -= g; n[OLD] += g; } n[OLD] -= n[OLD] / 15 / 12; }
  const draw = S.areas.map(a => { const t = sum(a.n); return 100 * (a.n[WORK] + a.n[OFFICE] + a.n[STAFF]) / t + 9 * a.built - 6 * a.step - .12 * t; });
  S.areas.forEach((a, i) => NB[i].forEach(j => { const d = draw[j] - draw[i]; if (d > 3) for (const p of [HAND, WORK, OFFICE, STAFF, HOME]) { const x = a.n[p] * Math.min(.0012, d * .00003), y = p === WORK ? a.young * x / a.n[p] * .6 : 0; a.n[p] -= x; S.areas[j].n[p] += x; a.young -= y; S.areas[j].young += y; } }));
  S.prod *= 1 + (T.grow + .6 * all(S, x => x.grow)) / 12;
  if (S.m % 12 === 0) write(S, false); // January: a topic that is done gives way to the next
  // ---- money and trust
  if (S.m % 12 === 0) S.base += Math.max(0, S.coins - 200) / 60;
  S.coins = Math.min(999, S.coins + income(S) - spend(S)); if (S.strike) S.strike--; if (S.taxWait) S.taxWait--; if (S.reshuffle) S.reshuffle--;
  if (!S.gov.length) form(S, ruler, 0); S.trust += (worth(S, S.gov) - S.trust) * .06; S.trust = clip(S.trust, 5, 95);
  // ---- campaign, half a year before: one pledge. Friends of that law vote for your government; now you owe it
  if (S.m >= T.first - 6 && (S.m + 6 - T.first) % T.term === 0) { const x = ruler.pledge(S, open(S)); if (x) { S.pledge = x; if (!S.owed.some(o => o.promise && same(o.x[0], x))) S.owed.push({ x: [x], left: 48, promise: true }); } add('campaign'); }
  // ---- election
  if (S.m >= T.first && (S.m - T.first) % T.term === 0) {
    const was = sum(S.gov, q => S.seats[q]); write(S, true); S.seatsWas = S.seats; S.votesWas = S.votes; S.votes = vote(S); S.seats = seats(S.votes); S.pledge = null; S.log.swing += sum(S.seats, (x, q) => Math.abs(x - S.seatsWas[q])) / 2; S.terms = S.terms.map((t, q) => S.gov.includes(q) ? t + 1 : 0); add('election'); if (sum(S.gov, q => S.seats[q]) < 50 && was >= 50) S.log.lost++;
    form(S, ruler, 0); ev.push('government'); survey(S);
  }
  // ---- what you owe: a governing party wants one of its laws, a promise wants its law
  for (const o of S.owed) if (--o.left <= 0) { if (o.promise) { S.log.broken++; S.trust -= 8; remember(S, opinion(S, o.x[0]).map(v => -Math.max(0, v)), 3); } else if (S.gov.includes(o.q)) { S.log.walk++; S.gov = S.gov.filter(q => q !== o.q); o.walk = true; } }
  if (S.owed.some(o => o.walk)) { S.owed = S.owed.filter(o => o.left > 0); form(S, ruler, 5); ev.push('government'); } S.owed = S.owed.filter(o => o.left > 0);
  // ---- the bill: three readings. At each, the odds decide if somebody stands up against it; what then is yours to say
  if (S.bill) { const b = S.bill; b.p += (.5 + S.trust / 100) / 3.2;
    if (!open(S).some(x => same(x, b.x))) { S.log.fell++; S.bill = null; S.wait = 1; } // a new government doesn't want it
    else if (b.p >= 1) { const f = backing(S, b.x); let through = r() < f, foes = opinion(S, b.x).map(v => Math.min(0, v));
      if (!through) { add('hearing'); S.log.f += f; const does = ruler.hearing(S, f);
        if (does === 'deal') { S.coins -= 35; through = true; } else if (does === 'force') { S.trust -= 8; remember(S, foes, 2.5); S.log.force++; through = true; }
        else if (does === 'promise') { const g = GROUP.map((k, g) => [feels(S, VOICE[k], b.x), g]).sort((x, y) => x[0] - y[0])[0][1], x = wantsOf(S, g).find(x => x.n !== b.x.n && unopposed(S, x, S.gov)); if (x) { S.owed.push({ x: [x], left: 60, promise: true }); through = true; } } }
      b.p = 0; if (through) b.step++; else if (++b.stuck >= 3) { S.log.fell++; S.bill = null; S.wait = 1; }
      if (S.bill && b.step === 3) { const x = b.x; remember(S, opinion(S, x), 3.5); S.log[x.to === S.law[x.n] ? 'renewed' : 'passed']++; if (x.to === S.law[x.n]) S.times[x.n]++; S.law[x.n] = x.to; S.age[x.n] = 0; S.bill = null; S.wait = 1; S.owed = S.owed.filter(o => { const yes = o.x.some(y => same(y, x)); if (yes && o.promise) { S.log.kept++; S.trust += 4; } return !yes; }); } } }
  else if (--S.wait <= 0) { const x = ruler.bill(S, open(S)); if (x) { S.bill = { x, p: 0, step: 0, stuck: 0 }; add('law'); } }
  // ---- a movement: the least content group, over the law it wants most
  if (S.move) { if (S.law[S.move.n] === S.move.to && S.age[S.move.n] < 40) { S.move = null; S.moveWait = 12; } else if (--S.move.left <= 0) { S.strike = 6; S.trust -= 5; S.log.strikes++; S.move = null; S.moveWait = 12; } }
  else if (--S.moveWait <= 0) { const ap = approval(S), q = GROUP.map((_, q) => q).sort((x, y) => ap[x] - ap[y])[0], x = wantsOf(S, q)[0]; if (ap[q] < 47 && x) { S.move = { ...x, q, left: 30 }; add('movement'); } else S.moveWait = 3; }
  // ---- wishes, buildings, tax
  for (const w of S.wishes) if (--w.left <= 0) w.a.mem = w.a.mem.map(x => x - 6); S.wishes = S.wishes.filter(w => w.left > 0);
  if (--S.nextWish <= 0 && S.wishes.length < 3) { S.nextWish = 6 + Math.floor(r() * 4); const w = S.areas.filter(a => a.built < 4 && !S.wishes.some(w => w.a === a)).map(a => [sum(a.n, (n, p) => n * mood(a, p)) / sum(a.n) + r() * 12, a]).sort((x, y) => x[0] - y[0])[0]; if (w) { S.wishes.push({ a: w[1], left: 12 }); add('wish'); } }
  const site = ruler.build(S), price = site ? 60 + 30 * site.built : 0; if (site && S.coins > price + 10) { S.coins -= price; site.built++; const w = S.wishes.find(w => w.a === site); if (w) { site.mem = site.mem.map(x => x + 6); S.wishes.splice(S.wishes.indexOf(w), 1); } }
  if (!S.taxWait) { const t = ruler.tax(S, income(S) - spend(S)); if (t !== null && t !== S.tax) { S.tax = t; S.taxWait = 12; add('tax'); } }
  return ev;
}
// ---- the rulers. None of them is the right one.
const dear = (S, x) => (x.to === S.law[x.n] ? .2 * Math.max(0, costOf(S, optOf(S, x.n), x.n)) : costOf(S, LAWS[x.n].opt[x.to], x.n) - costOf(S, optOf(S, x.n), x.n)) < income(S) - spend(S) + Math.max(0, S.coins) / 40;
const top = l => l.sort((a, b) => b[0] - a[0]).map(x => x[1])[0];
const hear = (S, f) => S.coins > 80 ? 'deal' : S.owed.filter(o => o.promise).length < 1 && f > .3 ? 'promise' : S.trust > 60 ? 'force' : 'wait';
function plan(goal, tax, where, marks, hearing = hear) {
  const closer = (S, x) => Math.abs(x.to - goal[x.n]) < Math.abs(S.law[x.n] - goal[x.n]) || (x.to === S.law[x.n] && x.to === goal[x.n]);
  const away = (S, x) => Math.abs(x.to - goal[x.n]) > Math.abs(S.law[x.n] - goal[x.n]);
  return { goal, hearing, marks,
    bill: (S, can) => top(can.filter(x => dear(S, x)).map(x => { const due = S.owed.some(o => o.x.some(y => same(x, y)) && o.left < 26), street = S.move && same(S.move, x) && S.trust < 45; return [(due && !away(S, x) ? 1.6 : closer(S, x) ? 1 : due ? .5 : street ? .6 : -9) + backing(S, x) + (x.to === S.law[x.n] ? -.4 : 0), x]; }).filter(x => x[0] > .5)),
    govern: (S, all) => top(all.map(g => { return [worth(S, g) + 6 * Math.min(4, open(S, g).filter(x => closer(S, x)).length), g]; })),
    build: S => S.coins < 110 ? null : S.areas.filter(a => a.built < 4).sort(where)[0], tax: (S, net) => S.coins < 0 && net < 2 ? Math.min(1, S.tax + 1) : S.coins > 400 && net > 4 ? Math.max(-1, S.tax - 1) : S.coins > 150 && net > 2 && net < 8 ? tax : null,
    pledge: (S, can) => top(can.map(x => [(closer(S, x) ? 1 : 0) + backing(S, x), x])) };
}
const big = (a, b) => grown(b) - grown(a), GOAL = { week: 2, pension: 2, school: 2, care: 2, homes: 2, land: 1, child: 2, share: 2, trade: 1 };
const RULERS = {
  'Shared (much in common)': plan(GOAL, 1, big, a => a.built > 2 ? 1 : 0),
  'Light (low tax, free trade)': plan({ week: 1, pension: 1, school: 1, care: 1, homes: 0, land: 2, child: 1, share: 0, trade: 2 }, -1, (a, b) => a.built - b.built || big(a, b), () => 0),
  'Rooted (farms and homes)': plan({ week: 0, pension: 1, school: 0, care: 1, homes: 1, land: 0, child: 0, share: 1, trade: 0 }, 0, (a, b) => b.n[FARM] / grown(b) - a.n[FARM] / grown(a) || grown(a) - grown(b), a => a.start * .95 > grown(a) + a.young ? -1 : 0),
  'Listener (the widest government)': { marks: () => 0, hearing: hear, govern: (S, all) => top(all.map(g => [worth(S, g), g])), bill: (S, can) => top(can.filter(x => dear(S, x)).map(x => [backing(S, x) + (S.owed.some(o => o.x.some(y => same(x, y))) ? .4 : 0), x]).filter(x => x[0] > .6)), build: S => S.coins > 90 && S.wishes.length ? S.wishes[0].a : null, tax: (S, net) => S.coins < 0 && net < 2 ? 1 : S.coins > 300 ? 0 : null, pledge: (S, can) => top(can.map(x => [backing(S, x), x])) },
  'Forcer (Shared by force)': plan(GOAL, 1, big, () => 0, () => 'force'),
  'Asleep (never changes a thing)': { marks: () => 0, hearing: () => 'wait', govern: S => S.gov.length ? S.gov : [0, 1], bill: () => null, build: () => null, tax: () => null, pledge: () => null },
};
const POL = ['law', 'hearing', 'movement', 'campaign', 'election', 'government'], out = {}, polit = {}, lead = {}; let fail = 0;
for (const [name, ruler] of Object.entries(RULERS)) {
  const G = []; for (let s = 1; s <= REIGNS; s++) { const S = newGame(s); let last = 0, gap = 0, n = 0, pn = 0, plast = 0, pgap = 0, low = 99, tr = 0; const gov = {};
    for (let i = 1; i <= MONTHS; i++) {
      if (i % 12 === 0) { const w = S.areas.map(a => [ruler.marks(a), a]).filter(x => x[0]).slice(0, T.marks); S.areas.forEach(a => { a.step = 0; }); w.forEach(([x, a]) => { a.step = x; }); }
      const ev = month(S, ruler); if (ev.length) { n++; gap = Math.max(gap, i - last); last = i; } if (ev.some(e => POL.includes(e))) { pn++; pgap = Math.max(pgap, i - plast); plast = i; } low = Math.min(low, S.trust); tr += S.trust / MONTHS; if (S.gov.length) gov[S.gov.join()] = 1; }
    const p = people(S), t = sum(p), sol = P.map((_, k) => sum(S.areas, a => a.n[k] * a.sol[k]) / p[k]), g = S.areas.map(a => (grown(a) + a.young) / a.start * 100).sort((a, b) => a - b), town = S.areas.map(a => 100 * (a.n[WORK] + a.n[OFFICE] + a.n[STAFF]) / grown(a)).sort((a, b) => a - b), win = S.votes.map(v => v.indexOf(Math.max(...v)));
    G.push({ farm: 100 * p[FARM] / t, staff: 100 * p[STAFF] / t, owner: 100 * p[OWNER] / t, home: 100 * p[HOME] / t, living: sum(sol, (x, k) => x * p[k]) / t, 'rich-poor': Math.max(...sol) - Math.min(...sol), smallest: g[0], biggest: g.at(-1), 'town min': town[0], 'town max': town.at(-1), winners: new Set(win).size, gainers: new Set(S.votes.map((v, i) => { const w = S.votesWas[i], a = sum(v), b = sum(w), d = v.map((x, q) => x / a - w[q] / b); return d.indexOf(Math.max(...d)); })).size,
      ...S.log, atHearing: 100 * S.log.f / (S.log.hearing || 1), trust: tr, low, coins: S.coins, lead: S.seats.indexOf(Math.max(...S.seats)), most: Math.max(...S.seats), least: Math.min(...S.seats), inGov: S.gov.length, governments: Object.keys(gov).length, every: MONTHS / n, gap, politics: MONTHS / pn, politicsGap: pgap, ...Object.fromEntries(PARTY.map((k, q) => ['s_' + k, S.seats[q]])) }); }
  const avg = k => +(sum(G, x => x[k]) / G.length).toFixed(1), row = Object.fromEntries(Object.keys(G[0]).map(k => [k, avg(k)])); out[name] = row; lead[name] = G.map(x => x.lead);
  if (Object.values(row).some(x => !Number.isFinite(x)) || G.some(x => x.smallest < 20)) { fail++; console.log('FAIL', name); }
}
const show = (title, cols) => { console.log('\n' + title); console.table(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.fromEntries(cols.map(c => [c.replace('s_', ''), v[c]]))]))); };
console.log(`25 landskap with the same start, ${MONTHS} months, ${REIGNS} reigns each`);
show('The country at the end (% of grown-ups; people of a landskap, start = 100; % in town work)', ['farm', 'staff', 'owner', 'home', 'living', 'rich-poor', 'smallest', 'biggest', 'town min', 'town max']);
show('Ruling', ['passed', 'renewed', 'fell', 'force', 'kept', 'broken', 'walk', 'lost', 'swing', 'strikes', 'governments', 'trust', 'low', 'coins', 'atHearing']);
show('Months between things to decide (politics = law, hearing, movement, campaign, election, government)', ['law', 'hearing', 'movement', 'campaign', 'election', 'government', 'wish', 'every', 'gap', 'politics', 'politicsGap']);
show('The last election: biggest and smallest party, parties in government, and how many came first, or gained most, in some landskap', ['most', 'least', 'inGov', 'winners', 'gainers']);
const pc = (l, f) => Math.round(100 * l.filter(f).length / l.length), mean = l => (sum(l) / l.length).toFixed(1);
console.log(`Open steps after an election: a pair ${mean(stats.sizes)} on average, 3 to 6 in ${pc(stats.sizes, x => x >= 3 && x <= 6)}%, ${Math.min(...stats.sizes)} to ${Math.max(...stats.sizes)}; the government chosen ${mean(stats.gov)}, 3 to 6 in ${pc(stats.gov, x => x >= 3 && x <= 6)}%, at most ${Math.max(...stats.gov)}. Two different pairs share ${Math.round(100 * stats.alike / stats.pairs)}% of what they open; exactly alike: ${(100 * stats.twins / stats.pairs).toFixed(1)}%. Governments with nothing open: ${stats.none}`);
const plans = Object.keys(lead).slice(0, 3), sameLead = lead[plans[0]].filter((x, i) => plans.every(p => lead[p][i] === x)).length / REIGNS;
console.log(`The same party leads at the end under all three plans in ${Math.round(100 * sameLead)}% of the seeds`);
const [A, B, C] = Object.values(out), want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } }, far = (k, d) => [[A, B], [B, C], [A, C]].filter(([x, y]) => Math.abs(x[k] - y[k]) >= d).length, tr = [A, B, C].map(x => x.trust);
want(far('farm', 2) >= 2 && far('staff', 2) >= 2 && far('home', 3) >= 2, 'three rulers, three countries'); want([A, B, C].every(x => x.politics <= (HARD ? 6 : 5)), 'politics alone gives a choice at least every 5 months (6 under stress)');
want(Math.max(...tr) - Math.min(...tr) < 6, 'no plan is the right one: trust within 6'); want(pc(stats.sizes, x => x >= 3 && x <= 6) >= (HARD ? 75 : 90) && stats.none === 0 && stats.alike / stats.pairs < .5 && stats.twins / stats.pairs < .02, 'partners matter: 3 to 6 steps open, pairs differ, never none'); want(sameLead <= .5, 'in at least half the reigns, who leads depends on how you rule'); want([A, B, C].every(x => x.biggest - x.smallest > 10 && x.gainers >= 3), 'landskap grow apart and vote apart from an equal start');
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
