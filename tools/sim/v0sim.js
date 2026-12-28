// v0 balance check. Run: node tools/sim/v0sim.js
// Every number here is a GAME number, not history. All six areas start equal on purpose (PLACEHOLDER).
// It plays the game's own rules (game/js/clock.js, budget.js, rules.js) on the game's own pack.
'use strict';
const R = require('../load.js')();
const T = R.TUNE, E = R.packs.sweden.eras.folkhemmet;
const MONTHS = (E.end.year - E.start.year) * 12 + E.end.month - E.start.month + 1;
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
const price = (S, a, kind) => R.budget.price(S, a.id, kind);
const NOTCH = Object.keys(T.services); // lean, normal, generous
const pull = (S, a, lever, choice) => R.pull(S, a.id, lever, choice).ok;
// One pull a month at most: about what a thumb does at normal speed.
const rulers = {
  idle() {},
  careful(S, r) {
    const a = S.areas[Math.floor(r() * S.areas.length)];
    if (S.net < 5 && pull(S, a, 'tax', 'high')) return;
    if (S.net > 25 && S.coins > 200) { if (a.tax === 'high' ? pull(S, a, 'tax', 'normal') : pull(S, a, 'services', 'generous')) return; }
    if (S.coins > price(S, a, 'big') + 60) pull(S, a, 'project', 'big');
    else if (S.coins > price(S, a, 'small') + 60) pull(S, a, 'project', 'small');
  },
  greedy(S) {
    for (const a of S.areas) if (pull(S, a, 'tax', 'high') || pull(S, a, 'services', 'lean')) return;
  },
  generous(S, r) {
    for (const a of S.areas) if (pull(S, a, 'services', 'generous')) return;
    const a = S.areas[Math.floor(r() * S.areas.length)];
    if (pull(S, a, 'project', r() < 0.5 ? 'big' : 'small')) return;
    if (S.net < 4) pull(S, a, 'tax', a.tax === 'low' ? 'normal' : 'high'); // kind, not blind
    else if (S.net > 12) pull(S, a, 'tax', a.tax === 'high' ? 'normal' : 'low');
  },
  reckless(S) { // worst case: low tax everywhere, generous services whenever they unlock
    for (const a of S.areas) if (pull(S, a, 'tax', 'low') || pull(S, a, 'services', 'generous')) return;
  },
  random(S, r) {
    const a = S.areas[Math.floor(r() * S.areas.length)], L = ['tax', 'services', 'project'][Math.floor(r() * 3)], c = Object.keys(T[L]);
    pull(S, a, L, c[Math.floor(r() * c.length)]);
  },
};
function reign(name, seed, uneven) {
  const r = rng(seed * 7919 + 1), S = R.newGame(R.packs.sweden, 'folkhemmet');
  if (uneven) { // stress: throw the pack's own weights away
    const w = S.areas.map(() => 0.3 + r() * 2.7), tot = w.reduce((x, y) => x + y);
    S.areas.forEach((a, i) => { a.weight = w[i] * w.length / tot; }); S.net = R.budget.net(S);
  }
  const o = { min: 1e9, max: 0, poor: 0, longPoor: 0, full: 0, pulls: 0, stepbacks: 0, merges: 0, broke: false }; let run = 0;
  for (let i = 0; i < MONTHS; i++) {
    const before = JSON.stringify(S.areas); rulers[name](S, r); if (JSON.stringify(S.areas) !== before) o.pulls++;
    const was = Object.fromEntries(S.areas.map(a => [a.id, NOTCH.indexOf(a.services)])), ev = R.tick(S);
    o.stepbacks += S.areas.reduce((s, a) => s + was[a.id] - NOTCH.indexOf(a.services), 0); o.merges += ev.filter(e => e.type === 'change').length;
    if (!(S.coins >= 0) || (S.coins === 0 && S.net < 0)) o.broke = true;
    for (const a of S.areas) { o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size); }
    if (S.coins < Math.min(...S.areas.map(a => price(S, a, 'small')))) { o.poor++; o.longPoor = Math.max(o.longPoor, ++run); } else run = 0;
    if (S.coins >= T.cap) o.full++;
  }
  o.country = S.areas.reduce((s, a) => s + a.weight * a.size, 0) / 6; o.coins = S.coins; o.net = S.net; o.over = S.over;
  return o;
}
let bad = 0;
for (const uneven of [false, true]) {
  console.log(uneven ? '\nUneven areas (stress: weights 0.3-3)' : 'Equal areas (placeholder start)');
  console.table(Object.fromEntries(Object.keys(rulers).map(n => {
    const G = Array.from({ length: 200 }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(G.reduce((s, o) => s + o[k], 0) / G.length).toFixed(1);
    const min = Math.min(...G.map(o => o.min)), max = Math.max(...G.map(o => o.max));
    if (G.some(o => o.broke || !o.over || o.merges !== E.changes.length) || min < 53 || max > 205) bad++;
    return [n, { country: avg('country'), smallest: +min.toFixed(0), largest: +max.toFixed(0), coinsEnd: avg('coins'), netEnd: avg('net'), pulls: avg('pulls'), monthsPoor: avg('poor'), longestPoor: Math.max(...G.map(o => o.longPoor)), monthsFull: avg('full'), stepbacks: avg('stepbacks'), broke: G.filter(o => o.broke).length }];
  })));
}
console.log(bad ? 'FAIL ' + bad : 'OK: no reign went broke, every area stayed between 53 and 205');
process.exit(bad ? 1 : 0);
