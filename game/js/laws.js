var R = globalThis.R = globalThis.R || {};
// Laws: what is open, what a step would do, the bill on the table, its three readings, the hearing, and promises. Numbers live in R.LAWTUNE, the steps in R.LAWS (data/laws.js).
// S.law[id] = { at, age, times }; S.bill = { law, to, step, p, stuck, odds }: step = readings done, p = how far the next one is; S.hearing = { group, promise: { law, to } | null }; S.owed = [{ party, group, law, to, left, promise }]; S.guilt = trust lost by your own doing (missing = 0)
(() => {
const T = () => R.LAWTUNE, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.pops.KEYS;
const lawOf = id => R.LAWS.find(l => l.id === id), now = (S, l) => l.steps[S.law[l.id].at], fresh = (S, id) => 1 - T().fade * clamp((S.law[id].age - T().old) / (T().faded - T().old), 0, 1), // an old law is taken for granted: part of what it gives and takes is gone after `faded` months
  same = (x, law, to) => x.law === law && x.to === to;
const remember = (S, f) => { for (const a of S.areas) { for (const k of KEYS()) { const x = f(k); if (x) R.pops.remember(a, k, x); } a.mood = R.mood.of(a); } };
const trust = (S, x) => { S.trust = clamp(S.trust + x, T().trust.min, T().trust.max); };
// S.guilt: trust you threw away yourself, by forcing a law or breaking a promise. It fades as fast as trust glides, so trust + guilt is where you would stand without it: the help for low trust is only for those who would be low anyway
const blame = (S, x) => { const was = S.trust; trust(S, -x); S.guilt = (S.guilt || 0) + was - S.trust; }, fair = S => S.trust + (S.guilt || 0) < T().rally.from;
// How much of a reading a month brings: slower with less trust, a crawl below `low`
const saves = (S, x) => { const c = R.gov.thrift(S); return !!c && same(c, x.law, x.to); }; // the way back from a debt
const low = (S, x) => { if (S.trust >= T().rally.from) return false; if ((S.bill && S.bill.back && same(S.bill, x.law, x.to)) || R.gov.united(S, x)) return true; const b = R.gov.back(S); return (!!b && same(b, x.law, x.to)) || saves(S, x); }; // a way back
const pace = t => (0.5 + t / 100) * (t < T().trust.low ? T().crawl : 1) / T().reading;

// What a step means to each kind, for the card when it passes, falls or is dropped: { kind: { like, living } }
const news = (S, b) => { const l = lawOf(b.law), o = R.gov.feel(S, b.law, b.to); return Object.fromEntries(KEYS().map(k => [k, { like: o[k], living: l.steps[b.to].living[k] - now(S, l).living[k] * fresh(S, b.law) }])); };
// Who stands up: the group that loses most by it, by how loud it is. Null when no group would lose. It would settle for the law it wants most that no partner is against
function stand(S, b) {
  const c = R.gov.clout(S), loud = R.gov.groups(S).clout, [w, g] = R.GROUPS.map(g => [R.gov.heard(S, g, b, c) * loud[g.id], g]).sort((x, y) => x[0] - y[0])[0]; if (w >= 0) return null;
  const x = R.gov.moves(S).filter(x => x.law !== b.law && !S.owed.some(o => o.promise && o.law === x.law) && !S.gov.some(p => R.gov.stance(S, p, x.law, x.to) < 0)).map(x => [R.gov.heard(S, g, x, c), x]).filter(x => x[0] > T().wants).sort((x, y) => y[0] - x[0])[0];
  return { group: g.id, promise: x ? x[1] : null };
}
// The law once this passes: a new step, or the old one renewed and a bit dearer each time
const passed = (S, law, to) => ({ at: to, age: 0, times: S.law[law].at === to ? S.law[law].times + 1 : 0 });
const speed = (S, x, t) => t < T().rally.from && low(S, x) ? (0.5 + t / 100) * T().rally.pace / T().reading : pace(t); // no crawl for the way back
// One reading is won; the third makes it law
function through(S, ev) {
  const b = S.bill, back = low(S, b), change = news(S, b); b.p = 0; if (back && b.step < 2 && fair(S)) trust(S, T().rally.read); if (++b.step < 3) return ev.push({ type: 'law-read', area: null, law: b.law });
  const o = R.gov.feel(S, b.law, b.to), glad = S.gov.filter(p => (S.programme[p] || []).includes(b.law) && R.gov.step(S, p, b.law) === b.to); S.law[b.law] = passed(S, b.law, b.to); R.gov.tell(S, 'laws', { law: b.law, to: b.to, y: S.year, m: S.month }); S.bill = null; remember(S, k => o[k] * T().glad * (o[k] < 0 ? T().sore : 1)); S.net = R.budget.net(S);
  ev.push({ type: 'law-pass', area: null, law: b.law, to: b.to, passed: true, pops: change }); if (back && fair(S)) trust(S, T().rally.pass); for (const p in S.since) delete S.since[p][b.law]; R.gov.write(S, false); // what is done gives way at once
  S.owed = S.owed.filter(x => { if (!x.promise) return !glad.includes(x.party); const yes = same(x, b.law, b.to); if (yes) { trust(S, T().kept * (fair(S) ? T().rally.kept : 1)); ev.push({ type: 'promise-kept', area: null, law: x.law, group: x.group }); } return !yes; });
}

R.laws = {
  open: S => R.gov.opens(S, S.gov), // [{ law, to, by: [party] }]
  // 'over', 'shut' (nobody in the government asks for it), 'busy' (another bill), 'trust' (below `lost` only what all partners want, or what you promised), 'coins' (not enough for its price, or past the bank's line), or null
  why(S, law, to) {
    if (S.over) return 'over'; if (!this.open(S).some(x => same(x, law, to))) return 'shut'; if (S.bill) return 'busy';
    if (S.trust < T().trust.lost && !S.owed.some(o => o.promise && same(o, law, to)) && !low(S, { law, to })) return 'trust';
    if (low(S, { law, to })) return null; // always one thing you can do, also when the bank says no
    const price = this.price(S, law, to); return (price && S.coins < price) || (S.coins < R.TUNE.credit && this.coins(S, law, to) < 0) ? 'coins' : null;
  },
  // Seats for and against (a governing one counts double) and clout for and against -> 0..1: the chance that a reading goes through without a hearing
  odds(S, law, to) {
    const t = T(), c = R.gov.clout(S), o = R.gov.feel(S, law, to); let f = 0, a = 0;
    for (const p of R.parties.ids(S)) { const s = R.gov.stance(S, p, law, to), w = S.seats[p] * (S.gov.includes(p) ? t.own : 1); if (s > 0) f += w; else if (s < 0) a += w; }
    const sf = sum(KEYS(), k => c[k] * Math.max(0, o[k])), sa = sum(KEYS(), k => c[k] * Math.max(0, -o[k])), folk = sf / (sf + sa || 1);
    return clamp((t.seats * (f + a ? f / (f + a) : folk) /* every party silent: the people decide, silence is not a no */ + t.clout * folk + (S.move && same(S.move, law, to) ? t.street : 0)) * (S.trust < t.trust.low ? t.doubt : 1) + R.hands.odds(S, o, c), 0.02, 0.98);
  },
  // Once, when it is laid: some months of what a new law will cost. Renewing is free, and so is the way back from low trust; if you got there by your own doing it costs what you have, at most its price
  price(S, law, to) {
    if (S.law[law].at === to) return 0; const back = low(S, { law, to }); if (back && fair(S)) return 0;
    const full = Math.round(T().start * Math.max(0, -this.coins(S, law, to))); return back ? Math.min(full, Math.max(0, Math.floor(S.coins))) : full;
  },
  coins(S, law, to) { return R.budget.net({ ...S, law: { ...S.law, [law]: passed(S, law, to) } }) - R.budget.net(S); }, // a month, today
  // Months until it is law when no reading is lost: trust moves on its way there
  months(S, law, to) { const w = R.gov.worth(S, S.gov).trust; let t = S.trust, m = 0; for (let i = 0; i < 3; i++) for (let p = 0; p < 1; m++) { p += law ? speed(S, { law, to }, t) : pace(t); t += (w - t) * T().trust.glide; } return m; },
  // Everything about a step before it is taken. like: -8..8, living: points in the long run
  preview(S, law, to) {
    const l = lawOf(law), like = R.gov.feel(S, law, to), side = p => Math.sign(R.gov.stance(S, p, law, to)), ids = R.parties.ids(S);
    return { odds: this.odds(S, law, to), months: this.months(S, law, to), price: this.price(S, law, to), coins: this.coins(S, law, to), pops: news(S, { law, to }),
      parties: Object.fromEntries(ids.map(p => [p, side(p)])), by: ids.filter(p => (S.programme[p] || []).includes(law) && R.gov.step(S, p, law) === to) }; // by: who asks for it now, in the government or not
  },
  // On the table -> { events }, or false when it can't be (ask why)
  lay(S, law, to) {
    if (this.why(S, law, to)) return false; S.coins -= this.price(S, law, to);
    S.bill = { law, to, back: low(S, { law, to }) || saves(S, { law, to }), step: 0, p: 0, stuck: 0, odds: this.odds(S, law, to) }; S.quiet = 0; return { events: [{ type: 'law-lay', area: null, law, to }] };
  },
  // The answer to a hearing: 'mend', 'promise', 'force' or 'wait' -> { events }, or false when it can't be done
  answer(S, how) {
    const t = T(), b = S.bill, h = S.hearing, ev = [], mend = h ? R.hands.mend(S, h.group) : 0; if (!b || !h || !['mend', 'promise', 'force', 'wait'].includes(how) || (how === 'mend' && S.coins - mend < R.TUNE.credit) || (how === 'promise' && !h.promise)) return false;
    S.hearing = null; S.quiet = 0;
    if (how === 'mend') S.coins -= mend;
    if (how === 'promise') { S.owed.push({ party: null, group: h.group, ...h.promise, left: t.promise, promise: true }); ev.push({ type: 'promise', area: null, law: h.promise.law, group: h.group }); }
    if (how === 'force') { const o = R.gov.feel(S, b.law, b.to); blame(S, t.force); remember(S, k => Math.min(0, o[k]) * t.forced); }
    if (how !== 'wait') through(S, ev); else { b.p = 0; if (++b.stuck >= t.stuck) { S.bill = null; ev.push({ type: 'law-fell', area: null, law: b.law, to: b.to, passed: false, pops: news(S, b) }); } }
    return { events: ev };
  },
  living(S, k) { let s = 0; for (const l of R.LAWS) s += now(S, l).living[k] * fresh(S, l.id); return s; }, // what all laws give or take, in points of living
  sum(S, what) { let s = 0; for (const l of R.LAWS) s += now(S, l)[what] * (what === 'cost' && now(S, l).cost > 0 ? 1 + T().dearer * S.law[l.id].times : 1); return s; },     // what: 'cost', 'grow' or 'inc'
  // One month. Nothing moves while a hearing waits for its answer. -> events
  tick(S) {
    const t = T(), ev = []; for (const id in S.law) S.law[id].age++; if (S.guilt) S.guilt = S.guilt < 0.1 ? 0 : S.guilt * (1 - t.trust.glide);
    const mine = o => !o.promise && S.bill && (S.programme[o.party] || []).includes(S.bill.law) && R.gov.step(S, o.party, S.bill.law) === S.bill.to; // while its law is on the table a partner waits
    for (const o of S.owed) if (!o.promise && !mine(o) && o.left === t.warn + 1) ev.push({ type: 'gov-warn', area: null, party: o.party, law: o.law, to: o.to, left: t.warn });
    for (const o of S.owed) if (!mine(o) && --o.left <= 0 && o.promise) {
      ev.push({ type: 'promise-broken', area: null, law: o.law, group: o.group }); blame(S, t.broken);
      if (lawOf(o.law).steps[o.to] && S.law[o.law].at !== o.to) { const f = R.gov.feel(S, o.law, o.to); remember(S, k => -Math.max(0, f[k]) * t.brokenMood); }
    }
    for (const o of S.owed) if (o.left <= 0 && !o.promise && S.gov.includes(o.party)) { S.gov = S.gov.filter(p => p !== o.party); S.govWait = 0; ev.push({ type: 'gov-walk', area: null, party: o.party, law: o.law, to: o.to, seats: S.seats[o.party], held: sum(S.gov, p => S.seats[p]) >= R.VOTETUNE.seats / 2 }); } // it waited long enough; you may form anew at once
    S.owed = S.owed.filter(o => o.left > 0);
    const b = S.bill; if (!b || S.hearing) return ev;
    if (!this.open(S).some(x => same(x, b.law, b.to))) { S.bill = null; ev.push({ type: 'law-dropped', area: null, law: b.law, to: b.to, passed: false, pops: news(S, b) }); return ev; }
    b.odds = this.odds(S, b.law, b.to); if ((b.p += speed(S, b, S.trust)) < 1 || (R.vote && R.vote.due(S))) return ev; // no reading in the month of a campaign or an election
    const lost = R.luck(S) >= b.odds; if (lost) S.hearing = stand(S, b);
    if (S.hearing) { b.p = 1; if (!low(S, b)) trust(S, -t.stood); ev.push({ type: 'hearing', area: null, law: b.law, group: S.hearing.group }); } else through(S, ev);
    return ev;
  },
};
})();
