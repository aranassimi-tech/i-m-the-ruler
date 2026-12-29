// The people and the chest over whole reigns, on the game's own files. Run: node tools/sim/popsim.js   (about a minute)
// Every number is a GAME number, not history. The rulers are in rulers.js; the politics are in lawsim.js. The first table is the real country, the second one of made-up sizes.
'use strict';
const R = require('../load.js')(), T = R.TUNE, MONTHS = 324, { rulers, rule, after } = require('./rulers.js')(R);
const PACK = R.packs.sweden, ERA = 'folkhemmet', IDS = PACK.eras[ERA].areas.map(a => a.id), KEYS = R.pops.KEYS, RANK = T.mood.faces.map(f => f.id);
const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
// The country: shares in %, and the living of the best-off kind minus the worst-off
const folk = S => { const n = Object.fromEntries(KEYS.map(k => [k, R.pops.nation(S, k)])), l = KEYS.map(k => n[k].living); return { ...Object.fromEntries(KEYS.map(k => ['_' + k, n[k].share * 100])), _gap: Math.max(...l) - Math.min(...l), _living: KEYS.reduce((s, k) => s + n[k].share * n[k].living, 0) }; };
const NEW = /^(ask|hearing|law-pass|law-fell|law-dropped|trust-low|trust-lost)$/; // something new to decide
function reign(name, seed, uneven) {
  const r = rng(seed * 7919 + 1), w = IDS.map(() => uneven ? 0.1 + 3.4 * r() ** 2 : 1), tot = w.reduce((x, y) => x + y);
  const real = R.value; if (uneven) R.value = id => { const i = IDS.indexOf(String(id).replace('people-1950-', '')); return i < 0 ? real(id) : { placeholder: true, weight: w[i] * IDS.length / tot }; };
  const S = R.newGame(PACK, ERA, seed); R.value = real;
  const tally = () => ({ happy: 0, sour: 0, n: 0 }), all = tally(), first = tally(), last3 = tally(), wait = [], face = (id, k) => R.pops.face(R.area(S, id), k); // faces of all kinds in all landskap; granted wishes and opened buildings
  const o = { ...Object.fromEntries(KEYS.map(k => ['m_' + k, 0])), thanks: 0, thanked: 0, min: 1e9, max: 0, full: 0, mood: 0, trust: 0, debt: 0, worst: 0, bad: 0, asks: 0, yes: 0, news: 0, gap: 0, idle: 0, broke: 0, lines: 0, cards: 0, peak: 0, y4: 0, sign: 99, laws: 0, inc6: 0 }; let last = 0, out = 0, free = 0, top = 0;
  for (let i = 0; i < MONTHS; i++) {
    const asked = S.asks.map(q => [q.area, q.pop, face(q.area, q.pop)]); rule(S, rulers[name], i); o.yes += asked.length - S.asks.length; if (i < 72) o.inc6 += R.budget.income(S);
    for (const [id, k, f] of asked) if (!R.asks.at(S, id) && f !== 'happy') wait.push([id, k, f, 2]);
    const shown = Object.fromEntries(S.areas.map(a => [a.id, Object.fromEntries(KEYS.map(k => [k, a.pops[k].face]))]));
    const ev = R.tick(S); o.lines += R.ticker.filter(ev, S).length; o.cards += ev.filter(e => e.type === 'change').length; o.asks += ev.filter(e => e.type === 'ask').length; o.laws += ev.filter(e => e.type === 'law-pass').length;
    for (const e of ev) if (e.type === 'project-done' && e.pop && shown[e.area][e.pop] !== 'happy') wait.push([e.area, e.pop, shown[e.area][e.pop], 2]);
    // thanks: within 2 months the kind that asked shows a better face; those already happy can't, so they don't count
    for (let j = wait.length; j--;) { const w = wait[j], good = RANK.indexOf(face(w[0], w[1])) > RANK.indexOf(w[2]); if (good || !--w[3]) { o.thanked++; if (good) o.thanks++; wait.splice(j, 1); } }
    if (ev.some(e => NEW.test(e.type))) { o.news++; o.gap = Math.max(o.gap, i - last); last = i; } if (ev.some(e => NEW.test(e.type)) || S.asks.length || S.hearing) free = 0; else o.idle = Math.max(o.idle, ++free);
    for (const a of S.areas) { o.mood += a.mood / 25 / MONTHS; o.min = Math.min(o.min, a.size); o.max = Math.max(o.max, a.size);
      for (const k of KEYS) { const f = a.pops[k].face; o['m_' + k] += R.pops.mood(a, k) / 25 / MONTHS; for (const t of [all, i < MONTHS * 0.3 ? first : i >= MONTHS * 0.7 ? last3 : null]) if (t) { t.n++; if (f === 'happy') t.happy++; else if (f !== 'calm') t.sour++; } } }
    const sad = S.areas.filter(a => ['grumpy', 'sulk'].includes(a.face)).length; o.bad += sad / 25 / MONTHS * 100; top = Math.max(top, S.net); if (o.sign === 99 && i > 2 && (sad >= 13 || (S.net < 0 && top > 20))) o.sign = i + 1; // the first clear sign: half the map frowns, or a rich month turns into a loss
    if (S.coins < 0) o.debt++; o.worst = Math.min(o.worst, S.coins); o.trust += S.trust / MONTHS;
    if (name === 'repents' && S.year >= 1954 && !out && S.coins >= 0) out = i - 48;
    if (!Number.isFinite(S.coins) || !Number.isFinite(S.state) || !Number.isFinite(S.trust)) o.broke = 1;
    if (S.coins >= T.cap) o.full++; if (i === 44) o.y4 = S.coins; if (i === 71) { o.c6 = S.coins; o.t6 = S.trust; } o.peak = Math.max(o.peak, S.coins);
  }
  const pc = (t, k) => 100 * t[k] / t.n;
  return Object.assign(o, { glad: pc(all, 'happy'), sour: pc(all, 'sour'), glad1: pc(first, 'happy'), glad3: pc(last3, 'happy'), sour1: pc(first, 'sour'), sour3: pc(last3, 'sour'), ...folk(S), coins: S.coins, net: S.net, houses: S.areas.reduce((s, a) => s + a.projects.length, 0), out: out || (name === 'repents' ? 999 : 0), over: S.over });
}
let fail = 0;
function table(uneven) {
  const N = uneven ? 4 : 36; // the stress table needs less to be sure
  console.log(`\n${uneven ? 'uneven landskap (stress, weights 0.05-3)' : '25 equal landskap'}, ${N} reigns each`); const res = {}, who = {}, moods = {}, all = {};
  for (const n of Object.keys(rulers)) {
    const G = all[n] = Array.from({ length: N }, (_, i) => reign(n, i + 1, uneven)), avg = k => +(G.reduce((s, o) => s + o[k], 0) / N).toFixed(1), hi = k => Math.round(Math.max(...G.map(o => o[k]))), lo = k => Math.round(Math.min(...G.map(o => o[k])));
    if (G.some(o => o.broke || !o.over || o.min < 10 || o.cards !== PACK.eras[ERA].changes.length)) { fail++; console.log('FAIL', n); }
    who[n] = Object.fromEntries(Object.keys(G[0]).filter(k => k[0] === '_').map(k => [k.slice(1), avg(k)])); moods[n] = Object.fromEntries(KEYS.map(k => [k, avg('m_' + k)]));
    res[n] = { mood: avg('mood'), 'glad%': avg('glad'), 'sour%': avg('sour'), glad1: avg('glad1'), glad3: avg('glad3'), sour1: avg('sour1'), sour3: avg('sour3'), 'bad%': avg('bad'), thanks: +(100 * avg('thanks') / avg('thanked')).toFixed(0), trust: avg('trust'), coins6: avg('c6'), tax6: avg('inc6'), trust6: avg('t6'), sign: avg('sign'), min: lo('min'), max: hi('max'), coins45: avg('y4'), peak: avg('peak'), coinsEnd: avg('coins'), netEnd: avg('net'), full: avg('full'), inDebt: avg('debt'), worst: lo('worst'), houses: avg('houses'), laws: avg('laws'), asks: avg('asks'), yes: avg('yes'), every: +(MONTHS / avg('news')).toFixed(1), gap: avg('gap'), idle: avg('idle'), lines: avg('lines'), out: avg('out') };
  }
  if (!uneven) { const S = R.newGame(PACK, ERA, 1), f = folk(S); console.log('Who lives there at the end, % of grown-ups'); console.table({ ...who, '(a start)': Object.fromEntries(Object.entries(f).map(([k, v]) => [k.slice(1), +v.toFixed(1)])) }); console.log('Mood of each kind over the reign'); console.table(moods); }
  const half = Object.keys(res.careful); console.table(res, half.slice(0, 15)); console.table(res, half.slice(15)); for (const n in res) Object.assign(res[n], { who: who[n], moods: moods[n], all: all[n] }); return res;
}
const a = table(false); table(true);
const want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } };
want(a.careful.every <= 5 && a.careful.idle <= 5, 'something new to decide every minute (5 months) on average, and never 5 months with nothing at all'); want(a.careful.full === 0 && a.nothing.coins45 < 200, 'the chest does not fill by itself');
want(a.careful.mood > a.nothing.mood && a.nothing.mood > a.greedy.mood, 'care pays');
want(a.careful['glad%'] >= 15 && a.careful['glad%'] <= 25 && a.careful['sour%'] >= 8 /* 10 before Build 19: a law no party speaks about is now up to the people, so more of what they want passes */ && a.careful['sour%'] <= 20, `ruling well shows: ${a.careful['glad%']}% happy, ${a.careful['sour%']}% unhappy`);
want(a.nothing['glad%'] < 5 && a.nothing['sour%'] > a.careful['sour%'], 'neglect: flat or unhappy');
want(a.reckless.glad3 < 3 && a.reckless.sour3 > a.reckless.sour1 && a.reckless.inDebt > 200, 'all-generous: paid for later');
want(a.careful.thanks >= 67 && a.generous.thanks >= 67, 'who gets a wish shows it within 2 months');
{ const end = (n, d) => KEYS.reduce((x, y) => (a[n].moods[y] - a[n].moods[x]) * d > 0 ? y : x), all = Object.keys(rulers); want(new Set(all.map(n => end(n, 1))).size > 1 && new Set(all.map(n => end(n, -1))).size > 1, 'no kind is the happiest or the angriest under every plan'); }
// Greed bites by itself: over six years the higher tax brings in less, and there is less trust and a poorer chest than under a careful Ruler; it shows early.
// Reign by reign it counts what came in, not what lies in the chest: a careful one's chest is low because it paid for laws and buildings (about 1100 coins)
{ const g = a.greedy, c = a.careful, less = g.all.filter((x, i) => x.inc6 < c.all[i].inc6 && x.t6 < c.all[i].t6).length; console.log(`greedy against careful after six years: ${g.coins6} against ${c.coins6} coins in the chest, ${g.tax6} against ${c.tax6} came in, trust ${g.trust6} against ${c.trust6}; less came in and less trust in ${less} of ${g.all.length} reigns; the first clear sign in month ${Math.max(...g.all.map(x => x.sign))} at the latest`);
  want(g.coins6 < c.coins6 && g.trust6 < 35 && g.trust6 < c.trust6 && g.tax6 < c.tax6 && less >= 0.75 * g.all.length, 'greed is worse off in coins and in trust by the sixth year'); want(g.all.every(x => x.sign <= 18), 'and it shows within 18 months'); }
want(a.shared.who.staff > a.light.who.staff * 1.2 && a.rooted.who.farm > a.light.who.farm + 1.5 && a.light.who.shop > a.rooted.who.shop * 1.1, 'three ideas, three countries'); want(a.repents.out < 120, `debt can be climbed out of within ten years: ${a.repents.out} months`);
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
