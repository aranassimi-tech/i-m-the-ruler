// Balance check for step P1 of docs/pops-design.md. Run: node tools/sim/popsim.js
// Every number is a GAME number, not history. Plays the game's own rules on the game's own pack; the first table sets all weights to 1.
'use strict';
const R = require('../load.js')(), T = R.TUNE, MONTHS = 324;
const PACK = R.packs.sweden, ERA = 'folkhemmet', IDS = PACK.eras[ERA].areas.map(a => a.id);

// ---- the rulers: one pull every second month at most, about what a thumb does ----
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pull = (S, a, l, c) => R.pull(S, a.id, l, c).ok;
const after = (S, q) => { const p = R.quote(S, q.area, q.lever, q.choice); return { coins: S.coins - p.cost, net: S.net + p.perMonth }; };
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
  // two ideas, to see two countries: much in common, or low tax and little of it
  shared(S) { for (const a of S.areas) if ((S.net < 4 && pull(S, a, 'tax', 'high')) || (S.net > 0 && pull(S, a, 'services', 'generous'))) return; if (S.coins > 220) pull(S, [...S.areas].sort((x, y) => y.size - x.size)[S.month % 6], 'project', 'big'); },
  light(S) { for (const a of S.areas) if ((S.net > 0 && pull(S, a, 'tax', 'low')) || (S.net < 4 && pull(S, a, 'services', 'lean'))) return; if (S.coins > 220) pull(S, [...S.areas].sort((x, y) => x.mood - y.mood)[0], 'project', 'big'); },
  // four reckless years, then careful: can you climb out?
  repents(S, r) { (S.year < 1954 ? rulers.reckless : rulers.careful)(S, r); },
};
// The country: shares in %, and the living of the best-off kind minus the worst-off
const folk = S => { const n = Object.fromEntries(R.pops.KEYS.map(k => [k, R.pops.nation(S, k)])), l = R.pops.KEYS.map(k => n[k].living); return { ...Object.fromEntries(R.pops.KEYS.map(k => ['_' + k, n[k].share * 100])), _gap: Math.max(...l) - Math.min(...l), _living: R.pops.KEYS.reduce((s, k) => s + n[k].share * n[k].living, 0) }; };
const RANK = T.mood.faces.map(f => f.id);
function reign(name, seed, uneven) {
  const r = rng(seed * 7919 + 1), w = IDS.map(() => uneven ? 0.1 + 3.4 * r() ** 2 : 1), tot = w.reduce((x, y) => x + y);
  const real = R.value; R.value = id => { const i = IDS.indexOf(String(id).replace('people-1950-', '')); return i < 0 ? real(id) : { placeholder: true, weight: w[i] * IDS.length / tot }; };
  const S = R.newGame(PACK, ERA, seed); R.value = real;
  const early = MONTHS * 0.3, late = MONTHS * 0.7, tally = { happy: 0, sour: 0, n: 0 }, first = { happy: 0, sour: 0, n: 0 }, last3 = { happy: 0, sour: 0, n: 0 }, wait = []; // faces of all kinds in all landskap; granted wishes and opened buildings
  const face = (id, k) => R.pops.face(R.area(S, id), k), o = { ...Object.fromEntries(R.pops.KEYS.map(k => ['m_' + k, 0])), thanks: 0, thanked: 0, min: 1e9, max: 0, pulls: 0, full: 0, mood: 0, debt: 0, worst: 0, bad: 0, asks: 0, yes: 0, hard: 0, quiet: 0, gap: 0, black: 0, broke: 0, lines: 0, cards: 0, peak: 0, y4: 0 }; let last = 0, out = 0;
  for (let i = 0; i < MONTHS; i++) {
    const asked = S.asks.map(q => [q.area, q.pop, face(q.area, q.pop)]);
    if (i % 2) { const was = JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])), open = S.asks.length;
      rulers[name](S, r); if (JSON.stringify(S.areas.map(a => [a.tax, a.services, a.projects.length])) !== was) o.pulls++; o.yes += open - S.asks.length;
      for (const [id, k, f] of asked) if (!R.asks.at(S, id) && f !== 'happy') wait.push([id, k, f, 2]); }
    const shown = Object.fromEntries(S.areas.map(a => [a.id, Object.fromEntries(R.pops.KEYS.map(k => [k, a.pops[k].face]))]));
    const wasNet = S.net, ev = R.tick(S); o.lines += R.ticker.filter(ev, S).length; o.cards += ev.filter(e => e.type === 'change').length;
    for (const e of ev) if (e.type === 'project-done' && e.pop && shown[e.area][e.pop] !== 'happy') wait.push([e.area, e.pop, shown[e.area][e.pop], 2]);
    // thanks: within 2 months the kind that asked shows a better face, those already happy can't, so they don't count
    for (let j = wait.length; j--;) { const w = wait[j], f = face(w[0], w[1]), good = RANK.indexOf(f) > RANK.indexOf(w[2]); if (good || !--w[3]) { o.thanked++; if (good) o.thanks++; wait.splice(j, 1); } }
    let choice = false;
    if (!S.asks.length) o.quiet++;
    for (const e of ev) if (e.type === 'ask') { o.asks++;
      // a real choice: saying yes to what is on the map now would leave under 60 coins, or under +2 a month
      const all = S.asks.reduce((s, q) => { const p = after(S, q); return { c: s.c - (S.coins - p.coins), n: s.n + p.net - S.net }; }, { c: S.coins, n: S.net });
      if ((all.c < 60 || all.n < 2) && S.asks.some(q => R.can(S, q.area, q.lever, q.choice).ok)) choice = true; }
    if (wasNet >= 0 && S.net < 0) choice = true;
    o.mood += S.areas.reduce((s, a) => s + a.mood, 0) / 25 / MONTHS; for (const a of S.areas) for (const k of R.pops.KEYS) { const f = a.pops[k].face; o['m_' + k] += R.pops.mood(a, k) / 25 / MONTHS; for (const t of [tally, i < early ? first : i >= late ? last3 : null]) if (t) { t.n++; if (f === 'happy') t.happy++; else if (f !== 'calm') t.sour++; } } o.bad += S.areas.filter(a => ['grumpy', 'sulk'].includes(a.face)).length / 25; if (S.coins < 0) o.debt++; o.worst = Math.min(o.worst, S.coins);
    if (name === 'repents' && S.year >= 1954 && !out && S.coins >= 0) out = i - 48;
    if (choice) { o.hard++; o.gap = Math.max(o.gap, i - last); last = i; }
    if (!Number.isFinite(S.coins) || !Number.isFinite(S.state)) o.broke = 1;
    for (const a of S.areas) { o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size); }
    if (S.coins >= T.cap) o.full++; if (i === 44) o.y4 = S.coins; o.peak = Math.max(o.peak, S.coins);
  }
  const pc = (t, k) => 100 * t[k] / t.n;
  return Object.assign(o, { glad: pc(tally, 'happy'), sour: pc(tally, 'sour'), glad1: pc(first, 'happy'), glad3: pc(last3, 'happy'), sour1: pc(first, 'sour'), sour3: pc(last3, 'sour'), ...folk(S), coins: S.coins, net: S.net, best: S.best, out: out || (name === 'repents' ? 999 : 0), over: S.over });
}
let fail = 0;
function table(uneven) {
  const N = uneven ? 6 : 16; // the stress table needs less to be sure
  console.log(`\n${uneven ? 'uneven landskap (stress, weights 0.05-3)' : '25 equal landskap'}, ${N} reigns each`); const res = {}, who = {}, moods = {};
  for (const n of Object.keys(rulers)) {
    const G = Array.from({ length: N }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(G.reduce((s, o) => s + o[k], 0) / N).toFixed(1), hi = k => Math.round(Math.max(...G.map(o => o[k]))), lo = k => Math.round(Math.min(...G.map(o => o[k])));
    if (G.some(o => o.broke || !o.over || o.min < 10 || o.cards !== PACK.eras[ERA].changes.length)) { fail++; console.log('FAIL', n); }
    who[n] = Object.fromEntries(Object.keys(G[0]).filter(k => k[0] === '_').map(k => [k.slice(1), avg(k)]));
    moods[n] = Object.fromEntries(R.pops.KEYS.map(k => [k, avg('m_' + k)]));
    res[n] = { moods: moods[n], mood: avg('mood'), 'glad%': avg('glad'), 'sour%': avg('sour'), glad1: avg('glad1'), glad3: avg('glad3'), sour1: avg('sour1'), sour3: avg('sour3'), thanks: +(100 * avg('thanks') / avg('thanked')).toFixed(0), min: lo('min'), max: hi('max'), pulls: avg('pulls'), coins45: avg('y4'), peak: avg('peak'), coinsEnd: avg('coins'), netEnd: avg('net'), full: avg('full'),
      inDebt: avg('debt'), worst: lo('worst'), 'bad%': +(avg('bad') / 3.24).toFixed(0), asks: avg('asks'), yes: avg('yes'), choices: avg('hard'), every: +(324 / avg('hard')).toFixed(1), longGap: avg('gap'), quiet: avg('quiet'), best: avg('best'), lines: avg('lines'), out: avg('out') };
  }
  if (!uneven) { const S = R.newGame(PACK, ERA, 1), f = folk(S); console.log('Who lives there at the end, % of grown-ups'); console.table({ ...who, '(a start)': Object.fromEntries(Object.entries(f).map(([k, v]) => [k.slice(1), +v.toFixed(1)])) }); }
  for (const n in res) res[n].who = who[n]; if (!uneven) { console.log('Mood of each kind over the reign'); console.table(moods); } console.table(res, Object.keys(res.careful).filter(k => k !== 'who' && k !== 'moods')); return res;
}
const a = table(false); table(true);
const want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } };
want(a.careful.every <= 5, 'careful meets a real choice at least every 5 months'); want(a.careful.full === 0 && a.nothing.coins45 < 200, 'the chest does not fill by itself');
want(a.careful.mood > a.nothing.mood && a.nothing.mood > a.greedy.mood, 'care pays');
want(a.careful['glad%'] >= 15 && a.careful['glad%'] <= 25 && a.careful['sour%'] >= 10 && a.careful['sour%'] <= 20, `ruling well shows: ${a.careful['glad%']}% happy, ${a.careful['sour%']}% unhappy`);
want(a.nothing['glad%'] < 5 && a.nothing['sour%'] > a.careful['sour%'], 'neglect: flat or unhappy');
want(a.reckless.glad1 >= 15 && a.reckless.glad3 < a.reckless.glad1 / 3 && a.reckless.sour3 > a.reckless.sour1 && a.reckless.inDebt > 200, 'all-generous: happy first, paid for later');
want(a.careful.thanks >= 67 && a.generous.thanks >= 67, 'who gets a wish shows it within 2 months');
{ const end = (n, d) => R.pops.KEYS.reduce((x, y) => (a[n].moods[y] - a[n].moods[x]) * d > 0 ? y : x), all = Object.keys(rulers); want(new Set(all.map(n => end(n, 1))).size > 1 && new Set(all.map(n => end(n, -1))).size > 1, 'no kind is the happiest or the angriest under every plan'); }
want(a.shared.who.staff > a.light.who.staff * 1.5 && a.light.who.farm > a.shared.who.farm + 0.5 && a.light.who.shop > a.shared.who.shop * 1.3, 'two ideas, two countries'); want(a.repents.out < 120, 'debt can be climbed out of within ten years');
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
