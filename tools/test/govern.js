// The rules of government, on the game's own people. Run: node tools/test/govern.js
// More about whole reigns: tools/sim/lawsim.js.
'use strict';
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../../game/js/'), R = require('../load.js')();
let fails = 0, n = 0; const ok = (c, name, extra = '') => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : '  ' + JSON.stringify(extra).slice(0, 500))); };
const T = R.LAWTUNE, K = R.pops.KEYS, sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), clip = (x, a, b) => Math.max(a, Math.min(b, x)), clone = x => JSON.parse(JSON.stringify(x));
const game = seed => { const S = R.newGame(R.packs.sweden, 'folkhemmet', seed); R.gov.start(S); return S; };
const sets = l => Array.from({ length: 2 ** l.length - 1 }, (_, i) => l.filter((_, q) => (i + 1) >> q & 1)), pairs = l => sets(l).filter(x => x.length === 2), IDS = R.PARTIES.map(p => p.id);

// ---- the tables ----
ok(R.LAWS.length === 9 && R.LAWS.every(l => l.steps.length === 3 && l.steps[l.start] && l.steps.every(s => s.name && K.every(k => Number.isFinite(s.like[k]) && Number.isFinite(s.living[k])))), 'nine laws of three steps, every kind has a number');
{ const bad = []; for (const l of R.LAWS) for (const [a, b] of [[0, 1], [1, 0], [1, 2], [2, 1]]) { const d = K.map(k => l.steps[b].like[k] - l.steps[a].like[k]); if (!d.some(x => x > 0) || !d.some(x => x < 0)) bad.push([l.id, a, b]); } ok(!bad.length, 'every step of every law, both ways, has kinds for and against', bad); }
ok(K.every(k => Math.abs(sum(R.GROUPS, g => g.of[k] || 0) - 1) < 1e-9), 'every kind speaks through the groups exactly once');
ok(R.PARTIES.every(p => p.names.every(x => x.text === null && x.short === null) && p.start.share === null && K.every(k => p.lean[k] === null) && R.LAWS.every(l => p.stance[l.id].every(x => x.step === null && x.how === null))), 'the slots are blank: nothing typed from memory');
{ const REAL = /socialdemokrat|h\u00f6gern|h\u00f6gerpart|folkpart|bondef\u00f6rbund|centerpart|kommunist|moderat|v\u00e4nsterpart|liberalerna|kristdemokrat/i, f = ['data/laws', 'data/parties', 'parties', 'govern', 'house'].map(f => [f, fs.readFileSync(JS + f + '.js', 'utf8')]); ok(!f.some(x => REAL.test(x[1])), 'no real party name in the files'); ok(!f.some(([k, s]) => !k.startsWith('data/') && /['"`]p\d['"`]|\.p[1-9]\b/.test(s)), 'no rule names a slot'); }

// ---- the start, in many seeds ----
{ const names = new Set(), bad = [], sizes = [], twins = { n: 0, alike: 0 };
  for (let s = 1; s <= 40; s++) { const S = game(s); IDS.forEach(p => names.add(R.parties.name(S, p))); if (sum(IDS, p => S.seats[p]) !== 100 || IDS.some(p => S.seats[p] !== 20) || K.some(k => Math.abs(sum(IDS, p => S.support[p][k]) - 1) > 1e-9) || IDS.some(p => S.programme[p].length > 2)) bad.push(s);
    const n = Object.fromEntries(K.map(k => [k, sum(S.areas, a => a.pops[k].n)])), t = sum(Object.values(n)); if (IDS.some(p => Math.abs(sum(K, k => n[k] * S.support[p][k]) / t - 0.2) > 0.03)) bad.push('votes ' + s);
    const o = pairs(IDS).map(g => R.gov.opens(S, g).map(x => x.law + x.to).sort().join()); sizes.push(...o.map(x => x.split(',').length)); o.forEach((a, i) => o.forEach((b, j) => { if (i < j) { twins.n++; if (a === b) twins.alike++; } })); }
  ok(!bad.length, 'the first vote gives the first seats; shares add up; two laws a programme', bad); ok([...names].sort().join() === 'Party A,Party B,Party C,Party D,Party E', 'names are Party A to E', [...names]);
  const good = sizes.filter(x => x >= 3 && x <= 6).length / sizes.length; ok(good >= 0.9 && Math.min(...sizes) > 0, 'a pair opens 3 to 6 steps in 90%, never none', { good, min: Math.min(...sizes) }); ok(twins.alike / twins.n < 0.03, 'which pair matters', twins); }

// ---- trust ----
{ const bad = [], away = []; for (let s = 1; s <= 6; s++) for (const g of [IDS.slice(0, 1), IDS.slice(1, 3), IDS.slice(0, 3), IDS]) for (const coins of [100, -300]) { const S = game(s); S.coins = coins; const w = R.gov.worth(S, g); if (Math.abs(sum(w.parts, p => p.points) - w.trust) > 1e-9) bad.push([s, g]); R.gov.form(S, g); if (JSON.stringify(R.gov.opens(S, S.gov)) !== JSON.stringify(w.opens)) bad.push('opens'); S.month = 2; for (let i = 0; i < 60; i++) R.gov.tick(S); away.push(Math.abs(S.trust - w.trust)); }
  ok(!bad.length, 'the parts of trust add up, and what a set opens is what it opens afterwards', bad); ok(Math.max(...away) < 2, 'worth is where trust ends after 5 quiet years', Math.max(...away)); }
{ const S = game(3); S.nextVote = 1e6; let far = 0, unsure = 0; R.gov.form(S, IDS.slice(0, 3)); S.nextVote = S.moveWait = 1e9; for (let i = 0; i < 60; i++) { for (const o of S.owed) o.left = 9; R.tick(S); } far = Math.abs(S.trust - R.gov.worth(S, S.gov).trust); ok(far < 3, 'also while people live on', far); }
{ const S = game(5), a = R.gov.form(S, []), b = R.gov.form(S, IDS.slice(0, 2)), t = S.trust, c = R.gov.form(S, IDS.slice(0, 2)); S.bill = R.gov.moves(S).find(x => !R.gov.opens(S, IDS.slice(2, 4)).some(y => y.law === x.law && y.to === x.to)); const d = R.gov.form(S, IDS.slice(2, 4)), e = R.gov.form(S, IDS.slice(0, 2)); ok(a.why === 'none' && b.ok && t === T.trust.start && c.why === 'same' && d.ok && S.trust === t - T.rebuild && !S.bill && e.why === 'wait' && S.gov.join() === IDS.slice(2, 4).join(), 'forming: the first is free, the next costs trust, once a year, and drops a bill nobody wants', { a, b, c, d, e }); }

{ // Whole reigns with the real laws and the rulers of the sims: care keeps trust, carelessness loses it
  const { rulers, rule } = require('../sim/rulers.js')(R), N = 8, reign = (name, seed) => { const S = game(seed); let all = 0, low = 99; for (let i = 0; i < 324; i++) { rule(S, rulers[name], i); R.tick(S); all += S.trust / 324; if (i > 23) low = Math.min(low, S.trust); } return { all, low }; }, many = name => Array.from({ length: N }, (_, i) => reign(name, i + 1));
  const care = sum(many('careful'), x => x.all) / N; ok(care >= 55 && care <= 70, 'a careful Ruler has a trust of 55 to 70', care); console.log('     ' + care.toFixed(1));
  const less = ['nothing', 'greedy', 'reckless', 'forcer'].map(n => [n, many(n).filter(x => x.low < 35).length]); ok(less.every(x => x[1] >= 0.8 * N), 'a careless one falls below 35', less); }

// ---- fair ----
{ // Swap two slots' data: their results swap, nothing else moves
  const S = game(9), Z = clone(S), [a, b] = [IDS[0], IDS[3]], sw = p => p === a ? b : p === b ? a : p; for (const f of ['parties', 'seats', 'support']) { const x = Z[f][a]; Z[f][a] = Z[f][b]; Z[f][b] = x; } S.seats[a] = Z.seats[b] = 31; S.seats[b] = Z.seats[a] = 9; R.gov.write(S, true); R.gov.write(Z, true);
  ok(IDS.every(p => S.programme[p].join() === Z.programme[sw(p)].join()) && sets(IDS).every(g => Math.abs(R.gov.worth(S, g).trust - R.gov.worth(Z, g.map(sw)).trust) < 1e-9), 'two slots swapped: the results swap'); }
{ const S = game(2), p = IDS[1]; S.parties[p].stance = Object.fromEntries(R.LAWS.map(l => [l.id, null])); R.gov.write(S, true); ok(!S.programme[p].length && R.gov.moves(S).every(x => R.gov.stance(S, p, x.law, x.to) === 0) && R.gov.opens(S, [p]).length === 1, 'a silent party is never for or against, and even alone it leaves one law open'); }
{ const S = game(4); for (const l of R.LAWS) for (const p of IDS) S.parties[p].stance[l.id] = { step: S.law[l.id].at, how: 1 }; R.gov.write(S, true); ok(sets(IDS).every(g => R.gov.opens(S, g).length === 1), 'also when everybody has what they wanted'); S.owed = [{ law: 'care', to: 1, promise: true }]; ok(!R.gov.opens(S, IDS).some(x => x.law === 'care'), 'a promise a partner is against stays shut'); for (const p of IDS) S.parties[p].stance.care = null; ok(R.gov.opens(S, IDS).some(x => x.law === 'care' && x.to === 1), 'one nobody is against opens'); }
{ // Proven data turns the real mode on; one stance fewer keeps it off. Everything here is invented for the test
  const was = clone(R.PARTIES), facts = R.facts.length, pack = [0.42, 0.22, 0.17, 0.13, 0.06]; R.PARTIES.forEach((p, i) => { p.names = [{ text: 'Test ' + i, short: null, from: null, to: '1955-01', fact: 'party-' + p.id + '-name' }, { text: 'Later ' + i, short: null, from: '1955-01', to: null, fact: 'party-' + p.id + '-name' }]; p.start.share = pack[i]; K.forEach((k, j) => { p.lean[k] = (1 + (i + j) % 3) / 10; }); R.LAWS.forEach((l, j) => { if (j < 7) Object.assign(p.stance[l.id][0], { step: (i + j) % 3, how: 1 }); }); });
  for (const p of R.PARTIES) for (const id of R.parties.sources({}, p.id)) if (!R.fact(id)) R.facts.push({ id, sources: [{}, {}], checked: { by: 'test', on: 'test' }, test: true });
  const S = game(1), Z = game(2), off = clone(R.PARTIES[2].stance.care[0]); ok(R.parties.proven(S) && R.parties.name(S, IDS[0]) === 'Test 0' && IDS.map(p => S.seats[p]).join() === '42,22,17,13,6' && JSON.stringify(S.parties) === JSON.stringify(Z.parties), 'proven names, seats, voters and seven stances: the real mode, by data alone, the same for every seed', S.seats);
  S.year = 1955; S.month = 1; ok(R.parties.name(S, IDS[0]) === 'Later 0', 'a name changes on its date'); R.PARTIES[2].stance.care[0].step = null; const O = game(1); ok(!R.parties.proven(O) && R.parties.name(O, IDS[0]) === 'Party A' && O.seats[IDS[0]] === 20, 'one stance fewer: nobody is real'); R.PARTIES[2].stance.care[0] = off;
  R.facts.find(f => f.id === R.PARTIES[4].lean.fact).checked = null; ok(!R.parties.proven(game(1)), 'one unchecked fact: nobody is real'); R.PARTIES.length = 0; R.PARTIES.push(...was); R.facts = R.facts.filter(f => !f.test); ok(R.facts.length === facts && !R.parties.proven(game(1)), 'and all is blank again'); }

console.log(`${n - fails} checks ok${fails ? `, ${fails} FAILED` : ', all passed'}`); process.exit(fails ? 1 : 0);
