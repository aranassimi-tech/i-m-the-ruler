// Balance check for docs/v02-spec.md. Run: node tools/sim/v02sim.js
// Every number is a GAME number, not history. Plays the game's own rules on the game's own pack; the first table sets all weights to 1.
'use strict';
const R = require('../load.js')(), T = R.TUNE, MONTHS = 324;
const PACK = R.packs.sweden, ERA = 'folkhemmet';

// ---- the rulers: one pull every second month at most, about what a thumb does ----
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pull = (S, a, l, c) => R.pull(S, a.id, l, c).ok;
const after = (S, q) => { const p = R.preview(S, q.area, q.lever, q.choice); return { coins: S.coins - p.cost, net: S.net + p.perMonth }; };
const rulers = {
  nothing() {},
  careful(S) {
    const happy = [...S.areas].sort((x, y) => y.mood - x.mood);
    for (const q of [...S.asks].sort((x, y) => R.area(S, x.area).mood - R.area(S, y.area).mood)) {
      const z = after(S, q); if (z.coins >= 30 && z.net >= 1 && pull(S, R.area(S, q.area), q.lever, q.choice)) return;
    }
    if (S.net < 3 || S.coins < 0) for (const a of happy) if ((a.services === 'generous' && pull(S, a, 'services', 'normal')) || (a.tax !== 'high' && pull(S, a, 'tax', a.tax === 'low' ? 'normal' : 'high')) || (S.coins < -200 && a.services === 'normal' && pull(S, a, 'services', 'lean'))) return;
    if (S.coins > 260) pull(S, happy[24], 'project', 'big');
  },
  greedy(S) { for (const a of S.areas) if (pull(S, a, 'tax', 'high') || pull(S, a, 'services', 'lean')) return; },
  // high tax everywhere, all of it spent on big projects: the strongest plain plan we found
  builder(S) {
    const a = [...S.areas].sort((x, y) => x.mood - y.mood || x.size - y.size);
    if (S.coins >= 170) for (const x of a) if (pull(S, x, 'project', 'big')) return;
    for (const x of a) if (x.tax !== 'high' && pull(S, x, 'tax', 'high')) return;
  },
  generous(S, r) {
    for (const q of S.asks) if (pull(S, R.area(S, q.area), q.lever, q.choice)) return;
    const a = S.areas[Math.floor(r() * S.areas.length)];
    if (S.net < (S.coins < 0 ? 4 : -6)) pull(S, a, 'tax', a.tax === 'low' ? 'normal' : 'high'); else if (S.net > 4) pull(S, a, 'services', 'generous') || pull(S, a, 'project', 'small');
  },
  reckless(S) { for (const a of S.areas) if (pull(S, a, 'services', 'generous') || pull(S, a, 'tax', 'low')) return; },
  // four reckless years, then careful: can you climb out?
  repents(S, r) { (S.year < 1954 ? rulers.reckless : rulers.careful)(S, r); },
};
function reign(name, seed, uneven) {
  const r = rng(seed * 7919 + 1), S = R.newGame(PACK, ERA, seed);
  if (!uneven) S.areas.forEach(a => { a.weight = 1; });
  else { const w = S.areas.map(() => 0.1 + 3.4 * r() ** 2), tot = w.reduce((x, y) => x + y); S.areas.forEach((a, i) => { a.weight = w[i] * 25 / tot; }); }
  S.net = R.budget.net(S);
  const o = { min: 1e9, max: 0, pulls: 0, full: 0, debt: 0, worst: 0, bad: 0, asks: 0, yes: 0, hard: 0, quiet: 0, gap: 0, black: 0, broke: 0, lines: 0, cards: 0, peak: 0, y4: 0 }; let last = 0, out = 0;
  for (let i = 0; i < MONTHS; i++) {
    if (i % 2) { const was = JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])), open = S.asks.length;
      rulers[name](S, r); if (JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])) !== was) o.pulls++; o.yes += open - S.asks.length; }
    const wasNet = S.net, ev = R.tick(S); o.lines += R.ticker.filter(ev, S).length; o.cards += ev.filter(e => e.type === 'change').length;
    let choice = false;
    if (!S.asks.length) o.quiet++;
    for (const e of ev) if (e.type === 'ask') { o.asks++;
      // a real choice: saying yes to what is on the map now would leave under 60 coins, or under +2 a month
      const all = S.asks.reduce((s, q) => { const p = after(S, q); return { c: s.c - (S.coins - p.coins), n: s.n + p.net - S.net }; }, { c: S.coins, n: S.net });
      if ((all.c < 60 || all.n < 2) && S.asks.some(q => R.can(S, q.area, q.lever, q.choice).ok)) choice = true; }
    if (wasNet >= 0 && S.net < 0) choice = true;
    o.bad += S.areas.filter(a => ['grumpy', 'sulk'].includes(a.face)).length / 25; if (S.coins < 0) o.debt++; o.worst = Math.min(o.worst, S.coins);
    if (name === 'repents' && S.year >= 1954 && !out && S.coins >= 0) out = i - 48;
    if (choice) { o.hard++; o.gap = Math.max(o.gap, i - last); last = i; }
    if (!Number.isFinite(S.coins) || !Number.isFinite(S.state)) o.broke = 1;
    for (const a of S.areas) { o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size); }
    if (S.coins >= T.cap) o.full++; if (i === 44) o.y4 = S.coins; o.peak = Math.max(o.peak, S.coins);
  }
  return Object.assign(o, { country: S.areas.reduce((s, a) => s + a.weight * a.size, 0) / 25, coins: S.coins, net: S.net, best: S.best, out: out || (name === 'repents' ? 999 : 0), over: S.over });
}
let fail = 0;
function table(uneven) {
  const N = uneven ? 12 : 24; // the stress table needs less to be sure
  console.log(`\n${uneven ? 'uneven landskap (stress, weights 0.05-3)' : '25 equal landskap'}, ${N} reigns each`); const res = {};
  for (const n of Object.keys(rulers)) {
    const G = Array.from({ length: N }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(G.reduce((s, o) => s + o[k], 0) / N).toFixed(1), hi = k => Math.round(Math.max(...G.map(o => o[k]))), lo = k => Math.round(Math.min(...G.map(o => o[k])));
    if (G.some(o => o.broke || !o.over || o.min < 10 || o.cards !== PACK.eras[ERA].changes.length)) { fail++; console.log('FAIL', n); }
    res[n] = { country: avg('country'), min: lo('min'), max: hi('max'), pulls: avg('pulls'), coins45: avg('y4'), peak: avg('peak'), coinsEnd: avg('coins'), netEnd: avg('net'), full: avg('full'),
      inDebt: avg('debt'), worst: lo('worst'), 'bad%': +(avg('bad') / 3.24).toFixed(0), asks: avg('asks'), yes: avg('yes'), choices: avg('hard'), every: +(324 / avg('hard')).toFixed(1), longGap: avg('gap'), quiet: avg('quiet'), best: avg('best'), lines: avg('lines'), out: avg('out') };
  }
  console.table(res); return res;
}
const a = table(false); table(true);
const want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } };
want(a.careful.every <= 5, 'careful meets a real choice at least every 5 months'); want(a.careful.full === 0 && a.nothing.coins45 < 200, 'the chest does not fill by itself');
want(a.careful.country > a.nothing.country && a.careful.country > a.greedy.country, 'care pays'); want(a.repents.out < 120, 'debt can be climbed out of within ten years');
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
