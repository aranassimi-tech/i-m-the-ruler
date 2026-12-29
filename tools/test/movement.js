// Movements, joined to the game's own files. Run: node tools/test/movement.js [reigns]
'use strict';
const R = require('../load.js')();
const { rulers, rule } = require('../sim/rulers.js')(R), N = +process.argv[2] || 12, T = R.MOVETUNE, L = R.LAWTUNE, clone = x => JSON.parse(JSON.stringify(x)), sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), near = (a, b) => Math.abs(a - b) < 1e-9;
let fails = 0; const who = {}, bad = [], ok = (c, name, extra = '') => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : '  ' + JSON.stringify(extra).slice(0, 300))); };
const game = s => R.newGame('sweden', 'folkhemmet', s);

// ---- whole reigns: a ruler, and how he meets a crowd ----
// give = the ruler's own way (rulers.js)
const HOW = { sit: () => null, talk: () => 'talk' };
function reign(name, how, seed) {
  const S = game(seed), o = { moves: 0, strikes: 0, won: 0, home: 0, trust: 0, first: 999, groups: {}, debt: 0, happy: 0, long: 0, talked: 0 }; let from = 0;
  for (let i = 0; i < 324; i++) {
    if (S.move && !S.over && R.move.why(S, 'talk')) bad.push('no answer left'); rule(S, how === 'give' ? rulers[name] : { ...rulers[name], crowd: S => { const h = HOW[how](S, h => R.move.why(S, h)); if (h && R.move.why(S, h)) bad.push('refused ' + h); return h; } }, i, w => { if (w === 'talk') o.talked++; });
    const was = { moved: { ...S.moved }, pack: S.pack, era: S.era }, had = S.move && clone(S.move), ev = R.tick(S); o.trust += S.trust / 324; if (S.coins < 0) o.debt++; for (const a of S.areas) o.happy += 100 * R.pops.KEYS.filter(k => a.pops[k].face === 'happy').length / 8 / 25 / 324;
    const big = ev.filter(e => /^(hearing|campaign|election|move-start|strike)$/.test(e.type)); if (big.length > 1) bad.push(big.map(e => e.type).join('+'));
    for (const e of ev) {
      if (e.type === 'move-start') { o.moves++; o.first = Math.min(o.first, i); from = i; o.groups[e.group] = 1; if (!R.laws.open(S).some(x => x.law === e.law && x.to === e.to)) bad.push('its law is shut'); const m = S.move, d = R.move.info(S); { const Z = clone(was), g = R.GROUPS.find(g => g.id === e.group); Z.year = S.year; Z.month = S.month; if (R.gov.groups(S).approval[g.id] >= R.move.limit(Z, g) || !(R.move.behind(S, g) < T.mine + T.yearMine * 30) || R.move.rests(Z, g)) bad.push('not its turn'); who[g.id] = (who[g.id] || 0) + 1; } if (!d.kinds.length || !d.why.length || !(d.strike.coins > 0)) bad.push('info'); if (R.gov.heard(S, R.GROUPS.find(g => g.id === e.group), e) <= 0) bad.push('does not want it'); }
      if (e.type === 'strike') { o.strikes++; o.long = Math.max(o.long, i - from); if (had.told < T.warn.length) bad.push('a strike without warnings'); if (S.move) bad.push('two at once'); }
      if (e.type === 'move-won') o.won++; if (e.type === 'move-home') o.home++;
    }
    for (const m of [S.move, S.strike]) if (m && Object.entries(m.areas).some(([id, x]) => !R.area(S, id) || ![0, 1, 2, 3].includes(x))) bad.push('crowds'); if (S.move && S.strike) bad.push('a new one during a strike');
  }
  return { ...o, kinds: Object.keys(o.groups).length, S };
}
const out = {}; for (const [n, h] of [['careful', 'sit'], ['careful', 'talk'], ['careful', 'give'], ['shared', 'give'], ['light', 'give'], ['rooted', 'give'], ['generous', 'give'], ['nothing', 'sit']]) { const G = Array.from({ length: N }, (_, i) => reign(n, h, i + 1)), avg = f => +(sum(G, f) / N).toFixed(1); out[n + ' ' + h] = { ...Object.fromEntries(['moves', 'strikes', 'won', 'home', 'talked', 'kinds', 'trust', 'happy', 'debt', 'long'].map(k => [k, avg(g => g[k])])), first: Math.min(...G.map(g => g.first)) }; }
console.log(`${N} reigns each`); console.table(out);
ok(!bad.length, 'left out, wants it, its law is open, three warnings, always an answer, one at a time', [...new Set(bad)]); ok(Object.values(out).every(o => o.first >= T.first - 1), 'none in the first 18 months', out);
const c = h => out['careful ' + h]; ok(c('sit').kinds >= 4 && c('give').kinds >= 4, 'at least four of the five groups have their turn', [c('sit').kinds, c('give').kinds]); console.log('     who gathered, all rulers: ' + JSON.stringify(who)); ok(c('sit').trust < c('give').trust - 2.5 && c('sit').debt > c('give').debt, 'sitting it out is clearly worse: trust and debt', [c('sit').trust, c('give').trust]); ok(c('sit').moves >= 2 && c('sit').moves <= 10, 'some in a reign, not all the time', c('sit').moves); ok(c('talk').debt > c('give').debt * 1.3 && c('talk').trust < c('give').trust + 1, 'always talking them down costs coins and wins no trust', ['talk', 'give'].map(h => [h, c(h).trust, c(h).debt])); ok(c('give').strikes < c('sit').strikes / 2, 'who answers has few strikes');

