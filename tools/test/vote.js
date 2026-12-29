// Elections, on the game's own files. Run: node tools/test/vote.js [reigns]   (about a minute)
'use strict';
const R = require('../load.js')();
const { rulers, rule } = require('../sim/rulers.js')(R), N = +process.argv[2] || 20, PLANS = ['shared', 'light', 'rooted'];
let fails = 0; const ok = (c, name, extra = '') => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : '  ' + JSON.stringify(extra).slice(0, 400))); };
const sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), clone = x => JSON.parse(JSON.stringify(x)), game = s => R.newGame('sweden', 'folkhemmet', s), E = R.packs.sweden.eras.folkhemmet, old = s => { E.realParties = false; const S = game(s); E.realParties = true; return S; }, DAYS = E.elections.map(e => e.date.slice(0, 7)), top = s => Object.keys(s).reduce((a, b) => s[b] > s[a] ? b : a), bad = [];
const near = (x, y, e = 1e-9) => Math.abs(x - y) < e;

// A whole reign with elections. A plan pledges the law it would lay, and forms anew when the night went wrong
function reign(name, seed, months = 324) {
  const S = game(seed), P = rulers[name], o = { lost: 0, votes: 0, campaigns: 0, trust: 0, laws: 0, swing: 0, leads: [], days: [], peak: 0, gov: 0, kept: 0, broken: 0, out: 0, gainers: 0 };
  for (let i = 0; i < months; i++) {
    const seatsWas = JSON.stringify(S.seats), stood = R.vote.due(S) === 'vote'; if (stood && R.tick(S).length) bad.push('the clock ran on election day');
    rule(S, P, i, (w, r) => {
      if (w === 'lost') o.lost++; if (w === 'government') o.gov++; if (w === 'pledge' && R.vote.pledge(S, S.pledge.law, S.pledge.to)) bad.push('two pledges'); if (w !== 'vote') return;
      o.votes++; o.peak = Math.max(o.peak, ...Object.values(r.seats)); o.days.push(S.year + '-' + String(S.month).padStart(2, '0')); o.leads.push(top(S.seats)); o.swing += sum(Object.keys(r.seats), p => Math.abs(r.seats[p] - r.seatsWas[p])) / 2; o.gainers += new Set(r.areas.map(a => a.gained)).size;
      if (sum(Object.values(S.seats)) !== 100 || Object.values(S.seats).some(x => x < 0 || x % 1) || JSON.stringify(r.seats) !== JSON.stringify(S.seats) || JSON.stringify(r.seatsWas) !== seatsWas) bad.push(['seats', S.seats]);
      if (r.areas.length !== S.areas.length || r.areas.some(a => !near(sum(Object.values(a.shares)), 1) || !(a.voted >= 0.7 - 1e-9 && a.voted <= 0.95 + 1e-9) || !(a.gained in S.seats))) bad.push('areas');
      if (S.areas.some(a => R.pops.KEYS.some(k => !near(sum(Object.values(a.pops[k].vote)), 1)))) bad.push('a kind');
      if (r.held !== (sum(S.gov, p => S.seats[p]) >= 50) || R.vote.due(S)) bad.push('after'); });
    for (const e of R.tick(S)) { if (e.type === 'law-pass') o.laws++; if (e.type === 'promise-kept') o.kept++; if (e.type === 'promise-broken') o.broken++; if (e.type === 'campaign') { o.campaigns++; if (!S.tour || R.vote.due(S)) bad.push('campaign twice'); } if (e.type === 'gov-walk') o.out++; } o.trust += S.trust / months;
  }
  return { ...o, S };
}

