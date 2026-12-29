// Big and small landskap: does it pay to look only at the big ones, or only at the small ones? A careful Ruler plays 27 years in several ways. Run: node tools/sim/bigsim.js [reigns] [way ...]
'use strict';
const R = require('../load.js')(), { rulers, rule, sum } = require('./rulers.js')(R), N = +process.argv[2] || 8, MONTHS = 324, K = R.pops.KEYS, only = process.argv.slice(3);
const up = S => [...S.areas].sort((a, b) => a.weight - b.weight), down = S => up(S).reverse(), sad = S => [...S.areas].sort((a, b) => a.mood - b.mood), five = (S, l, t) => l(S).slice(0, 5).some(a => a.step !== t && R.pull(S, a.id, 'step', t).ok);
const small = (S, a) => up(S).indexOf(a) < 8, large = (S, a) => up(S).indexOf(a) >= 17, part = f => S => S.areas.filter(a => f(S, a)).sort((a, b) => a.mood - b.mood);
// land: how it treats the landskap; hands: whom it helps. A ruler that builds keeps 100 coins
const build = l => S => S.coins > 160 && l(S).some(a => a.projects.length < 4 && S.coins - R.budget.price(S, a.id) > 100 && R.pull(S, a.id, 'project', ['homes', 'clinic', 'school'].sort((x, y) => a.projects.filter(p => p.kind === x).length - a.projects.filter(p => p.kind === y).length)[0]).ok), base = rulers.careful.land;
const help = l => S => { if (R.hands.list(S).length >= R.HANDTUNE.max) return; const t = l(S).flatMap(a => K.filter(k => R.pops.share(a, k) > 0.03).map(k => [R.pops.mood(a, k), a, k])).sort((x, y) => x[0] - y[0]).slice(0, 12); for (const [, a, k] of t) { const h = R.hands.best(S, a, k); if (h && S.coins > 40 + R.hands.preview(S, a.id, k, h).cost && R.hands.give(S, a.id, k, h)) return true; } };
const WAYS = { careful: {}, milkBig: { land: S => five(S, down, 1) || base(S) }, milkSmall: { land: S => five(S, up, 1) || base(S) }, giftBig: { land: S => (S.coins > 60 && five(S, down, -1)) || base(S) }, giftSmall: { land: S => (S.coins > 60 && five(S, up, -1)) || base(S) },
  buildBig: { land: S => build(part(large))(S) || base(S) }, buildSmall: { land: S => build(part(small))(S) || base(S) }, buildSad: { land: S => build(sad)(S) || base(S) }, handsBig: { hands: help(part(large)) }, handsSmall: { hands: help(part(small)) }, handsAll: { hands: help(sad) } };
const out = {}; for (const [n, w] of Object.entries(WAYS)) if (!only.length || only.includes(n)) {
  const o = { trust: 0, mood: 0, big: 0, small: 0, coins: 0, debt: 0, low: 0, lost: 0, thanks: 0, marks: 0 }, ru = { ...rulers.careful, ...(w.land ? { land: w.land } : {}) };
  for (let s = 1; s <= N; s++) { const S = R.newGame('sweden', 'folkhemmet', s); let min = 99; for (let i = 0; i < MONTHS; i++) { rule(S, ru, i, x => { if (x === 'lost') o.lost += 1 / N; }); if (w.hands && i % 2 === 0 && !S.over) w.hands(S); for (const e of R.tick(S)) if (e.thanks) o.thanks += 1 / N; const f = 1 / N / MONTHS, avg = l => sum(l, a => a.mood) / l.length, o1 = up(S);
    o.trust += S.trust * f; o.mood += sum(S.areas, a => a.mood * R.pops.adults(a)) / sum(S.areas, R.pops.adults) * f; o.big += avg(o1.slice(-8)) * f; o.small += avg(o1.slice(0, 8)) * f; o.coins += S.coins * f; if (S.coins < 0) o.debt += 1 / N; if (i > 23) min = Math.min(min, S.trust); } if (min < 35) o.low += 100 / N;
    o.sizeS = (o.sizeS || 0) + sum(up(S).slice(0, 5), a => a.size) / 5 / N; o.sizeB = (o.sizeB || 0) + sum(down(S).slice(0, 5), a => a.size) / 5 / N; o.max = Math.max(o.max || 0, ...S.areas.map(a => a.size)); o.min = Math.min(o.min || 999, ...S.areas.map(a => a.size)); }
  delete o.marks; out[n] = Object.fromEntries(Object.entries(o).map(([k, x]) => [k, +x.toFixed(1)]));
}
console.table(out);