// ---- one movement, by hand ----
const found = (() => { for (let s = 1; s < 60; s++) { const S = game(s); for (let i = 0; i < 200; i++) { rule(S, rulers.careful, i); R.tick(S); if (S.move && !S.move.told && !S.bill && !R.move.why(S, 'promise') && S.coins > 100) return S; } } })(), step = S => { if (R.vote.due(S) === 'vote') R.vote.count(S); return R.tick(S); };
{ const S = clone(found), was = JSON.stringify(S), i = R.move.info(S); ok(JSON.stringify(S) === was, 'info changes nothing'); const Z = clone(S); Z.move = null; ok(near(Math.min(0.98, R.laws.odds(Z, i.law, i.to) + L.street * (S.trust < L.trust.low ? L.doubt : 1)), R.laws.odds(S, i.law, i.to)), 'it helps its law', [R.laws.odds(Z, i.law, i.to), i.odds]); }
{ const S = clone(found), g = S.move.group, coins = S.coins, p = R.move.price(S), r = R.move.answer(S, 'talk'); ok(r && !S.move && near(S.coins, coins - p.coins) && S.moveWait === T.soon, 'talked down, at its price'); S.move = clone(found.move); ok(R.move.price(S).coins > p.coins, 'dearer the next time'); S.coins = R.TUNE.credit; const t = S.trust; ok(R.move.price(S).trust > 0 && R.move.answer(S, 'talk') && near(S.trust, t - T.word), 'and without coins it costs trust', g); }
{ const S = clone(found), m = S.move; ok(R.move.answer(S, 'promise') && !S.move && S.owed.some(o => o.promise && o.group === m.group && o.law === m.law && o.to === m.to) && R.laws.open(S).some(x => x.law === m.law && x.to === m.to), 'promised: they go home, and the law stays open'); }
{ const S = clone(found), m = clone(S.move), luck = R.luck; S.coins = 400; ok(R.move.answer(S, 'law') && S.bill.law === m.law, 'laid'); S.nextVote = 1e9; for (const o of S.owed) o.left = 99; R.luck = () => 0; const left = S.move.left; let ev = [], t = 0; while (S.bill) ev = step(S); R.luck = luck; ok(ev.some(e => e.type === 'move-won') && !S.move && m.left === left, 'they wait while it is on the table, and are glad when it passes', ev.map(e => e.type)); void t; }
{ const S = clone(found); S.nextVote = 1e9; let n = 0, ev = [], all = []; const sizes = []; while (S.move && n < 60) { for (const o of S.owed) o.left = 99; for (const a of S.areas) for (const k of Object.keys(R.GROUPS.find(g => g.id === S.move.group).of)) a.pops[k].mem = -20; sizes.push(sum(Object.values(S.move.areas))); ev = step(S); all.push(...ev); n++; }
  const free = { ...S, strike: null }, hit = S.areas.filter(a => S.strike && S.strike.areas[a.id]); ok(S.strike && n <= T.months && all.filter(e => e.type === 'move-grow').length === 3 && sizes.at(-1) > sizes[0], 'sat out: it grows, warns three times, strikes', [n, sizes, all.map(e => e.type).filter(t => /move|strike/.test(t))]); ok(hit.length >= 5 && hit.every(a => R.budget.taxOf(S, a) < R.budget.taxOf(free, a)), 'less tax where the crowds are'); for (let i = 0; i < T.strike; i++) step(S); ok(!S.strike, 'over after half a year'); }
{ const S = clone(found), Z = clone(S); for (let i = 0; i < 60; i++) { rule(S, rulers.careful, i); rule(Z, rulers.careful, i); R.tick(S); R.tick(Z); if (i % 7 === 0) Object.assign(Z, clone(Z)); } ok(JSON.stringify(S) === JSON.stringify(Z), 'the same after saving and loading'); }
{ const S = game(1); delete S.moveWait; S.year = 1960; R.gov.form(S, R.parties.ids(S).slice(0, 2)); R.move.tick(S); ok(S.moveWait >= 5 && !S.move, 'an older reign gets half a year of peace'); }
{ const src = require('fs').readFileSync(__dirname + '/../../game/js/movement.js', 'utf8'); ok(!/['"`]p\d['"`]|\.p[1-9]\b/.test(src), 'no rule names a slot'); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
