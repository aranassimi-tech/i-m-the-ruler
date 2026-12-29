// Politics over whole reigns, on the game's own files: parties, government, trust, laws, hearings. Run: node tools/sim/lawsim.js   (about a minute)
// EVERY NUMBER IS A GAME NUMBER. The five parties are unnamed slots: who votes for them and what they want is dealt by each seed, and describes no real party.
// More about elections: tools/test/vote.js. The people and the chest: popsim.js.
'use strict';
const R = require('../load.js')(), T = R.LAWTUNE, MONTHS = 324, N = 12, { rulers, rule, sets, sum } = require('./rulers.js')(R), PLANS = ['shared', 'light', 'rooted'], CARELESS = ['nothing', 'greedy', 'reckless', 'forcer'];
const key = x => x.law + x.to, stats = { sizes: [], chosen: [], both: 0, twins: 0, pairs: 0, none: 0, odd: 0 };
function survey(S) {
  const ids = R.parties.ids(S), all = sets(ids); for (const g of all) if (!R.gov.opens(S, g).length) stats.none++;
  const l = all.filter(g => g.length === 2).map(g => new Set(R.gov.opens(S, g).map(key))); stats.sizes.push(...l.map(x => x.size)); stats.chosen.push(R.laws.open(S).length);
  l.forEach((a, i) => l.forEach((b, j) => { if (i < j) { const both = [...a].filter(x => b.has(x)).length, any = new Set([...a, ...b]).size; stats.both += both / any; if (both === any) stats.twins++; stats.pairs++; } }));
}
// Was it right to put this on the table? In a partner's programme, promised, or the only step open at all
const fair = (S, b) => (S.move && S.move.law === b.law && S.move.to === b.to) || S.gov.some(p => S.programme[p].includes(b.law) && R.gov.step(S, p, b.law) === b.to) || S.owed.some(o => o.promise && o.law === b.law && o.to === b.to) || R.laws.open(S).length === 1 || !!b.back;
function reign(name, seed) {
  const S = R.newGame('sweden', 'folkhemmet', seed), moods = Object.fromEntries(R.pops.KEYS.map(k => [k, 0])), o = { trust: 0, low: 99, passed: 0, hearings: 0, dropped: 0, fell: 0, kept: 0, broken: 0, mend: 0, promise: 0, force: 0, wait: 0, governments: 0, laid: 0, votes: 0, lost: 0, pledged: 0, walked: 0, crowds: 0, strikes: 0, crowd: 0, talk: 0, empty: 0, debt: 0, happy: 0, politics: 0, gap: 0, months: 0 }, parts = {}; let last = 0, from = 0;
  for (let i = 0; i < MONTHS; i++) {
    const had = S.bill; rule(S, rulers[name], i, w => { if (w === 'government') o.governments++; else if (w === 'vote') o.votes++; else if (w === 'pledge') o.pledged++; else if (w === 'law') { o.laid++; from = i; if (!fair(S, S.bill)) stats.odd++; } else o[w]++; }); if (!had && S.bill) { last = i; }
    const ev = R.tick(S), n = t => ev.filter(e => e.type === t).length; o.passed += n('law-pass'); o.hearings += n('hearing'); o.dropped += n('law-dropped'); o.fell += n('law-fell'); o.kept += n('promise-kept'); o.walked += n('gov-walk'); o.crowds += n('move-start'); o.strikes += n('strike'); o.broken += n('promise-broken'); if (n('law-pass')) o.months += i - from + 1; if (!S.bill) o.empty++;
    if (ev.some(e => /^(law-(pass|fell|dropped)|hearing)$/.test(e.type))) { o.politics++; o.gap = Math.max(o.gap, i - last); last = i; }
    o.trust += S.trust / MONTHS; if (S.coins < 0) o.debt++; for (const k of R.pops.KEYS) { moods[k] += R.pops.average(S, k, a => R.pops.mood(a, k)) / MONTHS; for (const a of S.areas) if (a.pops[k].face === 'happy') o.happy += 100 / MONTHS / 25 / R.pops.KEYS.length; } if (i > 23) o.low = Math.min(o.low, S.trust); if (i % 48 === 0) survey(S); if (S.gov.length) for (const p of R.gov.worth(S, S.gov).parts) parts[p.icon] = (parts[p.icon] || 0) + p.points / MONTHS;
  }
  const z = S.areas.map(a => a.size).sort((x, y) => x - y), n = k => 100 * R.pops.nation(S, k).share, l = R.pops.KEYS.map(k => R.pops.nation(S, k).living);
  return { ...o, months: o.passed ? o.months / o.passed : 0, partners: S.gov.length, smallest: z[0], biggest: z[24], farm: n('farm'), staff: n('staff'), home: n('home'), shop: n('shop'), 'rich-poor': Math.max(...l) - Math.min(...l), coins: S.coins, parts, moods };
}
const all = {}, out = {}, parts = {}; for (const n of Object.keys(rulers)) { const G = all[n] = Array.from({ length: N }, (_, i) => reign(n, i + 1)), avg = f => +(sum(G, f) / N).toFixed(1); out[n] = Object.fromEntries(Object.keys(G[0]).filter(k => k !== 'parts' && k !== 'moods').map(k => [k, avg(g => g[k])])); parts[n] = Object.fromEntries(Object.keys(G[0].parts).map(k => [k, avg(g => g.parts[k])])); }
console.log(`25 landskap with the same start, ${MONTHS} months, ${N} reigns each`);
console.log('\nThe country at the end (% of grown-ups; people of a landskap, start = 100)'); console.table(out, ['farm', 'staff', 'home', 'shop', 'rich-poor', 'smallest', 'biggest', 'coins']);
console.log('\nRuling (months: from the table to law; empty: months without a bill)'); console.table(out, ['trust', 'low', 'governments', 'lost', 'walked', 'crowds', 'strikes', 'partners', 'laid', 'passed', 'months', 'empty', 'debt', 'happy', 'dropped', 'fell', 'hearings', 'mend', 'promise', 'force', 'wait', 'kept', 'broken']);
console.log('\nWhere trust comes from, on average'); console.table(parts);
const pc = (l, f) => Math.round(100 * l.filter(f).length / l.length), mean = l => sum(l) / l.length, in36 = pc(stats.sizes, x => x >= 3 && x <= 6);
console.log(`Open steps: a pair ${mean(stats.sizes).toFixed(1)} on average, 3 to 6 in ${in36}%, ${Math.min(...stats.sizes)} to ${Math.max(...stats.sizes)}; the government chosen ${mean(stats.chosen).toFixed(1)}. Two different pairs share ${Math.round(100 * stats.both / stats.pairs)}%; exactly alike ${(100 * stats.twins / stats.pairs).toFixed(1)}%; nothing open: ${stats.none}`);
let fail = 0; const want = (c, t) => { if (!c) { fail++; console.log('FAIL: ' + t); } }, far = (k, d) => PLANS.filter((p, i) => Math.abs(out[p][k] - out[PLANS[(i + 1) % 3]][k]) >= d).length, t = out.careful.trust;
want(Object.values(all).every(G => G.every(g => Object.values(g).every(x => typeof x === 'object' || Number.isFinite(x)) && g.smallest > 20)), 'numbers everywhere');
want(t >= 55 && t <= 70, `a careful Ruler lives between 55 and 70: ${t}`);
for (const n of CARELESS) { const k = all[n].filter(g => g.low < 35).length; console.log(`below 35 at some time: ${n} ${k} of ${N} reigns, ${out[n].low} on average`); want(k >= 0.8 * N, `careless (${n}) drops below 35`); }
{ const l = [...all.careful, ...Array.from({ length: 36 - N }, (_, i) => reign('careful', N + i + 1))], k = l.filter(g => g.low < 35).length; console.log(`below 35 at some time: careful ${k} of ${l.length}, ${mean(l.map(g => g.low)).toFixed(1)} on average`); want(k <= l.length / 3, 'a careful one seldom does'); } // 36 reigns: 12 are too few to tell
want(far('farm', 1.5) >= 2 && far('staff', 1) >= 2 && far('home', 1.5) >= 2, 'three rulers, three countries'); want(Math.max(...PLANS.map(p => out[p].trust)) - Math.min(...PLANS.map(p => out[p].trust)) < 6, 'no plan is the right one: trust within 6'); want(PLANS.every(p => out[p].biggest - out[p].smallest > 10), 'landskap grow apart from an equal start');
want(in36 >= 90 && stats.both / stats.pairs < 0.5 && stats.twins / stats.pairs < 0.02, 'partners matter: a pair opens 3 to 6 steps, and pairs differ'); want(!stats.none, 'no government is ever without a law'); want(!stats.odd, 'only programmes, promises, what a crowd demands, the way back from low trust and the last way out reach the table');
want(PLANS.concat('careful').every(p => out[p].passed >= 3), 'laws get passed');
// The table: what is done or gets nowhere gives way, and old laws can be renewed
want(out.careful.empty <= 0.4 * MONTHS, `a careful Ruler's table is empty at most 40% of the time: ${out.careful.empty} of ${MONTHS} months`);
// Every step has losers, and nobody is left out by every plan that leans on laws ('calm' starts at a mood of 34)
{ const S = R.newGame('sweden', 'folkhemmet', 1), bad = []; for (const l of R.LAWS) for (const a of [0, 1, 2]) for (const b of [a - 1, a, a + 1]) if (l.steps[b] && !(a === b && a === l.start)) { S.law[l.id].at = a; if (!Object.values(R.gov.feel(S, l.id, b)).some(x => x < 0)) bad.push(l.id + a + b); } want(!bad.length, 'every step has losers: ' + bad); }
{ const calm = R.TUNE.mood.faces.find(f => f.id === 'calm').from, heavy = ['careful', 'generous', 'shared', 'forcer', 'everything'], low = R.pops.KEYS.map(k => [k, Math.max(...heavy.map(n => mean(all[n].map(g => g.moods[k]))))]).sort((a, b) => a[1] - b[1]); console.log('best mood under the law-heavy plans: ' + low.map(x => x[0] + ' ' + Math.round(x[1])).join(', ')); want(low[0][1] >= calm, 'no kind sulks under every law-heavy plan'); }
// Not a check yet: laying everything should not be the best way to rule, and it still is a little (nothing here makes a debt hurt enough)
console.log(`everything against careful: trust ${out.everything.trust} and ${out.careful.trust}, happy ${out.everything.happy}% and ${out.careful.happy}%, months in debt ${out.everything.debt} and ${out.careful.debt}`);
console.log(fail ? 'FAILED ' + fail : 'OK'); process.exit(fail ? 1 : 0);
