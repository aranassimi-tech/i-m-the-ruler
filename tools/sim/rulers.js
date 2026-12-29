// The rulers that popsim.js and lawsim.js play with, on the game's own files. None of them is the right one.
// A thumb: one thing in a landskap (or the nation's tax) every second month at most, a law when the table is free, the government once a year, and every hearing at once.
'use strict';
module.exports = R => {
  const T = R.LAWTUNE, sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), sets = l => Array.from({ length: 2 ** l.length - 1 }, (_, i) => l.filter((_, q) => (i + 1) >> q & 1));
  const pull = (S, id, l, c) => R.pull(S, id, l, c).ok, top = l => (l.sort((a, b) => b[0] - a[0])[0] || [])[1] || null, best = (S, f) => top(sets(R.parties.ids(S)).map(g => [f(g), g]));
  const after = (S, q) => { const p = R.quote(S, q.area, q.lever, q.choice); return { coins: S.coins - p.cost, net: S.net + p.perMonth }; };
  const price = (S, x) => R.laws.coins(S, x.law, x.to), again = (S, x) => x.to === S.law[x.law].at, // renewing an old law: a little dearer, but moods, and with them the taxes, come back
    pays = (S, x) => again(S, x) ? S.coins > -100 : price(S, x) + S.net + Math.max(0, S.coins) / 40 > 0, odds = (S, x) => R.laws.odds(S, x.law, x.to), due = (S, x) => S.owed.some(o => o.promise && o.law === x.law && o.to === x.to), soon = (S, x) => S.owed.some(o => !o.promise && o.left < 16 && S.programme[o.party].includes(x.law) && R.gov.step(S, o.party, x.law) === x.to) ? 1.5 : 0; // a partner about to walk out
  const sad = S => [...S.areas].sort((x, y) => x.mood - y.mood), low = R.TUNE.project;
  // ---- in the landskap: answer wishes you can pay for, keep the chest alive, build where it is worst with what is left
  const wishes = (S, keep = 20, net = 0) => S.asks.slice().sort((x, y) => R.area(S, x.area).mood - R.area(S, y.area).mood).some(q => { const z = after(S, q); return z.coins >= keep && z.net >= net && pull(S, q.area, q.lever, q.choice); });
  const tax = (S, want, floor = -1) => { const t = S.coins < 60 && S.net < 2 ? Math.min(1, S.tax + 1) : S.coins > 350 && S.net > 4 ? Math.max(floor, S.tax - 1) : S.coins > 120 && S.net > 45 ? Math.max(want, S.tax - 1) : S.tax; return t !== S.tax && pull(S, null, 'tax', t); };
  const build = (S, order, kind, keep) => { for (const a of order) if (a.projects.length < low.max && S.coins - R.budget.price(S, a.id) > keep && pull(S, a.id, 'project', typeof kind === 'function' ? kind(a) : kind)) return true; return false; };
  const need = a => { const have = k => a.projects.filter(p => p.kind === k).length; return ['homes', 'clinic', 'school'].sort((x, y) => have(x) - have(y))[0]; };
  // Marks: want(a) = -1, 0 or 1
  const marks = (S, order, want) => { for (const a of order) if (a.step && want(a) !== a.step && pull(S, a.id, 'step', 0)) return true; for (const a of order) { const w = want(a); if (w && w !== a.step && pull(S, a.id, 'step', w)) return true; } return false; };
  // ---- in a hearing
  const hear = S => S.coins > 80 ? 'mend' : S.hearing.promise && !S.owed.some(o => o.promise) ? 'promise' : S.trust > 65 ? 'force' : 'wait';
  // A crowd: the law it wants if that can be laid and has a chance, late a promise, at last coins. The careless ones sit it out
  const crowd = (S, mine = () => true) => !R.move.why(S, 'law') && mine(S.move) && R.laws.odds(S, S.move.law, S.move.to) > 0.45 ? 'law' : S.move.left < 8 && mine(S.move) && !R.move.why(S, 'promise') ? 'promise' : S.move.left < 12 && !(S.bill && S.bill.law === S.move.law) ? 'talk' : null;
  // ---- a plan for the whole country: a goal for every law
  function plan(goal, land, hearing = hear) {
    const far = (S, x) => Math.abs(x.to - goal[x.law]) - Math.abs(S.law[x.law].at - goal[x.law]);
    return { land, hearing, crowd: S => crowd(S, m => far(S, m) <= 0), bill: (S, can) => top(can.filter(x => pays(S, x)).map(x => [(far(S, x) < 0 ? 1 : again(S, x) && x.to === goal[x.law] ? 0.8 : due(S, x) ? 0.5 : -9) + (far(S, x) > 0 ? 0 : soon(S, x)) + odds(S, x), x]).filter(x => x[0] > 0.5)),
      govern: S => best(S, g => R.gov.worth(S, g).trust + 6 * Math.min(4, R.gov.opens(S, g).filter(x => far(S, x) < 0 || x.to === goal[x.law]).length)) };
  }
  const down = S => { const a = sad(S).find(a => a.step > 0 && !a.stepWait); return !!a && pull(S, a.id, 'step', 0); }; // an extra tax an earlier ruler left there: the saddest first
  const GOAL = { week: 2, pension: 2, school: 2, care: 2, homes: 2, land: 1, child: 2, share: 2, trade: 1 }, big = S => [...S.areas].sort((a, b) => R.pops.people(b) - R.pops.people(a)), share = k => (a, b) => R.pops.share(b, k) - R.pops.share(a, k);
  const careful = {
    // short of trust it lays what the whole government wants, and makes up for it when somebody stands up
    govern: S => best(S, g => R.gov.worth(S, g).trust + 2 * Math.min(4, R.gov.opens(S, g).length)), hearing: S => S.trust < T.rally.from && S.coins - T.mend >= 0 ? 'mend' : hear(S), bill: (S, can) => (S.trust < T.rally.from && top(can.filter(x => R.gov.united(S, x) && S.coins > -100).map(x => [odds(S, x), x]))) || top(can.filter(x => pays(S, x)).map(x => [odds(S, x) + (due(S, x) ? 0.4 : 0) + soon(S, x), x]).filter(x => x[0] > 0.5)),
    land: S => wishes(S) || (S.coins > 0 && down(S)) || tax(S, 0) || (S.coins > 220 && build(S, sad(S), need, 100)),
  };
  const once = f => S => S.gov.length ? S.gov : f(S), trusted = once(S => best(S, g => R.gov.worth(S, g).trust));
  const reckless = { govern: once(S => best(S, g => R.gov.opens(S, g).length)), hearing: S => S.coins - T.mend >= R.TUNE.credit ? 'mend' : 'force', bill: (S, can) => can.slice().sort((x, y) => price(S, x) - price(S, y))[0], land: S => (S.tax > -1 && pull(S, null, 'tax', -1)) || marks(S, sad(S), a => a.step || -1) || wishes(S, -1e9, -1e9) || build(S, sad(S), need, R.TUNE.credit) };
  const rulers = {
    nothing: { govern: S => S.gov.length ? S.gov : R.parties.ids(S).slice(0, 2), hearing: () => 'wait', bill: () => null, land() {} },
    careful,
    // every coin there is, and nothing back
    greedy: { govern: trusted, hearing: () => 'wait', bill: (S, can) => top(can.map(x => [price(S, x), x]).filter(x => x[0] > 0)), land: S => (S.tax < 1 && pull(S, null, 'tax', 1)) || marks(S, big(S), a => a.step || 1) },
    generous: { ...careful, land: S => wishes(S, -150, -8) || tax(S, -1) || (S.coins > 100 && build(S, sad(S), need, 0)) },
    reckless,
    forcer: { ...plan(GOAL, S => tax(S, 1) || (S.tax < 1 && pull(S, null, 'tax', 1)), () => 'force'), govern: trusted },
    // three ideas, to see three countries
    shared: plan(GOAL, S => wishes(S, 60, 2) || tax(S, 1, 0) || (S.tax < 1 && S.net < 30 && pull(S, null, 'tax', 1)) || marks(S, big(S), a => a.projects.length > 2 ? 1 : 0) || build(S, big(S), need, 170)), // it saves for the next law
    light: plan({ week: 1, pension: 1, school: 1, care: 1, homes: 0, land: 2, child: 1, share: 0, trade: 2 }, S => wishes(S, 60, 2) || (S.tax > -1 && (S.net > 35 || S.coins > 300) && pull(S, null, 'tax', S.tax - 1)) || tax(S, -1) || build(S, [...S.areas].sort((a, b) => a.projects.length - b.projects.length), 'school', 150)),
    rooted: plan({ week: 0, pension: 1, school: 0, care: 1, homes: 1, land: 0, child: 0, share: 1, trade: 0 }, S => wishes(S, 60, 2) || tax(S, 0) || marks(S, [...S.areas].sort((a, b) => a.size - b.size), a => a.size < 97 ? -1 : 0) || build(S, [...S.areas].sort((a, b) => share('farm')(a, b)), 'clinic', 120)),
  };
  // a careful one who lays every law the government opens, whatever it costs and whoever is against it
  rulers.everything = { ...careful, bill: (S, can) => top(can.map(x => [odds(S, x), x])) };
  // four reckless years, then careful: can you climb out?
  rulers.repents = Object.fromEntries(['govern', 'hearing', 'bill', 'land'].map(f => [f, (...a) => (a[0].year < 1954 ? reckless : careful)[f](...a)]));
  const sit = () => null; for (const n of ['nothing', 'greedy', 'reckless', 'forcer']) rulers[n].crowd = sit; rulers.repents.crowd = S => S.year < 1954 ? null : crowd(S);
  // One month of ruling before R.tick, election days too. i = months since the start. A ruler pledges the law it would lay, and after a lost election forms anew
  const form = (S, g, did) => { if (R.gov.form(S, g).ok) did('government'); };
  function rule(S, ruler, i, did = () => {}) {
    if (R.vote.due(S) === 'vote') { const had = sum(S.gov, p => S.seats[p]) >= 50, r = R.vote.count(S); did('vote', r); if (!r.held) { if (had) did('lost'); if (ruler !== rulers.nothing) form(S, ruler.govern(S), did); } }
    if (S.tour && !S.pledge && !S.over && ruler !== rulers.nothing && R.vote.next(S) - (S.year * 12 + S.month - 1) === R.VOTETUNE.campaign) { const x = ruler.bill(S, R.laws.open(S)); if (x && R.vote.pledge(S, x.law, x.to)) did('pledge'); }
    if (!S.gov.length || i % 12 === 0) { const g = ruler.govern(S); if (!S.gov.length || (g !== S.gov && !S.govWait && R.gov.worth(S, g).trust - R.gov.worth(S, S.gov).trust + 3 * (R.gov.opens(S, g).length - R.gov.opens(S, S.gov).length) > 6)) form(S, g, did); }
    for (let n = 0; S.hearing && n < 9; n++) { let how = ruler.hearing(S); if (!R.laws.answer(S, how)) { how = 'wait'; R.laws.answer(S, how); } did(how); }
    if (S.move && !S.over) { const how = (ruler.crowd || crowd)(S); if (how && R.move.answer(S, how)) did(how === 'promise' ? 'crowd' : how); }
    if (!S.bill && !S.over) { const can = R.laws.open(S).filter(x => !R.laws.why(S, x.law, x.to)), x = can.length && ruler.bill(S, can); if (x && R.laws.lay(S, x.law, x.to)) did('law'); }
    if (i % 2) ruler.land(S);
  }
  return { rulers, rule, sets, after, sum };
};
