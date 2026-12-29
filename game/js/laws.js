var R = globalThis.R = globalThis.R || {};
// Laws: what is open, what a step would do, the bill on the table, its three readings, the hearing, and promises. Numbers live in R.LAWTUNE, the steps in R.LAWS (data/laws.js).
// S.law[id] = { at, age, times }; S.bill = { law, to, step, p, stuck, odds }: step = readings done, p = how far the next one is; S.hearing = { group, promise: { law, to } | null }; S.owed = [{ party, group, law, to, left, promise }]
(() => {
const T = () => R.LAWTUNE, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.pops.KEYS;
const lawOf = id => R.LAWS.find(l => l.id === id), now = (S, l) => l.steps[S.law[l.id].at], fresh = (S, id) => 1 - T().fade * clamp((S.law[id].age - T().old) / (T().faded - T().old), 0, 1), // an old law is taken for granted: part of what it gives and takes is gone after `faded` months
  same = (x, law, to) => x.law === law && x.to === to;
const remember = (S, f) => { for (const a of S.areas) { for (const k of KEYS()) { const x = f(k); if (x) R.pops.remember(a, k, x); } a.mood = R.mood.of(a); } };
const trust = (S, x) => { S.trust = clamp(S.trust + x, T().trust.min, T().trust.max); };
// How much of a reading a month brings: slower with less trust, a crawl below `low`
const pace = t => (0.5 + t / 100) * (t < T().trust.low ? T().crawl : 1) / T().reading;

// Who stands up: the group that loses most by it, by how loud it is. Null when no group would lose. It would settle for the law it wants most that no partner is against
function stand(S, b) {
  const c = R.gov.clout(S), loud = R.gov.groups(S).clout, [w, g] = R.GROUPS.map(g => [R.gov.heard(S, g, b, c) * loud[g.id], g]).sort((x, y) => x[0] - y[0])[0]; if (w >= 0) return null;
  const x = R.gov.moves(S).filter(x => x.law !== b.law && !S.owed.some(o => o.law === x.law) && !S.gov.some(p => R.gov.stance(S, p, x.law, x.to) < 0)).map(x => [R.gov.heard(S, g, x, c), x]).filter(x => x[0] > T().wants).sort((x, y) => y[0] - x[0])[0];
  return { group: g.id, promise: x ? x[1] : null };
}
// The law once this passes: a new step, or the old one renewed and a bit dearer each time
const passed = (S, law, to) => ({ at: to, age: 0, times: S.law[law].at === to ? S.law[law].times + 1 : 0 });
// One reading is won; the third makes it law
function through(S, ev) {
  const b = S.bill; b.p = 0; if (++b.step < 3) return ev.push({ type: 'law-read', area: null, law: b.law });
  const o = R.gov.feel(S, b.law, b.to); S.law[b.law] = passed(S, b.law, b.to); S.bill = null; remember(S, k => o[k] * T().glad); S.net = R.budget.net(S);
  ev.push({ type: 'law-pass', area: null, law: b.law, to: b.to }); for (const p in S.since) delete S.since[p][b.law]; R.gov.write(S, false); // what is done gives way at once
  S.owed = S.owed.filter(x => { const yes = same(x, b.law, b.to); if (yes && x.promise) { trust(S, T().kept); ev.push({ type: 'promise-kept', area: null, law: x.law, group: x.group }); } return !yes; });
}

R.laws = {
  open: S => S.gov.length ? R.gov.opens(S, S.gov) : [], // [{ law, to, by: [party] }]
  // 'over', 'shut' (nobody in the government asks for it), 'busy' (another bill), 'trust' (below `lost` only what all partners want, or what you promised), 'coins' (past the bank's line), or null
  why(S, law, to) {
    if (S.over) return 'over'; if (!this.open(S).some(x => same(x, law, to))) return 'shut'; if (S.bill) return 'busy';
    if (S.trust < T().trust.lost && !S.owed.some(o => o.promise && same(o, law, to)) && !S.gov.every(p => R.gov.stance(S, p, law, to) > 0)) return 'trust';
    return S.coins < R.TUNE.credit && this.coins(S, law, to) < 0 ? 'coins' : null;
  },
  // Seats for and against (a governing one counts double) and clout for and against -> 0..1: the chance that a reading goes through without a hearing
  odds(S, law, to) {
    const t = T(), c = R.gov.clout(S), o = R.gov.feel(S, law, to); let f = 0, a = 0;
    for (const p of R.parties.ids(S)) { const s = R.gov.stance(S, p, law, to), w = S.seats[p] * (S.gov.includes(p) ? t.own : 1); if (s > 0) f += w; else if (s < 0) a += w; }
    const sf = sum(KEYS(), k => c[k] * Math.max(0, o[k])), sa = sum(KEYS(), k => c[k] * Math.max(0, -o[k]));
    return clamp((t.seats * f / (f + a || 1) + t.clout * sf / (sf + sa || 1) + (S.move && same(S.move, law, to) ? t.street : 0)) * (S.trust < t.trust.low ? t.doubt : 1), 0.02, 0.98);
  },
  coins(S, law, to) { return R.budget.net({ ...S, law: { ...S.law, [law]: passed(S, law, to) } }) - R.budget.net(S); }, // a month, today
  // Months until it is law when no reading is lost: trust moves on its way there
  months(S) { const w = R.gov.worth(S, S.gov).trust; let t = S.trust, m = 0; for (let i = 0; i < 3; i++) for (let p = 0; p < 1; m++) { p += pace(t); t += (w - t) * T().trust.glide; } return m; },
  // Everything about a step before it is taken. like: -8..8, living: points in the long run
  preview(S, law, to) {
    const l = lawOf(law), like = R.gov.feel(S, law, to), side = p => Math.sign(R.gov.stance(S, p, law, to)), ids = R.parties.ids(S);
    return { odds: this.odds(S, law, to), months: this.months(S), coins: this.coins(S, law, to), pops: Object.fromEntries(KEYS().map(k => [k, { like: like[k], living: l.steps[to].living[k] - now(S, l).living[k] * fresh(S, law) }])),
      parties: Object.fromEntries(ids.map(p => [p, side(p)])), by: ids.filter(p => (S.programme[p] || []).includes(law) && R.gov.step(S, p, law) === to) }; // by: who asks for it now, in the government or not
  },
  // On the table -> { events }, or false when it can't be (ask why)
  lay(S, law, to) {
    if (this.why(S, law, to)) return false;
    S.bill = { law, to, step: 0, p: 0, stuck: 0, odds: this.odds(S, law, to) }; S.quiet = 0; return { events: [{ type: 'law-lay', area: null, law, to }] };
  },
  // The answer to a hearing: 'mend', 'promise', 'force' or 'wait' -> { events }, or false when it can't be done
  answer(S, how) {
    const t = T(), b = S.bill, h = S.hearing, ev = []; if (!b || !h || !['mend', 'promise', 'force', 'wait'].includes(how) || (how === 'mend' && S.coins - t.mend < R.TUNE.credit) || (how === 'promise' && !h.promise)) return false;
    S.hearing = null; S.quiet = 0;
    if (how === 'mend') S.coins -= t.mend;
    if (how === 'promise') { S.owed.push({ party: null, group: h.group, ...h.promise, left: t.promise, promise: true }); ev.push({ type: 'promise', area: null, law: h.promise.law, group: h.group }); }
    if (how === 'force') { const o = R.gov.feel(S, b.law, b.to); trust(S, -t.force); remember(S, k => Math.min(0, o[k]) * t.forced); }
    if (how !== 'wait') through(S, ev); else { b.p = 0; if (++b.stuck >= t.stuck) { S.bill = null; ev.push({ type: 'law-fell', area: null, law: b.law }); } }
    return { events: ev };
  },
  living(S, k) { let s = 0; for (const l of R.LAWS) s += now(S, l).living[k] * fresh(S, l.id); return s; }, // what all laws give or take, in points of living
  sum(S, what) { let s = 0; for (const l of R.LAWS) s += now(S, l)[what] * (what === 'cost' && now(S, l).cost > 0 ? 1 + T().dearer * S.law[l.id].times : 1); return s; },     // what: 'cost', 'grow' or 'inc'
  // One month. Nothing moves while a hearing waits for its answer. -> events
  tick(S) {
    const t = T(), ev = []; for (const id in S.law) S.law[id].age++;
    for (const o of S.owed) if (--o.left <= 0 && o.promise) {
      ev.push({ type: 'promise-broken', area: null, law: o.law, group: o.group }); trust(S, -t.broken);
      if (lawOf(o.law).steps[o.to] && S.law[o.law].at !== o.to) { const f = R.gov.feel(S, o.law, o.to); remember(S, k => -Math.max(0, f[k]) * t.brokenMood); }
    }
    S.owed = S.owed.filter(o => o.left > 0);
    const b = S.bill; if (!b || S.hearing) return ev;
    if (!this.open(S).some(x => same(x, b.law, b.to))) { S.bill = null; ev.push({ type: 'law-dropped', area: null, law: b.law }); return ev; }
    b.odds = this.odds(S, b.law, b.to); if ((b.p += pace(S.trust)) < 1) return ev;
    const lost = R.luck(S) >= b.odds; if (lost) S.hearing = stand(S, b);
    if (S.hearing) { b.p = 1; ev.push({ type: 'hearing', area: null, law: b.law, group: S.hearing.group }); } else through(S, ev);
    return ev;
  },
};
})();
