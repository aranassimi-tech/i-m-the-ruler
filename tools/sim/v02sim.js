// Balance check for docs/v02-spec.md. Run: node tools/sim/v02sim.js [1|2]
// Every number is a GAME number, not history. Plays the game's own pack; the first table of each step sets all weights to 1.
// Step 1 = the game's own rules, untouched. Step 2 = the same plus mood, asks, debt and streak, patched on here.
// When game/js/rules.js has step 2 itself (R.mood exists), the patch is skipped and the game's own rules are played.
'use strict';
const R = require('../load.js')(), T = R.TUNE, MONTHS = 324, N = 24;
const PACK = R.packs.sweden, ERA = 'folkhemmet';

// ---- the numbers of the spec's step 2 (step 1's are the game's own R.TUNE) ----
const T2 = {
  stateCost: 98, stateGrow: 0.5, greed: { over: 200, per: 60 }, // the state's bill a month in 1950; each January adds stateGrow, and 1 per 60 coins over 200
  upkeep: { small: 0.4, big: 1 },                             // a standing project costs this a month, times weight
  cap: 999, credit: -200, interest: 0.015, interestMax: 10, belt: 6, stateMin: 70, // past credit the bank only allows levers that earn
  mood: { start: 55, base: 50, pace: 0.12, tax: { low: 10, normal: 0, high: -10 }, services: { lean: -10, normal: 0, generous: 10 },
    project: { small: 4, big: 8 }, debtPer: 50, debtMax: 6, fade: 0.04,
    faces: [ // from, tax paid, points on the size target
      { id: 'sulk', from: 0, pay: 0.65, grow: -14 }, { id: 'grumpy', from: 20, pay: 0.85, grow: -6 }, { id: 'calm', from: 34, pay: 1, grow: 0 }, { id: 'happy', from: 62, pay: 1.05, grow: 4 }] },
  ask: { first: 3, gap: [3, 5], open: 12, max: 3, rest: 24, yes: 16, no: -18 },
  streak: { hold: 12, drop: 3 },
};

