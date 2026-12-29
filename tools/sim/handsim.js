// "Up close": helping hands, and people who turn loyal or angry, played on top of the game's own files before a line of it is in the game. Run: node tools/sim/handsim.js   (one to two minutes); add "debt" for the debt floor
// EVERY NUMBER IS A GAME NUMBER (docs/pops-design.md, section 8). It wraps the rules; when hands.js is in the game, the wrapping goes and this file calls it.
'use strict';
const R = require('../load.js')(), { rulers, rule, sum } = require('./rulers.js')(R), MONTHS = 324, N = +(process.argv[2] ?? 5), K = R.pops.KEYS, P = R.pops, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const H = {
  max: 3, months: 24, rest: 24, envy: -6, gap: 8, near: 0.5, heart: 14, odds: 0.24, word: 0.06, mend: 0.5, quiet: 12,      // at once; how long; before the same people may have one again; memory of the saddest kind there, when it is this much sadder than the one you helped; how much of it reaches the same people next door; mood points a wholly loyal kind is worth; odds when all who lose by a law are loyal or angry; and for each hand among them; the price to make up for it when one of the group has a hand; months the clock of a crowd stands still while you listen, once for each crowd
  glad: 66, sour: 44, span: 20, up: 0.03, fade: 0.012, turn: 0.03,                        // above glad people grow loyal, below sour angry, at most `up` a month; both fade; turn: how fast good years cool the angry, and bad ones the loyal
  cost: { teach: 30, move: 20, home: 40, listen: 15 }, thanks: 6, // coins; trust when a hand is done and their face is better than when you gave it,
  teach: { gift: 1, more: 4, per: 25, a: 0.012, to: { farm: 'work', hand: 'work', work: 'desk', shop: 'desk', home: 'staff', desk: 'staff', staff: 'desk' } },
  move: { gift: 1, more: 6, per: 25, a: 0.010, who: ['hand', 'work', 'desk', 'staff', 'home'] },
  home: { gift: 1, more: 3.5, per: 60 },
  listen: { calm: 0.08, mem: 0.2, more: 1.8 },
};
const KINDS = Object.keys(H.cost), soft = p => (p.loyal || 0) - (p.angry || 0), heart = p => H.heart * soft(p);
let ON = false;
const pull = (S, a) => 100 * sum(['work', 'desk', 'staff'], k => a.pops[k].n) / P.adults(a) + 0.3 * (a.mood - 50) - 0.3 * P.size(a) + sum(a.projects, p => p.left > 0 ? 0 : 4);
const better = (S, a) => R.neighbours(S, a.id).map(id => R.area(S, id)).map(b => [pull(S, b) - pull(S, a), b]).sort((x, y) => y[0] - x[0])[0] || [0, null];
const gift = (S, a, k, h) => h === 'teach' ? H.teach.gift + H.teach.more * clamp((a.pops[H.teach.to[k]].living - a.pops[k].living) / H.teach.per, 0, 1) : h === 'move' ? H.move.gift + H.move.more * clamp(better(S, a)[0] / H.move.per, 0, 1) : h === 'home' ? (H.home.gift + H.home.more * clamp((P.size(a) - 100) / H.home.per, 0, 1)) * R.POPRULES.crowd[k] : 0;
const used = S => sum(S.areas, a => K.filter(k => a.pops[k].hand).length), price = (S, a, h) => Math.round(H.cost[h] * R.budget.price(S, a.id) / (R.TUNE.project.cost + R.TUNE.project.more * a.projects.length));
const can = (S, a, k, h) => !S.over && used(S) < H.max && !a.pops[k].hand && !a.pops[k].handRest && (h !== 'teach' || !!H.teach.to[k]) && (h !== 'move' || (H.move.who.includes(k) && better(S, a)[0] > 0)) && (h !== 'listen' || ((a.pops[k].angry || 0) > 0.05 || head(S, a, k))) && (!H.cost[h] || S.coins - price(S, a, h) >= 0);
const faceNo = (a, k) => R.mood.faceAt({ face: 'sulk' }, P.mood(a, k)).id === 'sulk' ? 0 : R.TUNE.mood.faces.findIndex(f => f.id === R.mood.faceAt({ face: 'sulk' }, P.mood(a, k)).id);
const saddest = a => K.filter(k => P.share(a, k) > 0.03).sort((x, y) => P.mood(a, x) - P.mood(a, y))[0];
function give(S, a, k, h) { if (!can(S, a, k, h)) return false; const m = P.mood(a, k); S.coins -= price(S, a, h); a.pops[k].hand = h; a.pops[k].handFace = faceNo(a, k); a.pops[k].handLeft = H.months; const o = saddest(a); if (o !== k && P.mood(a, o) < m - H.gap) P.remember(a, o, H.envy); return true; }
// ---- the rules, one month
const oldPops = P.tick; P.tick = S => {
  const ev = oldPops(S); if (!ON) return ev;
  for (const a of S.areas) for (const k of K) {
    const p = a.pops[k]; if (p.handRest) p.handRest--;
    if (p.hand) { const x = gift(S, a, k, p.hand) * R.POPRULES.glide, next = R.neighbours(S, a.id).map(id => R.area(S, id)); p.living += x; for (const b of next) b.pops[k].living += x * H.near;
      if (p.hand === 'teach') { const n = p.n * H.teach.a; p.n -= n; a.pops[H.teach.to[k]].n += n; }
      if (p.hand === 'move') { const [d, b] = better(S, a); if (d > 0) { const n = p.n * H.move.a, c = a.young * n / P.adults(a); p.n -= n; b.pops[k].n += n; a.young -= c; b.young += c; } }
      if (p.hand === 'listen') { const mem = H.listen.mem + H.listen.more * (p.angry || 0); p.angry = (p.angry || 0) * (1 - H.listen.calm); P.remember(a, k, mem); for (const b of next) { b.pops[k].angry = (b.pops[k].angry || 0) * (1 - H.listen.calm * H.near); P.remember(b, k, mem * H.near); } }
      if (!--p.handLeft) { const T = R.LAWTUNE.trust; if (faceNo(a, k) > p.handFace) { S.trust = Math.min(T.max, S.trust + H.thanks); S.thanks = (S.thanks || 0) + 1; } p.hand = null; p.handRest = H.rest; } }
    const m = P.mood(a, k), free = 1 - (p.loyal || 0) - (p.angry || 0), g = clamp((m - H.glad) / H.span, 0, 1), b = clamp((H.sour - m) / H.span, 0, 1);
    p.loyal = clamp((p.loyal || 0) * (1 - H.fade - H.turn * b) + H.up * g * free, 0, 1); p.angry = clamp((p.angry || 0) * (1 - H.fade - H.turn * g) + H.up * b * free, 0, 1);
  }
  return ev;
};
// Is this kind at the head of the crowd, where it first gathered, and does nobody listen there yet?
const head = (S, a, k) => { const m = S.move, o = m && R.GROUPS.find(g => g.id === m.group).of; return !!m && a.id === (m.told0 || m.home) && !!o[k] && !Object.keys(o).some(k => a.pops[k].hand === 'listen'); };
const soul = (S, g, f) => { const c = R.gov.clout(S); return sum(Object.keys(g.of), k => g.of[k] * c[k] * R.pops.average(S, k, a => f(a.pops[k]))) / sum(Object.keys(g.of), k => g.of[k] * c[k]); };
const oldGroups = R.gov.groups; R.gov.groups = S => { const o = oldGroups(S); if (ON) for (const g of R.GROUPS) o.approval[g.id] += soul(S, g, heart); return o; };
const oldOdds = R.laws.odds; R.laws.odds = function (S, l, t) { const o = oldOdds.call(this, S, l, t); if (!ON) return o; const c = R.gov.clout(S), f = R.gov.feel(S, l, t); const n = sum(S.areas, a => K.filter(k => a.pops[k].hand && f[k] < 0).length); return clamp(o + n * H.word + H.odds * sum(K, k => f[k] < 0 ? c[k] * R.pops.average(S, k, a => soft(a.pops[k])) : 0), 0.02, 0.98); }; // those who lose by it: loyal ones sit still, angry ones shout
const helps = (S, group) => S.areas.some(a => Object.keys(R.GROUPS.find(g => g.id === group).of).some(k => a.pops[k].hand));
const oldAnswer = R.laws.answer; R.laws.answer = function (S, how) { const T = R.LAWTUNE, m = T.mend; if (ON && S.hearing) T.mend = Math.round(m * (helps(S, S.hearing.group) ? H.mend : 1)); const r = oldAnswer.call(this, S, how); T.mend = m; return r; };
const oldCount = R.vote.count; R.vote.count = function (S) { const m = P.mood; if (ON) P.mood = (a, k) => clamp(m(a, k) + heart(a.pops[k]), 0, 100); const r = oldCount.call(this, S); P.mood = m; return r; };
const oldMove = R.move.tick; R.move.tick = function (S, busy) { if (ON && S.move) {
  const m = S.move, a = R.area(S, m.home); if (m.told0 === undefined) m.told0 = m.home; const at = R.area(S, m.told0) || a, on = Object.keys(R.GROUPS.find(g => g.id === m.group).of).some(k => at.pops[k].hand === 'listen'); // the crowd's first home counts, also when it grows elsewhere
  if (on && (m.heard || 0) < H.quiet) { m.heard = (m.heard || 0) + 1; const l = m.left, ev = oldMove.call(this, S, busy); if (S.move === m) { if (m.left < l) m.left = l; } return ev; } }
  return oldMove.call(this, S, busy); };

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
    ON = i >= from; let did = 0; const asked = S.asks.length, before = S.coins;
    rule(S, rulers[base], i, w => { if (w !== 'vote' && w !== 'lost') did++; else if (w === 'lost') o.lost++; });
    if (S.coins !== before && !did) did++;
    if (ON && i % 2 === 0 && used(S) < H.max) { const x = styles[style](S); if (x && (x[2] === 'listen' || S.coins > 40 + price(S, x[0], x[2])) && give(S, ...x)) { did++; o.hands++; h[x[2]]++; pops[x[1]] = (pops[x[1]] || 0) + 1; } }
    const ev = R.tick(S); o.crowds += ev.filter(e => e.type === 'move-start').length; o.strikes += ev.filter(e => e.type === 'strike').length; if (S.move && S.move.heard === 1 && S.move !== o.last) { o.heard++; } o.last = S.move && S.move.heard === 1 ? S.move : null; o.hearings += ev.filter(e => e.type === 'hearing').length; o.passed += ev.filter(e => e.type === 'law-pass').length;
    if (!S.bill) { o.empty++; if (!did && !(ON && style !== 'nobody' && used(S))) o.still++; } if (did) { o.picks++; quiet = 0; } else o.gap = Math.max(o.gap, ++quiet);
    o.trust += S.trust / MONTHS; if (i > 23) o.low = Math.min(o.low, S.trust); o.coins += S.coins / MONTHS; o.seats += sum(S.gov, p => S.seats[p]) / MONTHS;
    let n = 0, L = 0, A = 0, M = 0; for (const a of S.areas) for (const k of K) { const p = a.pops[k]; n += p.n; L += p.n * (p.loyal || 0); A += p.n * (p.angry || 0); M += p.n * P.mood(a, k); } o.loyal += 100 * L / n / MONTHS; o.angry += 100 * A / n / MONTHS; o.mood += M / n / MONTHS;
    if (o.trace) o.trace.push(S.trust);
  }
  ON = false; delete o.last; o.thanks = S.thanks || 0; return { o, h, pops, S };
}
// Is one hand always the best? The same people, the same day, every hand and none, 36 months on (coins left out, because spending a full chest makes everybody glad by itself): how much gladder (mood and loyalty) all people are, for each person helped, on average
const joy = S => { let s = 0; for (const a of S.areas) for (const k of K) s += a.pops[k].n * (P.mood(a, k) + heart(a.pops[k])); return s; };
function trial(S, id, k, h) { const C = JSON.parse(JSON.stringify(S)), a = R.area(C, id), n = a.pops[k].n; C.still = true; if (h) { const c = C.coins; C.coins = 999; if (!give(C, a, k, h)) return null; C.coins = c; } let s = 0; for (let i = 0; i < 36; i++) { R.tick(C); s += joy(C) / 36; } return s / n; }
function duel(S) {
  const l = all(S), pick = [...[...l].sort((x, y) => P.mood(...x) - P.mood(...y)).slice(0, 3), ...[...l].sort((x, y) => P.size(y[0]) - P.size(x[0])).slice(0, 3), ...Array.from({ length: 8 }, (_, i) => l[(i * 37 + S.year * 5) % l.length])];
  ON = true; const out = pick.map(([a, k]) => { const none = trial(S, a.id, k), v = KINDS.map(h => [h, trial(S, a.id, k, h)]).filter(x => x[1] !== null).map(([h, x]) => [h, x - none]).sort((x, y) => y[1] - x[1]); return { k, mood: P.mood(a, k), size: P.size(a), angry: a.pops[k].angry || 0, v }; }); ON = false; return out;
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
module.exports = { H, R, styles, reign, give, can, gift, KINDS, on: x => { ON = x; } };
if (require.main === module && process.argv[2] === 'debt') { debts(false); debts(true); }
else if (require.main === module) {
  const out = {}; if (N) for (const b of ['careful', 'shared', 'light', 'rooted', 'generous', 'nothing']) for (const s of b === 'careful' ? Object.keys(styles) : ['nobody', b === 'nothing' ? 'fireman' : 'planner']) {
    const n = b === 'careful' ? 2 * N : N, l = Array.from({ length: n }, (_, i) => reign(b, s, i + 1)), row = Object.fromEntries(Object.keys(l[0].o).map(k => [k, +(sum(l, x => x.o[k]) / n).toFixed(1)])); out[b + ' ' + s] = { ...row, ...Object.fromEntries(KINDS.map(k => [k, +(sum(l, x => x.h[k]) / n).toFixed(1)])) }; }
  const show = N ? Object.keys(Object.values(out)[0]) : []; if (N) for (const [n, r] of [['', Object.fromEntries(show.map(k => [k, k]))], ...Object.entries(out)]) console.log(n.padEnd(17) + show.map(k => String(r[k]).slice(0, 7).padStart(8)).join(''));
  const won = {}, worth = {}; let n = 0; for (const b of ['careful', 'light', 'shared', 'nothing']) for (const until of [48, 130, 230]) { const S = reign(b, 'nobody', until, 0, until).S; for (const x of duel(S)) if (x.v.length) { n++; const h = x.v[0][0]; (won[h] = won[h] || []).push(x); for (const [h, v] of x.v) (worth[h] = worth[h] || []).push(v); } }
  console.log(`\nThe best hand for ${n} peoples on 12 days`); for (const h of KINDS) { const l = won[h] || [], w = worth[h] || [0], mid = f => l.length ? (sum(l, f) / l.length).toFixed(0) : '-'; console.log(`${h.padEnd(7)} best ${Math.round(100 * l.length / n)}%  gives ${(sum(w) / w.length).toFixed(1)} (${Math.min(...w).toFixed(1)} to ${Math.max(...w).toFixed(1)}); where it wins: mood ${mid(x => x.mood)}, size ${mid(x => x.size)}, angry ${mid(x => 100 * x.angry)}%, ${[...new Set(l.map(x => x.k))].join(' ')}`); }
  // A reign of today goes on: switched on after 160 months, nobody loyal or angry, no hands. How far does trust stray from the same reign without it, in the first year and later?
  let jump = 0, first = 0; const T = (seed, from) => { const S = R.newGame('sweden', 'folkhemmet', seed), l = []; for (let i = 0; i < 220; i++) { ON = i >= from; rule(S, rulers.careful, i); R.tick(S); l.push(S.trust); if (i === from) first = Math.max(first, ...S.areas.flatMap(a => K.map(k => a.pops[k].loyal + a.pops[k].angry))); } ON = false; return l; };
  for (let q = 1; q <= 6; q++) { const x = T(q, 160), y = T(q, 999); for (let i = 160; i < 163; i++) jump = Math.max(jump, Math.abs(x[i] - y[i])); }
  console.log(`\nSwitched on in the middle of a reign: loyal and angry together at most ${(100 * first).toFixed(1)}% after a month, trust off by at most ${jump.toFixed(1)} in the first quarter`);
  let bad = 0; const want = (c, t) => { if (!c) { bad++; console.log('FAIL: ' + t); } };
  if (N) { for (const s of Object.keys(styles)) want(out['careful ' + s].trust >= 55 && out['careful ' + s].trust <= 70, 'careful trust 55 to 70 with ' + s); want(out['careful planner'].hearings < out['careful nobody'].hearings - 2, 'hands spare you hearings'); want(out['careful planner'].picks < 1.5 * out['careful nobody'].picks, 'not too many choices'); want(out['nothing fireman'].strikes >= 0.6 * out['nothing nobody'].strikes, 'listening buys time, it does not end strikes'); for (const s of ['saddest', 'fireman', 'planner']) want(out['careful ' + s].trust >= out['careful nobody'].trust + 2.5, s + ' is clearly better off than nobody'); want(Math.abs(out['careful dice'].trust - out['careful nobody'].trust) < 2.5, 'dice land about even'); }
  for (const h of KINDS) want((won[h] || []).length >= 0.08 * n && (won[h] || []).length <= 0.5 * n, h + ' is best somewhere, never everywhere'); want(first <= 0.031 && jump < 3, 'a fair zero');
  console.log(bad ? 'FAILED ' + bad : 'OK'); process.exitCode = bad ? 1 : 0;
}