{ // the first vote in a country where nobody governs and nothing happened: about the seats of the start
  const S = game(3), Z = clone(S); S.tour = Object.fromEntries(R.parties.ids(S).map(p => [p, []])); const r = R.vote.count(S); ok(Object.keys(r.seats).every(p => Math.abs(r.seats[p] - Z.seats[p]) <= 4), 'nobody governs, nobody tours: the start again, give or take the mood', r.seats); ok(JSON.stringify(r.seatsWas) === JSON.stringify(Z.seats), 'seatsWas');
}
{ // swap two slots' data: the results swap
  const S = game(9), Z = clone(S), [a, b] = [R.parties.ids(S)[0], R.parties.ids(S)[3]], sw = p => p === a ? b : p === b ? a : p; for (const f of ['parties', 'seats', 'support']) { const x = Z[f][a]; Z[f][a] = Z[f][b]; Z[f][b] = x; }
  { const f = Z.tale.first; [f[a], f[b]] = [f[b], f[a]]; } // its first seats are the party's too
  for (const X of [S, Z]) R.vote.campaign(X); const x = R.vote.count(S), y = R.vote.count(Z); ok(Object.keys(x.seats).every(p => x.seats[p] === y.seats[sw(p)]) && x.areas.every((q, i) => q.id === y.areas[i].id && Object.keys(q.shares).every(p => near(q.shares[p], y.areas[i].shares[sw(p)]))), 'two slots swapped: the votes swap', [x.seats, y.seats]);
}
{ // each reason pulls the right way
  const S = game(5), g = R.parties.ids(S).slice(0, 2); R.gov.form(S, g); R.vote.campaign(S); const part = f => { const Z = clone(S); f(Z); const r = R.vote.count(Z); return sum(g, p => sum(r.areas, a => a.shares[p])) / 25; }, base = part(() => {});
  ok(part(Z => { for (const a of Z.areas) for (const k of R.pops.KEYS) a.pops[k].mem += 20; }) > base + 0.02, 'glad people vote for the government'); ok(part(Z => { for (const a of Z.areas) for (const k of R.pops.KEYS) a.pops[k].mem -= 20; }) < base - 0.02, 'angry ones against it'); ok(part(Z => { Z.terms = { [g[0]]: 2, [g[1]]: 2 }; }) < base - 0.05, 'years in office tire');
  const o = R.laws.open(S)[0], like = R.gov.feel(S, o.law, o.to), Z = clone(S), was = R.vote.count(clone(S)); ok(R.vote.pledge(Z, o.law, o.to) && Z.owed.some(x => x.promise && x.law === o.law && x.to === o.to), 'a pledge is owed'); const r = R.vote.count(Z); void was; void r;
  const by = X => k => sum(g, p => X.areas[0].pops[k].vote[p]), A = clone(S), B = clone(S); R.vote.pledge(B, o.law, o.to); const h = R.VOTETUNE.home; R.VOTETUNE.home = 0; /* the pledge alone, without the weight of a party that grows by it */ R.vote.count(A); R.vote.count(B); R.VOTETUNE.home = h; ok(R.pops.KEYS.every(k => like[k] === 0 ? near(by(A)(k), by(B)(k)) : Math.sign(by(B)(k) - by(A)(k)) === Math.sign(like[k])), 'its friends come over, its foes leave'); ok(!R.vote.pledge(clone({ ...S, tour: null }), o.law, o.to), 'no pledge outside a campaign');
  const p = g[0], t = S.tour[p], C = clone(S), D = clone(S); D.tour[p] = []; R.vote.count(C); R.vote.count(D); ok(t.length === 6 && new Set(t).size === 6 && t.every(id => C.votes[id][p] > D.votes[id][p]), 'a tour pays off where it went');
}
{ // the bigger a party has grown, the harder the next vote; one that shrinks gets no help
  const S = game(5), h = R.VOTETUNE.home; R.gov.form(S, R.parties.ids(S).slice(0, 2)); R.vote.campaign(S); for (const a of S.areas) for (const k of R.pops.KEYS) a.pops[k].mem += 25; const free = clone(S), F = R.parties.first(S), ids = R.parties.ids(S); R.VOTETUNE.home = 0; const x = R.vote.count(free).seats; R.VOTETUNE.home = h; const y = R.vote.count(S).seats, grew = ids.filter(p => x[p] > F[p] + 3);
  ok(grew.length && grew.every(p => y[p] < x[p] && y[p] >= F[p]), 'a party that grows is held back, never below where it began', { F, x, y }); }
{ // without a government there are pledges too, and one can be made
  let bad = 0; for (let s = 1; s <= 10; s++) { const S = game(s); R.vote.campaign(S); const l = R.laws.open(S); if (l.length < 3 || !R.vote.pledge(S, l[0].law, l[0].to)) bad++; const r = R.vote.count(S); if (r.held || r.next.do !== 'form') bad++; } ok(!bad, 'no government at campaign time: pledges all the same', bad);
}
{ // the reasons: what pushes hardest is named, with its sign
  const S = game(5), g = R.parties.ids(S).slice(0, 3); R.gov.form(S, g); R.vote.campaign(S); const Z = clone(S), W = clone(S), Q = clone(S); for (const a of Z.areas) a.pops.work.mem = -50; Q.terms = Object.fromEntries(g.map(p => [p, 4])); const z = R.vote.count(Z), q = R.vote.count(Q); R.vote.pledge(W, 'pension', 1); const w = R.vote.count(W);
  ok(z.why.length === 3 && z.why[0].kind === 'work' && z.why[0].why === 'mood' && z.why[0].seats < -1, 'angry workers are named first', z.why); ok(q.why.filter(x => x.why === 'tired' && x.seats < 0).length >= 2, 'so are too many years', q.why); ok([z, q, w].every(r => r.why.every((x, i) => R.pops.KEYS.includes(x.kind) && (!i || Math.abs(x.seats) <= Math.abs(r.why[i - 1].seats))) && ['form', 'law', 'people'].includes(r.next.do) && (r.next.do === 'form') === !r.held && (r.next.do !== 'form' || r.next.set.length)), 'the biggest first, and one next step', [z.next, q.next, w.next]);
}
{ // a silent party: unknown stances never count
  const S = old(2), p = R.parties.ids(S)[1]; S.parties[p].stance = Object.fromEntries(R.LAWS.map(l => [l.id, null])); R.vote.campaign(S); const r = R.vote.count(S); ok(!S.programme[p].length && Object.values(r.seats).every(Number.isFinite), 'a silent party gets votes, but none for a law'); }
{ const a = reign('shared', 4, 140).S, b = reign('shared', 4, 140).S; ok(JSON.stringify(a) === JSON.stringify(b), 'the same seed and the same hands give the same votes'); const Z = clone(a); for (let i = 0; i < 60; i++) for (const X of [a, Z]) { R.tick(X); if (R.vote.due(X)) R.vote.count(X); } ok(JSON.stringify(a) === JSON.stringify(Z), 'also after saving and loading'); }

