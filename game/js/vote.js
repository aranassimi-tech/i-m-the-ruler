var R = globalThis.R = globalThis.R || {};
// Elections: tours, the pledge and the count. Every kind in every landskap votes, with the years behind it. Numbers live in R.VOTETUNE.
// S.nextVote = the month of the next one; S.tour = { party: [area] } from the campaign to the vote; S.pledge = { law, to, like }; S.terms = elections in a row in the government;
// S.votes = { area: { party: share } }, S.votesWas = the ones before; a.pops[k].vote = { party: share }, what this kind here voted last. All may be missing before the first election.
(() => {
const T = () => R.VOTETUNE, sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.pops.KEYS, ids = S => R.parties.ids(S);
const now = S => S.year * 12 + S.month - 1, next = S => { const d = R.packs[S.pack].eras[S.era].start; return S.nextVote ?? d.year * 12 + d.month - 1 + T().first; };
const over = (l, w) => { const t = sum(Object.values(l)); return Object.fromEntries(Object.entries(l).map(([p, x]) => [p, x / t * (w ?? 1)])); };
const came = m => T().turnout + T().stirred * Math.min(1, Math.abs(m - 50) / T().stirredBy); // the part that votes: more, the gladder or angrier
const last = (S, a, k) => a.pops[k].vote || Object.fromEntries(ids(S).map(p => [p, S.support[p][k]])); // before the first election: how the kind leaned on day one

// How one kind in one landskap votes -> { party: share }
function choose(S, a, k) {
  const t = T(), m = R.pops.mood(a, k) - 50, was = last(S, a, k), all = ids(S), u = all.map(p => {
    const q = S.parties[p], own = S.gov.includes(p);
    return Math.log(Math.max(0.002, q.lean[k])) + q.bias + t.law * sum(S.programme[p], l => { const to = R.gov.step(S, p, l); return to === null ? 0 : R.gov.feel(S, l, to)[k]; })
      + (own ? m / t.inGov - t.tired * ((S.terms || {})[p] || 0) + (S.pledge ? t.pledge * S.pledge.like[k] : 0) : -m / t.outside) + t.habit * was[p] + (S.tour && S.tour[p].includes(a.id) ? t.tour : 0);
  }), top = Math.max(...u);
  return over(Object.fromEntries(all.map((p, i) => [p, Math.exp(u[i] - top)])));
}
// Adds up one landskap -> { all: { party: votes }, voted: the part of the grown-ups who came }
function poll(S, a, how) {
  const all = Object.fromEntries(ids(S).map(p => [p, 0])); let n = 0;
  for (const k of KEYS()) { const x = a.pops[k].n * came(R.pops.mood(a, k)), v = how(k); n += x; for (const p in all) all[p] += x * v[p]; }
  return { all, voted: n / R.pops.adults(a) };
}

R.vote = {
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
  // -> { areas: [{ id, shares, gained, voted }] (the smallest first), seats, seatsWas, held }
  count(S) {
    if (!S.tour) this.campaign(S);
    const all = Object.fromEntries(ids(S).map(p => [p, 0])), votes = {}, was = {}, fresh = new Map(), areas = S.areas.map(a => {
      const v = Object.fromEntries(KEYS().map(k => [k, choose(S, a, k)])), x = poll(S, a, k => v[k]), shares = votes[a.id] = over(x.all), old = was[a.id] = S.votes && S.votes[a.id] || over(poll(S, a, k => last(S, a, k)).all);
      fresh.set(a, v); for (const p in all) all[p] += x.all[p];
      return { id: a.id, shares, gained: ids(S).reduce((b, p) => shares[p] - old[p] > shares[b] - old[b] ? p : b), voted: x.voted, size: R.pops.adults(a) }; }).sort((a, b) => a.size - b.size).map(({ size, ...a }) => a);
    for (const [a, v] of fresh) for (const k of KEYS()) a.pops[k].vote = v[k];
    for (const k of KEYS()) for (const p of ids(S)) S.support[p][k] = R.pops.average(S, k, a => a.pops[k].vote[p]);
    const seatsWas = S.seats; S.seats = R.parties.seats(all); S.votesWas = was; S.votes = votes; S.terms = Object.fromEntries(ids(S).map(p => [p, S.gov.includes(p) ? ((S.terms || {})[p] || 0) + 1 : 0]));
    S.nextVote = next(S) + T().term; S.tour = S.pledge = null; S.govWait = 0; // after an election you may always form anew
    return { areas, seats: { ...S.seats }, seatsWas, held: sum(S.gov, p => S.seats[p]) >= T().seats / 2 };
  },
};
})();