function patch() {
  if (R.mood) return; Object.assign(T, T2);
  const M = T.mood, faceOf = a => M.faces.reduce((f, x) => a.mood >= x.from ? x : f), B = R.budget;
  R.mood = { face: faceOf, target: (S, a) => M.base + M.tax[a.tax] + M.services[a.services] + a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : M.project[p.kind]), 0)
    + a.memory - Math.min(M.debtMax, Math.max(0, -S.coins) / M.debtPer) };
  const target = R.target; R.target = (S, id) => target(S, id) + faceOf(R.area(S, id)).grow;
  const taxOf = B.taxOf; B.taxOf = a => taxOf(a) * faceOf(a).pay;
  const costOf = B.costOf; B.costOf = a => costOf(a) + a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : T.upkeep[p.kind] * Math.max(T.priceFloor, a.weight)), 0);
  B.interest = S => Math.min(T.interestMax, Math.max(0, -S.coins) * T.interest);
  B.spend = function (S) { return S.state + this.interest(S) + S.areas.reduce((s, a) => s + this.costOf(a), 0); };
  B.settle = function (S) { S.net = this.net(S); S.coins = Math.min(T.cap, S.coins + S.net); return []; };
  const can = R.can; R.can = (S, id, l, c) => {
    const had = S.coins; S.coins = Infinity; const r = can(S, id, l, c); S.coins = had; if (!r.ok) return r;
    const a = R.area(S, id), worse = l === 'tax' ? T.tax[c].inc < T.tax[a.tax].inc : l === 'services' ? T.services[c].cost > T.services[a.services].cost : true;
    return worse && had - (l === 'project' ? B.price(S, id, c) : 0) < T.credit ? { ok: false, why: 'coins' } : r;
  };
  const newGame = R.newGame; R.newGame = (p, e, seed) => {
    const T0 = T.stateCost, S = { state: T0, coins: 0, areas: [] }; B.spend0 = B.spend; B.spend = () => 0;
    Object.assign(S, newGame(p, e)); B.spend = B.spend0;
    Object.assign(S, { state: T0, seed: seed || 1, asks: [], nextAsk: T.ask.first, streak: 0, best: 0, streakLeft: 0, last: null });
    for (const a of S.areas) Object.assign(a, { mood: M.start, memory: 0, asked: -99 });
    S.net = B.net(S); return S;
  };
  const RANK = { tax: ['high', 'normal', 'low'], services: ['lean', 'normal', 'generous'], project: ['small', 'big'] };
  const pull = R.pull; R.pull = (S, id, lever, choice) => {
    const a = R.area(S, id), rank = RANK[lever], up = lever === 'project' || rank.indexOf(choice) > rank.indexOf(a && a[lever]);
    const r = pull(S, id, lever, choice); if (!r.ok) return r;
    const i = S.asks.findIndex(q => q.area === id && q.lever === lever && rank.indexOf(choice) >= rank.indexOf(q.choice));
    if (i >= 0) { S.asks.splice(i, 1); a.memory += T.ask.yes; r.events.push({ type: 'ask-yes', area: id }); }
    if (i >= 0 || (up && S.last && R.neighbours(S, id).includes(S.last))) { S.streak++; S.streakLeft = T.streak.hold; S.best = Math.max(S.best, S.streak); }
    if (up) S.last = id;
    return r;
  };
  const rnd = S => (S.seed = (S.seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const tick = R.tick; R.tick = S => {
    const ev = tick(S), now = S.year * 12 + S.month;
    if (S.month === 1 && S.coins < T.credit) S.state = Math.max(T.stateMin, S.state - T.belt);
    else if (S.month === 1 && S.coins >= 0) S.state += T.stateGrow + Math.max(0, S.coins - T.greed.over) / T.greed.per;
    for (const a of S.areas) { a.memory *= 1 - M.fade; a.mood += (R.mood.target(S, a) - a.mood) * M.pace; a.mood = Math.max(0, Math.min(100, a.mood)); }
    for (const q of S.asks) if (!--q.left) { R.area(S, q.area).memory += T.ask.no; ev.push({ type: 'ask-no', area: q.area }); }
    S.asks = S.asks.filter(q => q.left > 0);
    if (--S.nextAsk <= 0 && S.asks.length < T.ask.max) {
      const free = S.areas.filter(a => now - a.asked >= T.ask.rest).map(a => [a.mood + rnd(S) * 30, a]).sort((x, y) => x[0] - y[0]);
      for (const [, a] of free) {
        const want = a.tax === 'high' ? [['tax', 'normal']] : a.services === 'lean' ? [['services', 'normal']] : [['project', 'small'], ['project', 'small'], ['project', 'big'], ['project', 'big'], ['services', 'generous'], ['tax', 'low']];
        const ok = want.filter(([l, c]) => ![ 'same', 'wait', 'building', 'slots', 'over'].includes(R.can(S, a.id, l, c).why)); if (!ok.length) continue;
        const [lever, choice] = ok[Math.floor(rnd(S) * ok.length)];
        a.asked = now; S.asks.push({ area: a.id, lever, choice, left: T.ask.open }); ev.push({ type: 'ask', area: a.id }); break;
      }
      S.nextAsk = T.ask.gap[0] + Math.floor(rnd(S) * (T.ask.gap[1] - T.ask.gap[0] + 1));
    }
    if (S.streak && --S.streakLeft <= 0) { S.streak--; S.streakLeft = T.streak.drop; }
    S.net = B.net(S); return ev;
  };
}

// ---- the rulers: one pull every second month at most, about what a thumb does ----
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pull = (S, a, l, c) => R.pull(S, a.id, l, c).ok;
const after = (S, q) => { const p = R.preview(S, q.area, q.lever, q.choice); return { coins: S.coins - p.cost, net: S.net + p.perMonth }; };
const rulers = {
  nothing() {},
  careful(S, r) {
    if (S.asks) {
      const happy = [...S.areas].sort((x, y) => y.mood - x.mood);
      for (const q of [...S.asks].sort((x, y) => R.area(S, x.area).mood - R.area(S, y.area).mood)) {
        const z = after(S, q); if (z.coins >= 30 && z.net >= 1 && pull(S, R.area(S, q.area), q.lever, q.choice)) return;
      }
      if (S.net < 3 || S.coins < 0) for (const a of happy) if ((a.services === 'generous' && pull(S, a, 'services', 'normal')) || (a.tax !== 'high' && pull(S, a, 'tax', a.tax === 'low' ? 'normal' : 'high')) || (S.coins < -200 && a.services === 'normal' && pull(S, a, 'services', 'lean'))) return;
      if (S.coins > 260) pull(S, happy[24], 'project', 'big');
      return;
    }
    const a = S.areas[Math.floor(r() * S.areas.length)];
    if (S.net < 5) { pull(S, a, 'tax', 'high'); return; }
    if (S.net > 25 && S.coins > 200 && (a.tax === 'high' ? pull(S, a, 'tax', 'normal') : pull(S, a, 'services', 'generous'))) return;
    if (S.coins > R.budget.price(S, a.id, 'big') + 60) pull(S, a, 'project', 'big');
  },
  greedy(S) { for (const a of S.areas) if (pull(S, a, 'tax', 'high') || pull(S, a, 'services', 'lean')) return; },
  // high tax everywhere, all of it spent on big projects: the strongest plain plan we found
  builder(S) {
    const a = [...S.areas].sort((x, y) => x.mood - y.mood || x.size - y.size); if (!S.asks) a.sort((x, y) => x.size - y.size);
    if (S.coins >= 170) for (const x of a) if (pull(S, x, 'project', 'big')) return;
    for (const x of a) if (x.tax !== 'high' && pull(S, x, 'tax', 'high')) return;
  },
  generous(S, r) {
    for (const q of S.asks || []) if (pull(S, R.area(S, q.area), q.lever, q.choice)) return;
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
  const o = { min: 1e9, max: 0, pulls: 0, full: 0, debt: 0, worst: 0, bad: 0, asks: 0, yes: 0, hard: 0, quiet: 0, gap: 0, black: 0, broke: 0, stuck: 0, lines: 0, cards: 0, peak: 0, y4: 0 }; let last = 0, out = 0;
  for (let i = 0; i < MONTHS; i++) {
    if (i % 2) { const was = JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])), open = S.asks ? S.asks.length : 0;
      rulers[name](S, r); if (JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])) !== was) o.pulls++; if (S.asks) o.yes += open - S.asks.length; }
    const wasNet = S.net, ev = R.tick(S); o.lines += R.ticker.filter(ev, S).length; o.cards += ev.filter(e => e.type === 'change').length;
    if (!S.asks && S.coins === 0 && S.net < 0) o.stuck++; // step 1: nothing left to cut, and still losing
    let choice = false;
    if (S.asks) {
      if (!S.asks.length) o.quiet++;
      for (const e of ev) if (e.type === 'ask') { o.asks++;
        // a real choice: saying yes to what is on the map now would leave under 60 coins, or under +2 a month
        const all = S.asks.reduce((s, q) => { const p = after(S, q); return { c: s.c - (S.coins - p.coins), n: s.n + p.net - S.net }; }, { c: S.coins, n: S.net });
        if ((all.c < 60 || all.n < 2) && S.asks.some(q => R.can(S, q.area, q.lever, q.choice).ok)) choice = true; }
      if (wasNet >= 0 && S.net < 0) choice = true;
      o.bad += S.areas.filter(a => a.mood < 34).length / 25; if (S.coins < 0) o.debt++; o.worst = Math.min(o.worst, S.coins);
      if (name === 'repents' && S.year >= 1954 && !out && S.coins >= 0) out = i - 48;
    }
    if (choice) { o.hard++; o.gap = Math.max(o.gap, i - last); last = i; }
    if (!Number.isFinite(S.coins) || (!S.asks && S.coins < 0)) o.broke = 1;
    for (const a of S.areas) { o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size); }
    if (S.coins >= T.cap) o.full++; if (i === 44) o.y4 = S.coins; o.peak = Math.max(o.peak, S.coins);
  }
  return Object.assign(o, { country: S.areas.reduce((s, a) => s + a.weight * a.size, 0) / 25, coins: S.coins, net: S.net, best: S.best, out: out || (name === 'repents' ? 999 : 0), over: S.over });
}
let fail = 0; const only = process.argv[2];
function table(step, uneven) {
  console.log(`\nStep ${step}, ${uneven ? 'uneven landskap (stress, weights 0.05-3)' : '25 equal landskap'}, ${N} reigns each`); const res = {};
  for (const n of Object.keys(rulers)) {
    if (step === 1 && n === 'repents') continue;
    const G = Array.from({ length: N }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(G.reduce((s, o) => s + o[k], 0) / N).toFixed(1), hi = k => Math.round(Math.max(...G.map(o => o[k]))), lo = k => Math.round(Math.min(...G.map(o => o[k])));
    if (G.some(o => o.broke || !o.over || o.min < 10 || o.cards !== PACK.eras[ERA].changes.length)) { fail++; console.log('FAIL', n); }
    const t = { country: avg('country'), min: lo('min'), max: hi('max'), pulls: avg('pulls'), coins45: avg('y4'), peak: avg('peak'), coinsEnd: avg('coins'), netEnd: avg('net'), full: avg('full') };
    res[n] = step === 1 ? { ...t, lines: avg('lines'), stuck: avg('stuck') } : { ...t, inDebt: avg('debt'), worst: lo('worst'), 'bad%': +(avg('bad') / 3.24).toFixed(0), asks: avg('asks'), yes: avg('yes'), choices: avg('hard'), every: +(324 / avg('hard')).toFixed(1), longGap: avg('gap'), quiet: avg('quiet'), best: avg('best'), out: avg('out') };
  }
  console.table(res); return res;
}
if (only !== '2') { table(1); table(1, true); }
if (only !== '1') {
  patch(); const a = table(2); table(2, true);
  const want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } };
  want(a.careful.every <= 5, 'careful meets a real choice at least every 5 months'); want(a.careful.full === 0 && a.nothing.coins45 < 200, 'the chest does not fill by itself');
  want(a.careful.country > a.nothing.country && a.careful.country > a.greedy.country, 'care pays'); want(a.repents.out < 120, 'debt can be climbed out of within ten years');
}
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
