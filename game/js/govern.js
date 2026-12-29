var R = globalThis.R = globalThis.R || {};
// Groups, programmes, the government and its trust. Every number is in R.LAWTUNE. S.move (the street, movement.js) may be missing.
(() => {
const T = () => R.LAWTUNE, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.pops.KEYS;
const lawOf = id => R.LAWS.find(l => l.id === id), ids = S => R.parties.ids(S);
// What a step means to each kind, against the law as it stands -> { kind: points }
// The same step again is renewing an old law: friends and foes feel half of what it was against the start
const feel = (S, law, to) => { const l = lawOf(law), at = S.law[law].at, a = l.steps[to === at ? l.start : at].like, b = l.steps[to].like, f = to === at ? T().noise : 1; return Object.fromEntries(KEYS().map(k => [k, f * (b[k] - a[k])])); };
const worn = (S, law) => S.law[law].at !== lawOf(law).start && S.law[law].age > T().old; // taken for granted: it may be renewed
const moves = S => R.LAWS.flatMap(l => [-1, 0, 1].map(d => ({ law: l.id, to: S.law[l.id].at + d })).filter(x => l.steps[x.to] && (x.to !== S.law[l.id].at || worn(S, l.id))));
// Each kind's part of all clout, 0..1: how many, times how loudly they are heard
function clout(S) { const c = Object.fromEntries(KEYS().map(k => [k, sum(S.areas, a => a.pops[k].n) * T().power[k]])), t = sum(Object.values(c)); for (const k in c) c[k] /= t; return c; }
const ofGroup = (g, c, f) => sum(Object.keys(g.of), k => g.of[k] * c[k] * f(k));
const heard = (S, g, x, c = clout(S)) => { const o = feel(S, x.law, x.to); return ofGroup(g, c, k => o[k]) / ofGroup(g, c, () => 1); }; // how a group likes a step
// Where a party stands on a step: closer to what it wanted (+) or further off (-), its main things double. No stance: 0
// What its voters ask for (S.parties[p].ask) it stands behind, as a small thing; it is never against anything it has no proven stance on
const asked = (S, p, law) => { const q = S.parties[p]; return !q.stance[law] && q.ask && q.ask[law] || null; };
const stance = (S, p, law, to) => { const w = S.parties[p].stance[law]; return !w ? (asked(S, p, law) && step(S, p, law) === to ? 1 : 0) : to === S.law[law].at ? (w.step === to ? T().noise * w.how : 0) : w.how * (Math.abs(S.law[law].at - w.step) - Math.abs(to - w.step)); };
// The next step towards what it wanted; when it is there, the same one again once the law is old; else null, as when it is silent
const step = (S, p, law) => { const w = S.parties[p].stance[law] || asked(S, p, law), at = S.law[law].at; return !w || (w.step === at && !worn(S, law)) ? null : at + Math.sign(w.step - at); };

// Programmes: the laws its voters want most now, of those it has a stance on. Nobody takes what another already pulls the same way, if there is another.
// The smallest party writes first; equal ones by who they are, never by where they stand in a list. anew = before an election; else what is done is replaced, and so is what got nowhere for `patience` months: that rests as long, unless there is nothing else
function write(S, anew) {
  const c = clout(S), had = S.programme || {}, all = ids(S), m = S.year * 12 + S.month, wait = T().patience, since = S.since = !anew && S.since || Object.fromEntries(all.map(p => [p, {}])); // since: when a party took up a law
  const stale = (p, l) => m - (since[p][l] ??= m) >= wait && !(S.bill && S.bill.law === l), rests = (p, l) => m - since[p][l] < 2 * wait ? 1 : 0, key = p => sum(KEYS(), (k, i) => S.parties[p].lean[k] * c[k] * (1 + KEYS().indexOf(k)));
  if (anew) for (const p of all) if (S.parties[p].ask) S.parties[p].ask = {};
  S.programme = Object.fromEntries(all.map(p => [p, anew ? [] : (had[p] || []).filter(l => step(S, p, l) !== null && !stale(p, l))]));
  const order = all.slice().sort((x, y) => S.seats[x] - S.seats[y] || key(x) - key(y)); for (const p of order) while (S.programme[p].length < T().topics) {
    const best = R.LAWS.map(l => l.id).filter(l => !S.programme[p].includes(l) && step(S, p, l) !== null).map(l => {
      const to = step(S, p, l), o = feel(S, l, to), w = sum(KEYS(), k => S.support[p][k] * c[k]), taken = all.some(q => q !== p && S.programme[q].includes(l) && step(S, q, l) === to);
      return [stance(S, p, l, to) + sum(KEYS(), k => o[k] * S.support[p][k] * c[k]) / w - (taken ? 4 : 0), l, rests(p, l)]; }).sort((a, b) => a[2] - b[2] || b[0] - a[0])[0];
    if (!best) break; S.programme[p].push(best[1]); since[p][best[1]] = m;
  }
  wishes(S, order.filter(p => S.parties[p].ask), c, (p, l) => { S.programme[p].push(l); since[p][l] = m; }, rests);
}
// Room in the programme of a real party with fewer than two proven stances: what its voters here want most and nobody else carries. One each in turn, so that the last one gets something too
function wishes(S, order, c, take, rests) {
  for (const p of order) for (const l in S.parties[p].ask) if (!S.programme[p].includes(l)) delete S.parties[p].ask[l];
  for (let i = 0; i < T().topics; i++) for (const p of order) {
    const q = S.parties[p]; if (S.programme[p].length > i || Object.values(q.stance).filter(Boolean).length >= 2) continue;
    const best = moves(S).filter(x => !q.stance[x.law] && !ids(S).some(o => S.programme[o].includes(x.law))).map(x => { const o = feel(S, x.law, x.to), by = KEYS().map(k => [o[k] * S.support[p][k] * c[k], k]); return [sum(by, b => b[0]), x, by.sort((a, b) => b[0] - a[0])[0][1], rests(p, x.law)]; }).filter(x => x[0] > 0).sort((a, b) => a[3] - b[3] || b[0] - a[0])[0];
    if (best) { q.ask[best[1].law] = { step: best[1].to, pop: best[2] }; take(p, best[1].law); }
  }
}
// The whole government wants it. A real party with no proven stance on the law doesn't stand in the way, as long as somebody wants it
const united = (S, x, set = S.gov) => { const want = set.map(p => stance(S, p, x.law, x.to)); return want.some(w => w > 0) && want.every((w, i) => w > 0 || w === 0 && !!S.parties[set[i]].ask && !S.parties[set[i]].stance[x.law]); };
// Every step there is, the one the people want most first
const wanted = S => { const c = clout(S); return moves(S).map(x => { const o = feel(S, x.law, x.to); return [sum(KEYS(), k => o[k] * c[k]), x]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
// The way back from low trust: the step people want most of those the whole government wants; else that no partner is against; else of all. So there always is one
const back = (S, set = S.gov) => { const l = wanted(S); return l.find(x => united(S, x, set)) || l.find(x => !set.some(p => stance(S, p, x.law, x.to) < 0)) || l[0] || null; };
// Past the bank's line: the step that saves most, of those no partner is against if there is one. So a debt can always be climbed out of
const thrift = (S, set = S.gov) => {
  if (S.coins >= R.TUNE.credit) return null; const L = R.laws, unit = R.budget.lawUnit(S), cost = L.sum(S, 'cost'), inc = L.sum(S, 'inc'), all = R.budget.income(S) / (1 + inc); // the same as laws.coins, but quick
  const l = moves(S).filter(x => x.to !== S.law[x.law].at).map(x => { const N = { law: { ...S.law, [x.law]: { at: x.to, age: 0, times: 0 } } }; return [(cost - L.sum(N, 'cost')) * unit + (L.sum(N, 'inc') - inc) * all, x]; }).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  return l.find(x => !set.some(p => stance(S, p, x.law, x.to) < 0)) || l[0] || null;
};
// What a government of these parties may lay on the table: its programmes, what you promised (if no partner is against it), what the street demands.
// Without a government: the three steps the people want most. Never nothing: else the step the loudest group wants that no partner opposes. -> [{ law, to, by:[party] }]
function opens(S, set) {
  const all = moves(S), out = [], add = (law, to, p) => { const x = out.find(x => x.law === law && x.to === to); if (x) { if (p && !x.by.includes(p)) x.by.push(p); } else if (all.some(y => y.law === law && y.to === to)) out.push({ law, to, by: p ? [p] : [] }); }, against = x => set.some(p => stance(S, p, x.law, x.to) < 0);
  for (const p of set) for (const l of S.programme[p] || []) add(l, step(S, p, l), p);
  if (S.move) add(S.move.law, S.move.to); for (const o of S.owed || []) if (o.promise && !against(o)) add(o.law, o.to);
  if (S.bill && S.bill.back) add(S.bill.law, S.bill.to); // it was the way back when it was laid: it stays, also when trust has risen or a partner has gone
  if (!set.length) for (const x of wanted(S).slice(0, 3)) add(x.law, x.to);
  if (S.trust < T().rally.from) { const x = back(S, set); if (x) add(x.law, x.to); }
  { const x = thrift(S, set); if (x) add(x.law, x.to); }
  if (out.length || !all.length) return out;
  const c = clout(S), g = R.GROUPS.map(g => [ofGroup(g, c, () => 1), g]).sort((a, b) => b[0] - a[0])[0][1], l = all.map(x => [heard(S, g, x, c), x]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  add((l.find(x => !against(x)) || l[0]).law, (l.find(x => !against(x)) || l[0]).to); return out;
}
// Each partner expects one law of its programme within `partner` months; a law it asked for starts the wait anew. A silent one asks for nothing
function expect(S) {
  S.owed = (S.owed || []).filter(o => o.promise || S.gov.includes(o.party));
  for (const p of S.gov) { const l = (S.programme[p] || []).find(l => step(S, p, l) !== null); let o = S.owed.find(o => o.party === p); if (!l) { S.owed = S.owed.filter(x => x !== o); continue; }
    if (!o) S.owed.push(o = { party: p, group: null, law: l, to: 0, left: T().partner, promise: false }); if (!S.programme[p].includes(o.law) || step(S, p, o.law) === null) o.law = l; o.to = step(S, p, o.law); }
}
// How close the partners' stances are, 0..1; main things weigh more. null: nothing to compare, one party alone or all of them silent. That is worth `alone`: silence is no quarrel
function agree(S, set) {
  let s = 0, n = 0; set.forEach((a, i) => set.slice(i + 1).forEach(b => { for (const l of R.LAWS) { const x = S.parties[a].stance[l.id], y = S.parties[b].stance[l.id]; if (x && y) { const w = x.how * y.how; s += w * (1 - Math.abs(x.step - y.step) / 2); n += w; } } }));
  return n ? s / n : null;
}
const moods = S => Object.fromEntries(KEYS().map(k => [k, R.pops.average(S, k, a => R.pops.mood(a, k))]));
function groups(S) {
  const c = clout(S), m = Object.fromEntries(KEYS().map(k => [k, R.pops.average(S, k, a => R.hands.felt(a, k))])), by = f => Object.fromEntries(R.GROUPS.map(g => [g.id, f(g)]));
  return { clout: by(g => ofGroup(g, c, () => 1)), approval: by(g => ofGroup(g, c, k => m[k]) / ofGroup(g, c, () => 1)) };
}
// What trust would head for with these parties -> { trust, parts, opens }. The parts add up to the number
function worth(S, set) {
  if (!set.length) return { trust: T().trust.min, parts: [{ icon: 'seat', points: T().trust.min }], opens: [] };
  const t = T().trust, N = R.VOTETUNE.seats, s = sum(set, p => S.seats[p]) / N, c = clout(S), m = moods(S), loud = sum(set, p => sum(KEYS(), k => S.support[p][k] * c[k])), like = sum(KEYS(), k => c[k] * m[k]), top = Math.max(...ids(S).map(p => S.seats[p]));
  const one = agree(S, set), unity = one === null ? t.alone : t.agree * clamp((one - t.agreeFrom) / (1 - t.agreeFrom), 0, 1), parts = [{ icon: 'seat', points: t.seats * Math.min(1, s / 0.5) }, { icon: 'horn', points: t.clout * Math.min(1, loud / 0.5) }, { icon: 'shake', points: unity }, { icon: 'heart', points: like < t.from ? -Math.min(t.sourMax, (t.from - like) * t.sour) : t.approval * Math.min(1, (like - t.from) / t.span) },
    { icon: 'cup', points: set.some(p => S.seats[p] === top) ? 0 : -t.big }, { icon: 'people', points: -t.spare * set.filter(p => s - S.seats[p] / N >= 0.5).length }, { icon: 'chest', points: -Math.min(t.debtMax, Math.max(0, -S.coins) / t.debtPer) }];
  const raw = sum(parts, p => p.points), trust = clamp(raw, t.min, t.max); if (trust !== raw) parts.reduce((a, b) => Math.abs(b.points) > Math.abs(a.points) ? b : a).points += trust - raw; // past the ends the biggest part gives way
  return { trust, parts, opens: opens(S, set) };
}

R.gov = {
  feel, moves, worn, united, wanted, back, thrift, expect,
  waits: S => (S.owed || []).filter(o => !o.promise).map(o => ({ party: o.party, law: o.law, to: o.to, left: o.left, warned: o.left <= T().warn })).sort((a, b) => a.left - b.left), // what each partner waits for, the most impatient first
  // The people behind a law in a party's programme that isn't its own opinion -> the kind, or null
  asker: (S, p, law) => { const x = asked(S, p, law); return x ? x.pop : null; },
  // The tale of the reign, for the last page: S.tale = { laws: [{ law, to, y, m }], votes: [{ y, seats, held }], first: { party: seats } }. A reign from Build 18 has none of the start, so no `first`
  tell(S, what, x) { const t = S.tale = S.tale || { laws: [], votes: [] }; t[what].push(x); },
  clout, heard, stance, step, write, opens, agree, groups, worth,
  // Before the first month, after R.pops.start. laws.js may set S.law itself first
  start(S) { S.trust = T().trust.start; S.law = S.law || Object.fromEntries(R.LAWS.map(l => [l.id, { at: l.start, age: 0, times: 0 }])); S.bill = null; S.hearing = null; S.gov = []; S.govWait = 0; R.parties.start(S); },
  // why: 'none' (nobody), 'same', 'wait' (once a year), or null
  why(S, set) { return !set.length || set.some(p => !ids(S).includes(p)) ? 'none' : set.length === S.gov.length && set.every(p => S.gov.includes(p)) ? 'same' : S.govWait > 0 ? 'wait' : null; },
  // The first government is free. A bill the new one doesn't want is dropped
  form(S, set) {
    const why = this.why(S, set), ev = []; if (why) return { ok: false, why, events: ev };
    if (S.gov.length) { if (S.trust >= T().trust.lost) S.trust -= T().rebuild; /* below that a new start is free */ S.govWait = T().rest; } S.gov = [...new Set(set)]; expect(S); ev.push({ type: 'gov-new', area: null }); S.opened = null;
    if (S.bill && !opens(S, S.gov).some(x => x.law === S.bill.law && x.to === S.bill.to)) { ev.push({ type: 'law-dropped', area: null, law: S.bill.law, to: S.bill.to, passed: false, pops: R.laws.preview(S, S.bill.law, S.bill.to).pops }); S.bill = null; S.hearing = null; }
    return { ok: true, why: null, events: ev };
  },
  // A month: trust glides towards what the government is worth; in January what is done gives way. -> events trust-low, trust-lost, trust-back
  tick(S) {
    const t = T().trust, was = S.trust, ev = []; expect(S); if (S.govWait) S.govWait--; if (S.month === 1) { R.parties.january(S); write(S, false); }
    S.trust = clamp(was + (worth(S, S.gov).trust - was) * t.glide, t.min, t.max);
    const say = type => ev.push({ type, area: null }); if (was >= t.lost && S.trust < t.lost) say('trust-lost'); else if (was >= t.low && S.trust < t.low) say('trust-low'); else if (was < t.low && S.trust >= t.low) say('trust-back');
    return ev;
  },
};
})();