{ // A reign saved by Build 18 goes on with its own parties: the election it campaigns for comes as planned, then the true days take over
  let d = { ...require('./fixtures/save18.json') }; globalThis.localStorage = { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; }, removeItem: k => { delete d[k]; } }; const was = JSON.parse(d.itr_save).S, S = R.save.read(), names = R.parties.ids(S).map(p => R.parties.name(S, p)).join(), days = [];
  ok(S && was.tour && !was.tale && R.vote.next(S) === was.nextVote && R.parties.first(S) === null && names === 'Party A,Party B,Party C,Party D,Party E' && JSON.stringify(S.seats) === JSON.stringify(was.seats), 'a Build 18 reign: its parties, its seats, its next election');
  for (let i = 0; i < 400 && !S.over; i++) { rule(S, rulers.careful, i, w => { if (w === 'vote') days.push(S.year * 12 + S.month - 1); }); R.tick(S); } const listed = R.vote.dates(S).map(x => x.at).filter(x => x > was.nextVote + R.VOTETUNE.near);
  ok(S.over && S.year === E.end.year && S.month === E.end.month && days.join() === [was.nextVote, ...listed].join() && !S.tale.first && S.tale.votes.length === days.length && R.parties.name(S, R.parties.ids(S)[1]) === 'Party B' && !R.vote.truth(S), 'and it plays on to the end on the true days', days);
  const Z = clone(was), start = E.start.year * 12 + E.start.month - 1; delete Z.nextVote; delete Z.tour; Z.year = E.start.year; Z.month = 5; ok(R.vote.next(Z) === start + R.VOTETUNE.first, 'one that has not voted yet keeps its first election too'); const l = R.vote.dates(Z); ok(l.every(x => R.vote.after(Z, x.at - R.VOTETUNE.near) !== x.at) && l.every(x => R.vote.after(Z, x.at - R.VOTETUNE.near - 1) === x.at), 'no listed day right after another election'); delete globalThis.localStorage;
}
{ // The day and the true count: only what is proven, and never in your own seats
  const S = game(1), l = R.vote.dates(S); ok(l.length === E.elections.length && l.every((x, i) => (x.d !== null) === R.isChecked(x.fact) && R.fact(x.fact).date === x.date && (!i || x.at > l[i - 1].at + R.VOTETUNE.campaign)), 'the days are those of the records; an open one has no day', l);
  const bad = []; for (const x of l) { S.year = x.y; S.month = x.m; if (R.vote.day(S).date !== x.date || R.vote.truth(S) !== (R.isChecked(x.seatsFact) ? x.seatsFact : null)) bad.push(x.date); E.trueResults = false; if (R.vote.truth(S)) bad.push('flag'); E.trueResults = true; } ok(!bad.length, 'a true count only where it is proven, and one flag turns it off', bad); const f = R.fact(l[0].fact), c = f.checked; f.checked = null; ok(R.vote.dates(S)[0].d === null && R.vote.dates(S)[0].at === l[0].at, 'a record that is not checked: the month stays, the day goes'); f.checked = c;
}

