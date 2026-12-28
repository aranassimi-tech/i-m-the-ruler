// v0 balance check. Run: node tools/sim/v0sim.js
// Every number here is a GAME number, not history. All six areas start equal on purpose (PLACEHOLDER).
// Once game/js/rules.js and budget.js exist, load those instead of the copy below.
'use strict';
const T = {
  months: 324, startCoins: 120, cap: 999, stateCost: 15, pace: 0.10, cooldown: 6, rescueNet: 6, rescueLock: 12,
  tax: { low: { inc: 7, own: 10, nb: -3 }, normal: { inc: 10, own: 0, nb: 0 }, high: { inc: 13, own: -12, nb: 3 } },
  services: { lean: { cost: 3, own: -14, nb: -4 }, normal: { cost: 6, own: 0, nb: 0 }, generous: { cost: 8, own: 12, nb: 4 } },
  project: { small: { cost: 60, build: 6, own: 6, nb: 2 }, big: { cost: 150, build: 18, own: 16, nb: 5 } },
  projectLasts: 60, projectMax: 2,
};
const IDS = ['stockholm-city', 'stockholm-county', 'uppsala', 'sodermanland', 'vastmanland', 'orebro'];
const LINKS = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]]; // NEEDS SOURCE
const MERGE_MONTH = 18 * 12; // January 1968, NEEDS SOURCE record

function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function newGame(weights) {
  return { m: 0, coins: T.startCoins, stepbacks: 0,
    links: LINKS.map(l => l.map(i => IDS[i])),
    areas: IDS.map((id, i) => ({ id, weight: weights[i], size: 100, tax: 'normal', services: 'normal', wait: { tax: 0, services: 0 }, projects: [] })) };
}
const nbs = (S, a) => S.links.filter(l => l.includes(a.id)).map(l => S.areas.find(b => b.id === (l[0] === a.id ? l[1] : l[0])));
const live = a => a.projects.filter(p => p.left <= 0);
const sum = (a, k) => T.tax[a.tax][k] + T.services[a.services][k] + live(a).reduce((s, p) => s + T.project[p.kind][k], 0);
const target = (S, a) => 100 + sum(a, 'own') + nbs(S, a).reduce((s, b) => s + sum(b, 'nb'), 0);
const income = S => S.areas.reduce((s, a) => s + a.weight * a.size / 100 * T.tax[a.tax].inc, 0);
const spend = S => T.stateCost + S.areas.reduce((s, a) => s + a.weight * a.size / 100 * T.services[a.services].cost, 0);
const price = (a, kind) => Math.round(T.project[kind].cost * a.weight);
const canProject = (S, a, kind) => S.coins >= price(a, kind) && a.projects.length < T.projectMax && !a.projects.some(p => p.left > 0);
function pull(S, a, lever, choice) {
  if (lever === 'project') { if (!canProject(S, a, choice)) return false; S.coins -= price(a, choice); a.projects.push({ kind: choice, left: T.project[choice].build, life: T.projectLasts }); return true; }
  if (a.wait[lever] > 0 || a[lever] === choice) return false;
  a[lever] = choice; a.wait[lever] = T.cooldown; return true;
}
function merge(S) {
  const [c, k] = [S.areas[0], S.areas[1]], w = c.weight + k.weight;
  k.size = (c.size * c.weight + k.size * k.weight) / w; k.weight = w;
  k.projects = [...k.projects, ...c.projects].sort((x, y) => T.project[y.kind].own - T.project[x.kind].own || y.life - x.life).slice(0, T.projectMax);
  S.areas.shift(); S.links = S.links.filter(l => !l.includes(c.id));
}
function tick(S) {
  for (const a of S.areas) {
    a.wait.tax--; a.wait.services--;
    for (const p of a.projects) p.left > 0 ? p.left-- : p.life--;
    a.projects = a.projects.filter(p => p.life > 0);
  }
  const goals = S.areas.map(a => target(S, a));
  S.areas.forEach((a, i) => { a.size += (goals[i] - a.size) * T.pace; });
  let net = income(S) - spend(S);
  if (S.coins + net < 0) while (S.coins + net < 0 || net < T.rescueNet) { // empty chest: the dearest services step down until money comes in
    const a = S.areas.filter(x => x.services !== 'lean').sort((x, y) => T.services[y.services].cost * y.weight * y.size - T.services[x.services].cost * x.weight * x.size)[0];
    if (!a) { if (S.coins + net < 0) { S.broke = true; S.coins = -net; } break; }
    a.services = a.services === 'generous' ? 'normal' : 'lean'; a.wait.services = T.rescueLock; S.stepbacks++;
    net = income(S) - spend(S);
  }
  S.coins = Math.min(T.cap, S.coins + net); S.net = net; S.m++;
  if (S.m === MERGE_MONTH) merge(S);
}
// One pull a month at most: about what a thumb does at normal speed.
const rulers = {
  idle() {},
  careful(S, r) {
    const a = S.areas[Math.floor(r() * S.areas.length)];
    if (S.net < 5 && pull(S, a, 'tax', 'high')) return;
    if (S.net > 25 && S.coins > 200) { if (a.tax === 'high' ? pull(S, a, 'tax', 'normal') : pull(S, a, 'services', 'generous')) return; }
    if (S.coins > price(a, 'big') + 60) pull(S, a, 'project', 'big');
    else if (S.coins > price(a, 'small') + 60) pull(S, a, 'project', 'small');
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
  const r = rng(seed * 7919 + 1), w = IDS.map(() => uneven ? 0.3 + r() * 2.7 : 1), tot = w.reduce((x, y) => x + y);
  const S = newGame(w.map(x => x * 6 / tot)); S.net = income(S) - spend(S);
  const o = { min: 1e9, max: 0, poor: 0, longPoor: 0, full: 0, pulls: 0 }; let run = 0;
  for (let i = 0; i < T.months; i++) {
    const before = JSON.stringify(S.areas); rulers[name](S, r); if (JSON.stringify(S.areas) !== before) o.pulls++;
    tick(S);
    for (const a of S.areas) { o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size); }
    if (S.coins < Math.min(...S.areas.map(a => price(a, 'small')))) { o.poor++; o.longPoor = Math.max(o.longPoor, ++run); } else run = 0;
    if (S.coins >= T.cap) o.full++;
  }
  o.country = S.areas.reduce((s, a) => s + a.weight * a.size, 0) / 6; o.coins = S.coins; o.net = S.net; o.stepbacks = S.stepbacks; o.broke = !!S.broke;
  return o;
}
let bad = 0;
for (const uneven of [false, true]) {
  console.log(uneven ? '\nUneven areas (stress: weights 0.3-3)' : 'Equal areas (placeholder start)');
  console.table(Object.fromEntries(Object.keys(rulers).map(n => {
    const R = Array.from({ length: 200 }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(R.reduce((s, o) => s + o[k], 0) / R.length).toFixed(1);
    const min = Math.min(...R.map(o => o.min)), max = Math.max(...R.map(o => o.max));
    if (R.some(o => o.broke) || min < 53 || max > 205) bad++;
    return [n, { country: avg('country'), smallest: +min.toFixed(0), largest: +max.toFixed(0), coinsEnd: avg('coins'), netEnd: avg('net'), pulls: avg('pulls'), monthsPoor: avg('poor'), longestPoor: Math.max(...R.map(o => o.longPoor)), monthsFull: avg('full'), stepbacks: avg('stepbacks'), broke: R.filter(o => o.broke).length }];
  })));
}
console.log(bad ? 'FAIL ' + bad : 'OK: no reign went broke, every area stayed between 53 and 205');
process.exit(bad ? 1 : 0);
