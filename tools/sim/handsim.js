// "Up close": helping hands, and people who turn loyal or angry, played with the game's own rules (hands.js). Run: node tools/sim/handsim.js   (one to two minutes); add "debt" for the debt floor
// EVERY NUMBER IS A GAME NUMBER (docs/pops-design.md, section 8). The numbers are R.HANDTUNE in data/pops.js.
'use strict';
const R = require('../load.js')(), { rulers, rule, sum } = require('./rulers.js')(R), MONTHS = 324, N = +(process.argv[2] ?? 5), K = R.pops.KEYS, P = R.pops, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const H = R.HANDTUNE, KINDS = Object.keys(H.cost), MAX = H.max, UP = H.up, heart = p => H.heart * R.hands.soft(p); // the numbers: data/pops.js; the rules: hands.js
let ON = false; const set = (on, hands = true) => { ON = on; H.up = on ? UP : 0; H.max = on && hands ? MAX : 0; }; // off: nobody turns loyal or angry, and no hands
const gift = R.hands.gift, head = R.hands.head, used = S => R.hands.list(S).length, price = (S, a, h) => R.hands.preview(S, a.id, 'work', h).cost, can = (S, a, k, h) => R.hands.can(S, a.id, k, h).ok, give = (S, a, k, h) => R.hands.give(S, a.id, k, h);
// ---- who gets a hand: four thumbs, and nobody. Each sees only what the screens show
const all = S => S.areas.flatMap(a => K.filter(k => !a.pops[k].hand && P.share(a, k) > 0.03).map(k => [a, k])), top = l => l.sort((x, y) => y[0] - x[0])[0];
const suits = (S, a, k) => [...KINDS].map(h => [can(S, a, k, h) ? h === 'listen' ? (head(S, a, k) ? 9 : 0) + 0.4 + 7 * (a.pops[k].angry || 0) : gift(S, a, k, h) : -1, h]).sort((x, y) => y[0] - x[0])[0];
const by = f => S => { const l = all(S).map(([a, k]) => [f(S, a, k), a, k]).sort((x, y) => y[0] - x[0]).slice(0, 12).map(x => [suits(S, x[1], x[2]), x]).find(x => x[0][0] > 0); return l && [l[1][1], l[1][2], l[0][1]]; };
const loud = (S, a, k) => a.pops[k].n * R.LAWTUNE.power[k];
const styles = {
  nobody: () => null,
  saddest: by((S, a, k) => -P.mood(a, k)),                                                       // whoever has it worst
  loudest: by((S, a, k) => loud(S, a, k)),                                                        // votes and clout
  fireman: by((S, a, k) => (head(S, a, k) ? 1e6 : 0) + (a.pops[k].angry || 0) * loud(S, a, k)), // the angry, and the head of a crowd
  planner: by((S, a, k) => { const l = R.laws.open(S), at = S.bill || (l.length && l.map(x => [R.laws.odds(S, x.law, x.to), x]).sort((x, y) => y[0] - x[0])[0][1]); return (at && R.gov.feel(S, at.law, at.to)[k] < 0 ? 50 : 0) - P.mood(a, k) + (head(S, a, k) ? 45 : 0); }), // those who lose by the next law, the saddest first
  dice: S => { const l = all(S), r = (S.month * 7 + S.year * 13) % l.length, [a, k] = l[r], c = KINDS.filter(h => can(S, a, k, h)); return c.length ? [a, k, c[S.month % c.length]] : null; },
};
function reign(base, style, seed, from = 0, until = MONTHS) {
  const S = R.newGame('sweden', 'folkhemmet', seed), o = { trust: 0, low: 99, hands: 0, lost: 0, crowds: 0, strikes: 0, heard: 0, hearings: 0, passed: 0, loyal: 0, angry: 0, mood: 0, empty: 0, still: 0, gap: 0, picks: 0, coins: 0, seats: 0, thanks: 0 }, h = Object.fromEntries(KINDS.map(k => [k, 0])), pops = {}; let quiet = 0;
  for (let i = 0; i < until && !S.over; i++) {
    set(i >= from, style !== 'nobody'); let did = 0; const asked = S.asks.length, before = S.coins;
    rule(S, rulers[base], i, w => { if (w !== 'vote' && w !== 'lost') did++; else if (w === 'lost') o.lost++; });
    if (S.coins !== before && !did) did++;
    if (ON && i % 2 === 0 && used(S) < H.max) { const x = styles[style](S); if (x && (x[2] === 'listen' || S.coins > 40 + price(S, x[0], x[2])) && give(S, ...x)) { did++; o.hands++; h[x[2]]++; pops[x[1]] = (pops[x[1]] || 0) + 1; } }
    const ev = R.tick(S); o.thanks += ev.filter(e => e.thanks).length; o.crowds += ev.filter(e => e.type === 'move-start').length; o.strikes += ev.filter(e => e.type === 'strike').length; if (S.move && S.move.heard === 1 && S.move !== o.last) { o.heard++; } o.last = S.move && S.move.heard === 1 ? S.move : null; o.hearings += ev.filter(e => e.type === 'hearing').length; o.passed += ev.filter(e => e.type === 'law-pass').length;
    if (!S.bill) { o.empty++; if (!did && !(ON && style !== 'nobody' && used(S))) o.still++; } if (did) { o.picks++; quiet = 0; } else o.gap = Math.max(o.gap, ++quiet);
    o.trust += S.trust / MONTHS; if (i > 23) o.low = Math.min(o.low, S.trust); o.coins += S.coins / MONTHS; o.seats += sum(S.gov, p => S.seats[p]) / MONTHS;
    let n = 0, L = 0, A = 0, M = 0; for (const a of S.areas) for (const k of K) { const p = a.pops[k]; n += p.n; L += p.n * (p.loyal || 0); A += p.n * (p.angry || 0); M += p.n * P.mood(a, k); } o.loyal += 100 * L / n / MONTHS; o.angry += 100 * A / n / MONTHS; o.mood += M / n / MONTHS;
    if (o.trace) o.trace.push(S.trust);
  }
  delete o.last; return { o, h, pops, S };
}
// Is one hand always the best? The same people, the same day, every hand and none, 36 months on (coins left out, because spending a full chest makes everybody glad by itself): how much gladder (mood and loyalty) all people are, for each person helped, on average
const joy = S => { let s = 0; for (const a of S.areas) for (const k of K) s += a.pops[k].n * (P.mood(a, k) + heart(a.pops[k])); return s; };
function trial(S, id, k, h) { const C = JSON.parse(JSON.stringify(S)), a = R.area(C, id), n = a.pops[k].n; C.still = true; if (h) { const c = C.coins; C.coins = 999; if (!give(C, a, k, h)) return null; C.coins = c; } let s = 0; for (let i = 0; i < 36; i++) { R.tick(C); s += joy(C) / 36; } return s / n; }
function duel(S) {
  const l = all(S), pick = [...[...l].sort((x, y) => P.mood(...x) - P.mood(...y)).slice(0, 3), ...[...l].sort((x, y) => P.size(y[0]) - P.size(x[0])).slice(0, 3), ...Array.from({ length: 8 }, (_, i) => l[(i * 37 + S.year * 5) % l.length])];
  set(true); const out = pick.map(([a, k]) => { const none = trial(S, a.id, k), v = KINDS.map(h => [h, trial(S, a.id, k, h)]).filter(x => x[1] !== null).map(([h, x]) => [h, x - none]).sort((x, y) => y[1] - x[1]); return { k, mood: P.mood(a, k), size: P.size(a), angry: a.pops[k].angry || 0, v }; }); return out;
}
// ---- the debt: `node tools/sim/handsim.js debt`. A floor the bank holds, and what a look 12 months ahead would have said
const D = { floor: -500, trust: 1 };
function debts(limit) {
  const oldSettle = R.budget.settle; let hits = 0; if (limit) R.budget.settle = function (S) { const ev = oldSettle.call(this, S); if (S.coins < D.floor) { S.coins = D.floor; if (!S.still) { hits++; S.trust = Math.max(R.LAWTUNE.trust.min, S.trust - D.trust); } } return ev; };
  const ahead = S => { const C = JSON.parse(JSON.stringify(S)); C.still = true; for (let i = 0; i < 12; i++) R.tick(C); return C.coins; };
  // Bea's way: careful until 1960, then low tax and every law; after `years` careful again
  const spree = (seed, years) => { const S = R.newGame("sweden", "folkhemmet", seed), o = { worst: 0, trust: 0, wild: 0, back: 0, warned: -1, crossed: -1 }; let bad = null;
    for (let i = 0; i < MONTHS; i++) { const mad = i >= 120 && i < 120 + years * 12; rule(S, mad ? { ...rulers.everything, land: rulers.reckless.land } : rulers.careful, i); if (mad && S.tax > -1) R.pull(S, null, 'tax', -1); R.tick(S);
      if (i >= 120 && o.crossed < 0) { if (o.warned < 0 && ahead(S) < R.TUNE.credit) o.warned = i; if (S.coins < R.TUNE.credit) o.crossed = i; } if (mad) o.wild += S.trust / years / 12; o.worst = Math.min(o.worst, S.coins); if (i >= 120 + years * 12) { o.trust += S.trust / (MONTHS - 120 - years * 12); if (S.coins < 0) o.back++; } } return o; };
  for (const y of [4, 8]) { const l = Array.from({ length: 8 }, (_, i) => spree(i + 1, y)), m = f => (sum(l, f) / l.length).toFixed(1); console.log(`${limit ? 'floor ' + D.floor : 'no floor '} ${y} wild years: deepest ${m(x => x.worst)}, trust ${m(x => x.wild)}, then ${m(x => x.back)} months in debt, trust ${m(x => x.trust)}; past the bank's line in ${l.filter(x => x.crossed >= 0).length} of 8, seen ${m(x => x.crossed < 0 ? 0 : x.crossed - x.warned)} months before`); }
  R.budget.settle = oldSettle;
}
module.exports = { H, R, styles, reign, give, can, gift, KINDS, on: set };
if (require.main === module && process.argv[2] === 'debt') { debts(false); debts(true); }
else if (require.main === module) {
  const out = {}; if (N) for (const b of ['careful', 'shared', 'light', 'rooted', 'generous', 'nothing']) for (const s of b === 'careful' ? Object.keys(styles) : ['nobody', b === 'nothing' ? 'fireman' : 'planner']) {
    const n = b === 'careful' ? 2 * N : N, l = Array.from({ length: n }, (_, i) => reign(b, s, i + 1)), row = Object.fromEntries(Object.keys(l[0].o).map(k => [k, +(sum(l, x => x.o[k]) / n).toFixed(1)])); out[b + ' ' + s] = { ...row, ...Object.fromEntries(KINDS.map(k => [k, +(sum(l, x => x.h[k]) / n).toFixed(1)])) }; }
  const show = N ? Object.keys(Object.values(out)[0]) : []; if (N) for (const [n, r] of [['', Object.fromEntries(show.map(k => [k, k]))], ...Object.entries(out)]) console.log(n.padEnd(17) + show.map(k => String(r[k]).slice(0, 7).padStart(8)).join(''));
  const won = {}, worth = {}; let n = 0; for (const b of ['careful', 'light', 'shared', 'nothing']) for (const until of [48, 130, 230]) { const S = reign(b, 'nobody', until, 0, until).S; for (const x of duel(S)) if (x.v.length) { n++; const h = x.v[0][0]; (won[h] = won[h] || []).push(x); for (const [h, v] of x.v) (worth[h] = worth[h] || []).push(v); } }
  console.log(`\nThe best hand for ${n} peoples on 12 days`); for (const h of KINDS) { const l = won[h] || [], w = worth[h] || [0], mid = f => l.length ? (sum(l, f) / l.length).toFixed(0) : '-'; console.log(`${h.padEnd(7)} best ${Math.round(100 * l.length / n)}%  gives ${w.sort((x, y) => x - y)[w.length >> 1].toFixed(1)} (${Math.min(...w).toFixed(1)} to ${Math.max(...w).toFixed(1)}); where it wins: mood ${mid(x => x.mood)}, size ${mid(x => x.size)}, angry ${mid(x => 100 * x.angry)}%, ${[...new Set(l.map(x => x.k))].join(' ')}`); }
  // A reign of today goes on: switched on after 160 months, nobody loyal or angry, no hands. How far does trust stray from the same reign without it, in the first year and later?
  let jump = 0, first = 0; const T = (seed, from) => { const S = R.newGame('sweden', 'folkhemmet', seed), l = []; for (let i = 0; i < 220; i++) { set(i >= from, false); rule(S, rulers.careful, i); R.tick(S); l.push(S.trust); if (i === from) first = Math.max(first, ...S.areas.flatMap(a => K.map(k => a.pops[k].loyal + a.pops[k].angry))); } return l; };
  for (let q = 1; q <= 6; q++) { const x = T(q, 160), y = T(q, 999); for (let i = 160; i < 163; i++) jump = Math.max(jump, Math.abs(x[i] - y[i])); }
  console.log(`\nSwitched on in the middle of a reign: loyal and angry together at most ${(100 * first).toFixed(1)}% after a month, trust off by at most ${jump.toFixed(1)} in the first quarter`);
  let bad = 0; const want = (c, t) => { if (!c) { bad++; console.log('FAIL: ' + t); } };
  if (N) { for (const s of Object.keys(styles)) want(out['careful ' + s].trust >= 55 && out['careful ' + s].trust <= 70, 'careful trust 55 to 70 with ' + s); want(out['careful planner'].hearings < out['careful nobody'].hearings - 2, 'hands spare you hearings'); want(out['careful planner'].picks < 1.5 * out['careful nobody'].picks, 'not too many choices'); want(out['nothing fireman'].strikes >= 0.6 * out['nothing nobody'].strikes, 'listening buys time, it does not end strikes'); for (const s of ['saddest', 'fireman', 'planner']) want(out['careful ' + s].trust >= out['careful nobody'].trust + 2.5, s + ' is clearly better off than nobody'); want(out['careful dice'].trust - out['careful nobody'].trust < 0.5 * (out['careful planner'].trust - out['careful nobody'].trust), 'thought gains at least twice what dice do'); }
  for (const h of KINDS) want((won[h] || []).length >= 0.08 * n && (won[h] || []).length <= 0.5 * n, h + ' is best somewhere, never everywhere'); want(first <= 0.031 && jump < 3, 'a fair zero');
  console.log(bad ? 'FAILED ' + bad : 'OK'); process.exitCode = bad ? 1 : 0;
}