// ---- whole reigns ----
const all = {}, out = {}; for (const n of [...PLANS, 'careful', 'nothing']) { all[n] = Array.from({ length: N }, (_, i) => reign(n, i + 1)); const avg = f => +(sum(all[n], f) / N).toFixed(1); out[n] = Object.fromEntries(['votes', 'lost', 'swing', 'gainers', 'trust', 'laws', 'gov', 'out', 'kept', 'broken'].map(k => [k, avg(g => k === 'swing' || k === 'gainers' ? g[k] / g.votes : g[k])])); out[n].most = avg(g => Math.max(...Object.values(g.S.seats))); out[n].least = avg(g => Math.min(...Object.values(g.S.seats))); }
console.log(`${N} reigns each; swing: seats that move an election; gainers: parties that gain most somewhere`); console.table(out);
ok(!bad.length, '100 seats, shares add up to 1, 70 to 95 in 100 grown-ups vote, the count is S.seats', bad.slice(0, 5)); ok(Object.values(all).every(G => G.every(g => g.days.join() === DAYS.join() && g.campaigns === DAYS.length && g.S.tale.votes.length === DAYS.length && JSON.stringify(g.S.tale.votes[DAYS.length - 1].seats) === JSON.stringify(g.S.seats))), 'an election in each of the listed months, each with a campaign, all in the tale');
ok(PLANS.every(n => out[n].lost >= 0.5 && out[n].lost <= 3), 'each plan loses 0.5 to 3 of the elections', PLANS.map(n => out[n].lost)); /* from 1 while all parties were equal; now one starts with about half the seats */ const tr = PLANS.map(n => out[n].trust); ok(Math.max(...tr) - Math.min(...tr) < 6, 'trust within 6', tr);
const same = PLANS.length && Array.from({ length: N }, (_, i) => new Set(PLANS.map(n => top(all[n][i].S.seats))).size === 1).filter(Boolean).length; console.log(`the same party leads at the end under all three plans in ${same} of ${N} seeds`); ok(same <= N / 2, 'who leads depends on how you rule', same);
{ const l = [...PLANS, 'careful'].flatMap(n => all[n].map(g => g.peak)).sort((x, y) => x - y), mid = l[l.length >> 1], over = l.filter(x => x > 65).length / l.length; console.log(`the biggest party ever, in a reign: ${mid} seats in the middle, ${l[l.length - 1]} at most`); ok(mid <= 60 && over <= 0.1, 'nobody swallows Parliament', { mid, over }); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
