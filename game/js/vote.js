var R = globalThis.R = globalThis.R || {};
// Elections: tours, the pledge and the count. Every kind in every landskap votes. Numbers live in R.VOTETUNE.
// The bigger a party has grown since the first month, the harder it is to win one more (`home`), for every party alike. So nobody swallows Parliament, and losing is never made easier or harder.
// S.nextVote = the month of the next one; S.tour = { party: [area] } from the campaign to the vote; S.pledge = { law, to, like }; S.terms = elections in a row in the government;
// S.votes = { area: { party: share } }, S.votesWas = the ones before; a.pops[k].vote = { party: share }, what this kind here voted last. All may be missing before the first election.
(() => {
const T = () => R.VOTETUNE, sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.pops.KEYS, ids = S => R.parties.ids(S);
const now = S => S.year * 12 + S.month - 1, era = S => R.packs[S.pack].eras[S.era], begin = S => era(S).start.year * 12 + era(S).start.month - 1, next = S => S.nextVote ?? begin(S) + T().first; // every new reign has S.nextVote; one from Build 18 may lack it
// The election days of the pack -> [{ date, y, m, d, at, fact, proven }]: at = year * 12 + month - 1; d is null until the day is proven
const dates = S => (era(S).elections || []).map(e => { const [y, m, d] = e.date.split('-').map(Number), proven = R.isChecked(e.fact); return { date: e.date, y, m, d: proven ? d : null, at: y * 12 + m - 1, fact: e.fact, proven, seatsFact: e.seatsFact }; });
const after = (S, at) => { const l = dates(S), x = l.find(x => x.at > at + T().near); return x ? x.at : at + (l.length || at > begin(S) ? T().term : T().first); }; // the next one, at least `near` months on; after the last listed one the clock has stopped
const over = (l, w) => { const t = sum(Object.values(l)); return Object.fromEntries(Object.entries(l).map(([p, x]) => [p, x / t * (w ?? 1)])); };
const came = m => T().turnout + T().stirred * Math.min(1, Math.abs(m - 50) / T().stirredBy); // the part that votes: more, the gladder or angrier
const last = (S, a, k) => a.pops[k].vote || Object.fromEntries(ids(S).map(p => [p, S.support[p][k]])); // before the first election: how the kind leaned on day one

let grown = null; // while votes are counted: { party: how far its share of this very election is above that of the first month, 0..1 }
const first = (S, p) => { const f = R.parties.first(S); return f ? f[p] / T().seats : 1 / ids(S).length; }; // a Build 18 reign began with equal parties
// The size that pulls and the votes it leaves must be the same number: found by going round until they are
function settle(S) {
  const s = Object.fromEntries(ids(S).map(p => [p, S.seats[p] / T().seats]));
  for (let i = 0, off = 1; i < 60 && off > 1e-4; i++) {
    grown = Object.fromEntries(ids(S).map(p => [p, Math.max(0, s[p] - first(S, p))])); const n = Object.fromEntries(ids(S).map(p => [p, 0]));
    for (const a of S.areas) { const x = poll(S, a, k => choose(S, a, k)).all; for (const p in n) n[p] += x[p]; }
    const to = over(n); off = 0; for (const p in s) { off = Math.max(off, Math.abs(to[p] - s[p])); s[p] += (to[p] - s[p]) * 0.3; }
  }
}
// How one kind in one landskap votes -> { party: share }
// without = one reason left out: 'mood', 'tired', 'pledge', 'law' (the programmes) or 'tour'
function choose(S, a, k, without) {
  const on = r => r === without ? 0 : 1, t = T(), m = R.hands.felt(a, k) - 50, all = ids(S), u = all.map(p => {
    const q = S.parties[p], own = S.gov.includes(p);
    return Math.log(Math.max(0.002, q.lean[k])) + q.bias + on('law') * t.law * sum(S.programme[p], l => { const to = R.gov.step(S, p, l); return to === null ? 0 : R.gov.feel(S, l, to)[k]; })
      + (own ? on('mood') * m / t.inGov - on('tired') * t.tired * ((S.terms || {})[p] || 0) + (S.pledge ? on('pledge') * t.pledge * S.pledge.like[k] : 0) : -on('mood') * m / t.outside) - t.home * grown[p] + (S.tour && S.tour[p].includes(a.id) ? on('tour') * t.tour : 0);
  }), top = Math.max(...u);
  return over(Object.fromEntries(all.map((p, i) => [p, Math.exp(u[i] - top)])));
}
// Adds up one landskap -> { all: { party: votes }, voted: the part of the grown-ups who came }
function poll(S, a, how) {
  const all = Object.fromEntries(ids(S).map(p => [p, 0])); let n = 0;
  for (const k of KEYS()) { const x = a.pops[k].n * came(R.hands.felt(a, k)), v = how(k); n += x; for (const p in all) all[p] += x * v[p]; }
  return { all, voted: n / R.pops.adults(a) };
}

// What each reason gave every party on this election day, kind by kind, in seats: { party: { 'kind reason': seats } }
const WHY = ['mood', 'tired', 'pledge', 'law', 'tour'];
function weigh(S, v) {
  const out = Object.fromEntries(ids(S).map(p => [p, {}])), n = {}; let all = 0; for (const a of S.areas) for (const k of KEYS()) { const x = a.pops[k].n * came(R.hands.felt(a, k)); n[a.id + k] = x; all += x; }
  for (const r of WHY) for (const a of S.areas) for (const k of KEYS()) { const w = choose(S, a, k, r); for (const p in out) out[p][k + ' ' + r] = (out[p][k + ' ' + r] || 0) + (v.get(a)[k][p] - w[p]) * n[a.id + k] / all * T().seats; }
  for (const p in out) for (const x in out[p]) out[p][x] = +out[p][x].toFixed(2); return out;
}
// The three that moved most for the government since the election before -> [{ kind, why, seats }], the biggest first; seats + or -
function moved(S, now, then) {
  const s = {}; for (const p of S.gov) for (const x in now[p]) s[x] = (s[x] || 0) + now[p][x] - ((then && then[p] || {})[x] || 0);
  return Object.entries(s).map(([x, seats]) => ({ kind: x.split(' ')[0], why: x.split(' ')[1], seats: +seats.toFixed(1) })).filter(x => Math.abs(x.seats) >= 0.1).sort((a, b) => Math.abs(b.seats) - Math.abs(a.seats)).slice(0, 3);
}
// One thing to do after it -> { do: 'form', set } | { do: 'law', law, to, kind } (kind: whom it wins back) | { do: 'people', kind }
function advice(S, held, why) {
  if (!held) { const l = ids(S), sets = Array.from({ length: 2 ** l.length - 1 }, (_, i) => l.filter((_, q) => (i + 1) >> q & 1)).filter(g => sum(g, p => S.seats[p]) >= T().seats / 2), best = sets.map(g => [R.gov.worth(S, g).trust, g]).sort((a, b) => b[0] - a[0])[0]; return { do: 'form', set: best[1] }; }
  const k = (why.find(x => x.seats < 0 && x.why !== 'tour') || {}).kind || KEYS().map(k => [R.pops.average(S, k, a => R.hands.felt(a, k)), k]).sort((a, b) => a[0] - b[0])[0][1];
  const x = R.laws.open(S).filter(x => !S.bill && !R.laws.why(S, x.law, x.to)).map(x => [R.gov.feel(S, x.law, x.to)[k], x]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0])[0]; return x ? { do: 'law', law: x[1].law, to: x[1].to, kind: k } : { do: 'people', kind: k };
}

R.vote = {
  dates, after,
  // The listed day of this month's election, or null when the reign votes in a month of its own (Build 18)
  day: S => dates(S).find(x => x.at === now(S)) || null,
  // The true count of this month's election -> its fact id, or null: only when it is proven, with the real parties, and the pack wants it. It never touches your own seats
  truth(S) { const d = this.day(S); return d && era(S).trueResults && R.parties.proven(S) && R.isChecked(d.seatsFact) ? d.seatsFact : null; },
  next, // the month of the next election, as year * 12 + month - 1
  // What this month asks for: 'campaign', 'vote' or null
  due: S => S.over ? null : now(S) >= next(S) ? 'vote' : now(S) >= next(S) - T().campaign && !S.tour ? 'campaign' : null,
  // The campaign starts: new programmes, and every party tours six landskap by luck. Who draws first hangs on its voters, never on its slot
  campaign(S) {
    const key = p => sum(KEYS(), k => S.parties[p].lean[k] * (KEYS().indexOf(k) + 1) ** 2); R.gov.write(S, true); S.pledge = null; S.tour = {};
    for (const p of ids(S).sort((x, y) => key(x) - key(y))) { const left = S.areas.map(a => a.id), go = []; while (left.length && go.length < T().tours) go.push(left.splice(Math.floor(R.luck(S) * left.length), 1)[0]); S.tour[p] = go; }
    return { events: [{ type: 'campaign', area: null }] };
  },
  // One pledge a campaign, out of the open laws: its friends vote for the government, and now you owe it. -> { events } or false
  pledge(S, law, to) {
    if (!S.tour || S.pledge || S.over || !R.laws.open(S).some(x => x.law === law && x.to === to)) return false;
    S.pledge = { law, to, like: R.gov.feel(S, law, to) }; // as it felt when you said it, also if it is law by election day
    const o = S.owed.find(o => o.promise && o.law === law && o.to === to); if (o) o.left = Math.max(o.left, R.LAWTUNE.promise); else S.owed.push({ party: null, group: null, law, to, left: R.LAWTUNE.promise, promise: true });
    return { events: [{ type: 'pledge', area: null, law }] };
  },
  // Election day. Changes the seats, and what every landskap voted. shares: 0..1; gained: the party that grew most there; voted: part of the grown-ups; held: the government still has half the seats
  // why: the three biggest reasons for the government's change; next: one thing to do now
  // -> { areas: [{ id, shares, gained, voted }] (the smallest first), seats, seatsWas, held, why: [{ kind, why, seats }], next: { do, .. } }
  count(S) {
    if (!S.tour) this.campaign(S); settle(S);
    const all = Object.fromEntries(ids(S).map(p => [p, 0])), votes = {}, was = {}, fresh = new Map(), areas = S.areas.map(a => {
      const v = Object.fromEntries(KEYS().map(k => [k, choose(S, a, k)])), x = poll(S, a, k => v[k]), shares = votes[a.id] = over(x.all), old = was[a.id] = S.votes && S.votes[a.id] || over(poll(S, a, k => last(S, a, k)).all);
      fresh.set(a, v); for (const p in all) all[p] += x.all[p];
      return { id: a.id, shares, gained: ids(S).reduce((b, p) => shares[p] - old[p] > shares[b] - old[b] ? p : b), voted: x.voted, size: R.pops.adults(a) }; }).sort((a, b) => a.size - b.size).map(({ size, ...a }) => a);
    const force = weigh(S, fresh), why = moved(S, force, S.force); S.force = force;
    for (const [a, v] of fresh) for (const k of KEYS()) a.pops[k].vote = v[k];
    for (const k of KEYS()) for (const p of ids(S)) S.support[p][k] = R.pops.average(S, k, a => a.pops[k].vote[p]);
    const seatsWas = S.seats; S.seats = R.parties.seats(all); S.votesWas = was; S.votes = votes; S.terms = Object.fromEntries(ids(S).map(p => [p, S.gov.includes(p) ? ((S.terms || {})[p] || 0) + 1 : 0]));
    S.nextVote = after(S, next(S)); S.tour = S.pledge = null; S.govWait = 0; // after an election you may always form anew
    const held = sum(S.gov, p => S.seats[p]) >= T().seats / 2; R.gov.tell(S, 'votes', { y: S.year, seats: { ...S.seats }, held }); return { areas, seats: { ...S.seats }, seatsWas, held, why, next: advice(S, held, why) };
  },
};
})();
