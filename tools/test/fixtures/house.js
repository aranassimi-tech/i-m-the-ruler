// A made-up house to build the screens against, in the shapes (version 2) of docs/pops-design.md section 7. Law numbers come from tools/sim/lawsim.js.
// The real data/laws.js, data/parties.js, laws.js and govern.js replace all of it.
// NO REAL PARTY IS DESCRIBED HERE: leans and stances are dealt by the seed, like the game does until the real ones are proven.
(() => {
  const P = ['farm', 'hand', 'work', 'desk', 'staff', 'shop', 'home', 'old'], by = v => Object.fromEntries(P.map((k, i) => [k, v[i]])), Z = [0, 0, 0, 0, 0, 0, 0, 0], clip = (x, a, b) => Math.max(a, Math.min(b, x)), sum = (l, f) => l.reduce((s, x) => s + f(x), 0);
  const o = (name, like = Z, living = Z, cost = 0, grow = 0, inc = 0) => ({ name, like: by(like), living: by(living), cost, grow, inc });
  R.LAWS = [
    { id: 'week', name: 'Work week', start: 0, steps: [o('Long'), o('Shorter', [-1, 1, 2, 1, 1, -2, 0, 0], [-1, 2, 3, 2, 2, -3, 1, 0], 0, -.001, -.01), o('Shortest', [-2, 1, 3, 1, 1, -4, 0, 0], [-2, 3, 5, 3, 3, -6, 1, 0], 0, -.003, -.03)] },
    { id: 'pension', name: 'Pension', start: 0, steps: [o('None'), o('Same for all', [1, 1, 1, 0, 0, -1, 1, 3], [0, 0, 1, 0, 0, 0, 1, 8], 9), o('By pay', [-1, 0, 2, 2, 1, -3, 1, 4], [0, 1, 2, 3, 2, -1, 1, 12], 20)] },
    { id: 'school', name: 'School', start: 0, steps: [o('Short'), o('Longer', [-1, 0, 1, 1, 2, 0, 1, 0], [0, 1, 1, 1, 2, 1, 2, 0], 8, .002), o('Same for all', [-2, 1, 2, 0, 3, -1, 1, -1], [0, 2, 2, 1, 3, 1, 3, 0], 18, .004)] },
    { id: 'care', name: 'Care', start: 0, steps: [o('You pay'), o('Shared', [1, 1, 1, 0, 1, -1, 1, 2], [2, 3, 2, 1, 2, 0, 3, 4], 9), o('Free', [0, 2, 2, -1, 2, -2, 2, 3], [3, 5, 4, 1, 3, -1, 5, 7], 20)] },
    { id: 'homes', name: 'Homes', start: 0, steps: [o('Market'), o('Help', [0, 1, 1, 0, 0, -1, 1, 0], [1, 2, 3, 1, 1, -1, 2, 1], 7), o('Built by the state', [-1, 1, 2, 1, 1, -3, 1, 0], [0, 3, 6, 3, 3, -3, 4, 1], 16)] },
    { id: 'land', name: 'Land', start: 1, steps: [o('Protect small farms', [3, 1, -1, -1, 0, -1, 0, 1], [9, 3, -1, -1, 0, 0, 1, 2], 6, -.001), o('As it is'), o('Let farms merge', [-3, -1, 1, 1, 0, 2, 0, -1], [-4, -2, 1, 1, 0, 2, 0, 0], -4, .002)] },
    { id: 'child', name: 'Children', start: 1, steps: [o('Home allowance', [2, 1, 0, -1, -1, 0, 2, 1], [2, 2, 1, 0, 0, 0, 6, 0], 9), o('Nothing'), o('Nurseries', [-1, 0, 1, 2, 2, 1, 0, -1], [0, 1, 2, 3, 4, 1, 3, 0], 11, .003)] },
    { id: 'share', name: 'Who pays tax', start: 1, steps: [o('Same rate', [1, -1, -1, 1, 0, 3, 0, -1], [2, -2, -2, 2, 0, 5, 0, -1], 0, .001, -.08), o('As it is'), o('The rich pay more', [-1, 2, 2, -1, 1, -4, 1, 1], [-1, 2, 2, -2, 0, -8, 1, 1], 0, -.002, .07)] },
    { id: 'trade', name: 'Trade', start: 1, steps: [o('More rules', [2, 1, 1, -1, 1, -3, 0, 1], [4, 2, 2, -1, 1, -4, 1, 1], 2, -.002), o('As it is'), o('Fewer rules', [-1, -1, -1, 1, -1, 3, 1, 0], [-1, -2, -2, 2, -1, 5, 1, 0], 0, .002)] },
  ];
  R.GROUPS = [{ id: 'countryside', name: 'The Countryside', of: { farm: 1, hand: .5 } }, { id: 'works', name: 'The Works', of: { hand: .5, work: 1 } }, { id: 'offices', name: 'The Offices', of: { desk: 1, staff: 1 } }, { id: 'shops', name: 'The Shops', of: { shop: 1 } }, { id: 'homes', name: 'The Homes', of: { home: 1, old: 1 } }];
  const none = f => ({ ...by(Z.map(() => null)), fact: f });
  R.PARTIES = ['circle', 'square', 'triangle', 'diamond', 'cross'].map((sign, i) => { const id = 'p' + (i + 1); return { id, sign, names: [{ text: null, short: null, from: null, to: null, fact: `party-${id}-name` }], start: { share: null, fact: `party-${id}-seats-1950` }, lean: none(`party-${id}-lean`), stance: Object.fromEntries(R.LAWS.map(l => [l.id, [{ step: null, how: null, from: null, to: null, fact: `party-${id}-${l.id}` }]])) }; });
  const ids = () => R.PARTIES.map(p => p.id);
  R.parties = {
    ids, name: (S, p) => S.parties.names && S.parties.names[p] || 'Party ' + 'ABCDE'[ids().indexOf(p)], proven: S => S.parties.proven, open: (S, p) => !S.parties.proven || p === S.parties.openName, sources: () => R.PARTIES.flatMap(x => x.names.map(n => n.fact)),
    start(S) {
      let x = S.seed * 7919 + 1; const r = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296, w = Object.fromEntries(P.map(k => [k, ids().map(() => 0.2 + r() * r() * 2)])), t = k => sum(w[k], v => v); for (let i = 0; i < 5; i++) r();
      S.parties = { proven: false }; ids().forEach((p, i) => { S.parties[p] = { bias: 0, lean: by(P.map(k => w[k][i] / t(k))), stance: Object.fromEntries(R.LAWS.map(l => { const a = r(), b = r(), c = r(); return [l.id, a < .22 ? null : { step: l.start ? (b < .5 ? 0 : 2) : b < .3 ? 0 : b < .6 ? 1 : 2, how: c < .3 ? 2 : 1 }]; })) }; });
      S.support = Object.fromEntries(ids().map(p => [p, { ...S.parties[p].lean }]));
    },
  };
  R.TUNE = R.TUNE || { credit: -200 };
  R.LAWTUNE = { mend: 35, force: 8, stuck: 3, rebuild: 5, old: 72, reading: 3.6 };
  const n = by([17, 9, 21, 7, 5, 5, 18, 14]), power = by([1.3, .7, 1, 1.3, 1.1, 2.5, .6, .7]), law = id => R.LAWS.find(l => l.id === id);
  const all = sum(P, k => n[k] * power[k]), clout = by(P.map(k => n[k] * power[k] / all)), weigh = (g, f) => sum(Object.keys(g.of), k => g.of[k] * clout[k] * f(k));
  const worn = (S, l) => S.law[l].at !== law(l).start && S.law[l].age > R.LAWTUNE.old, diff = (S, l, to, f) => { const re = to === S.law[l].at; return by(P.map(k => (re ? 0.5 : 1) * (law(l).steps[to][f][k] - law(l).steps[re ? law(l).start : S.law[l].at][f][k]))); }, moves = S => R.LAWS.flatMap(l => [-1, 0, 1].map(d => ({ law: l.id, to: S.law[l.id].at + d })).filter(x => l.steps[x.to] && (x.to !== S.law[l.id].at || worn(S, l.id))));
  const stance = (S, p, l, to) => { const t = S.parties[p].stance[l]; return t ? Math.sign(Math.abs(S.law[l].at - t.step) - Math.abs(to - t.step)) * t.how / 2 : 0; }; // silent: never for, never against
  const step = (S, p, l) => { const t = S.parties[p].stance[l], at = S.law[l].at; return !t || (t.step === at && !worn(S, l)) ? null : at + Math.sign(t.step - at); };
  const opens = (S, set) => { const o = moves(S).map(x => ({ ...x, by: set.filter(p => S.programme[p].includes(x.law) && step(S, p, x.law) === x.to) })).filter(x => x.by.length); return o; };
  R.pops = { nation: (S, k) => ({ share: n[k] / 96, face: ['sulk', 'grumpy', 'calm', 'happy'][S.fake.mood[k] < 25 ? 0 : S.fake.mood[k] < 42 ? 1 : S.fake.mood[k] < 65 ? 2 : 3] }) };
  R.gov = {
    groups: S => ({ clout: Object.fromEntries(R.GROUPS.map(g => [g.id, weigh(g, () => 1)])), approval: Object.fromEntries(R.GROUPS.map(g => [g.id, weigh(g, k => S.fake.mood[k]) / weigh(g, () => 1)])) }),
    stance, step, asker: (S, p, l) => (S.parties[p].ask || {})[l] || null,
    write(S) { const taken = []; S.programme = {}; for (const p of ids()) { const l = R.LAWS.map(l => l.id).filter(l => step(S, p, l) !== null).map(l => [S.parties[p].stance[l].how - (taken.includes(l + step(S, p, l)) ? 5 : 0) + sum(P, k => S.support[p][k] * n[k] * diff(S, l, step(S, p, l), 'like')[k]) / 40, l]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]); S.programme[p] = l; for (const x of l) taken.push(x + step(S, p, x)); } },
    worth(S, set) {
      const g = this.groups(S), seats = sum(set, p => S.seats[p]) / 100, c = sum(set, p => sum(P, k => clout[k] * S.support[p][k])), ap = sum(R.GROUPS, x => g.approval[x.id] * g.clout[x.id]), pairs = set.flatMap(a => set.filter(b => b !== a).map(b => sum(R.LAWS, l => { const x = S.parties[a].stance[l.id], y = S.parties[b].stance[l.id]; return x && y ? 1 - Math.abs(x.step - y.step) : 0; }) / 5)), agree = pairs.length ? clip(.5 + .5 * sum(pairs, x => x) / pairs.length, 0, 1) : 1, big = ids().reduce((m, p) => S.seats[p] > S.seats[m] ? p : m);
      const parts = [{ icon: 'seat', points: 40 * Math.min(1, seats / .5) }, { icon: 'horn', points: 15 * Math.min(1, c / .5) }, { icon: 'shake', points: 25 * agree }, { icon: 'heart', points: 20 * clip((ap - 30) / 40, 0, 1) }, { icon: 'cup', points: set.includes(big) ? 0 : -5 }, { icon: 'people', points: -6 * set.filter(p => seats - S.seats[p] / 100 >= .5).length }, { icon: 'chest', points: -Math.min(12, Math.max(0, -S.coins) / 40) }];
      return { trust: sum(parts, p => p.points), parts, opens: opens(S, set) };
    },
    form(S, set) { if (S.gov.length) { S.trust -= R.LAWTUNE.rebuild; S.govWait = 12; } S.gov = set; if (S.bill && !opens(S, set).some(x => x.law === S.bill.law && x.to === S.bill.to)) S.bill = null; },
  };
  R.laws = {
    open: S => opens(S, S.gov),
    why(S, l, to) { return S.bill ? 'busy' : !this.open(S).some(x => x.law === l && x.to === to) ? 'shut' : null; },
    odds(S, l, to) { let f = 0, a = 0; for (const p of ids()) { const s = stance(S, p, l, to), w = S.seats[p] * (S.gov.includes(p) ? 2 : 1); if (s > 0) f += w; else if (s < 0) a += w; } const d = diff(S, l, to, 'like'), sf = sum(P, k => clout[k] * Math.max(0, d[k])), sa = sum(P, k => clout[k] * Math.max(0, -d[k])); return clip(.6 * f / (f + a || 1) + .4 * sf / (sf + sa || 1), .02, .98); },
    preview(S, l, to) { const like = diff(S, l, to, 'like'), living = diff(S, l, to, 'living'), A = law(l).steps[S.law[l].at], B = law(l).steps[to]; return { odds: this.odds(S, l, to), months: Math.ceil(3 * R.LAWTUNE.reading / (.5 + S.trust / 100)), coins: -1.5 * (B.cost - A.cost) + 80 * (B.inc - A.inc), pops: Object.fromEntries(P.map(k => [k, { like: like[k], living: living[k] }])), parties: Object.fromEntries(ids().map(p => [p, Math.sign(stance(S, p, l, to))])), by: ids().filter(p => stance(S, p, l, to) > 0) }; },
    lay(S, l, to) { if (this.why(S, l, to)) return false; S.bill = { law: l, to, step: 0, p: 0, stuck: 0, odds: this.odds(S, l, to) }; return true; },
    // Test only: somebody stands up against the bill now
    stand(S) { const b = S.bill, against = l => R.GROUPS.map(g => { const d = diff(S, l.law, l.to, 'like'); return [weigh(g, k => d[k]), g.id]; }).sort((x, y) => x[0] - y[0]), foe = against(b)[0][1], x = moves(S).find(x => x.law !== b.law && against(x).find(y => y[1] === foe)[0] > 0); S.hearing = { group: foe, promise: x ? { law: x.law, to: x.to } : null }; },
    answer(S, a) { const T = R.LAWTUNE, b = S.bill; if (a === 'mend') { if (S.coins - T.mend < -200) return false; S.coins -= T.mend; } if (a === 'promise' && !S.hearing.promise) return false; if (a === 'force') S.trust -= T.force; b.p = 0; if (a === 'wait') { if (++b.stuck >= T.stuck) S.bill = null; } else if (++b.step === 3) { S.law[b.law] = { at: b.to, age: 0, times: 0 }; S.bill = null; R.gov.write(S); } S.hearing = null; },
  };
  R.houseS = (gov, seed) => {
    const S = { v: 4, seed: seed || 1, tax: 0, trust: 50, coins: 140, law: Object.fromEntries(R.LAWS.map(l => [l.id, { at: l.start, age: 0, times: 0 }])), bill: null, seats: Object.fromEntries(ids().map(p => [p, 20])), gov: gov || [], govWait: 0, hearing: null, fake: { mood: by([31, 52, 58, 71, 66, 40, 49, 44]) } };
    R.parties.start(S); R.gov.write(S); return S;
  };
})();
