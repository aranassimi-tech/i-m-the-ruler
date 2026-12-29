var R = globalThis.R = globalThis.R || {};
// Who the parties are in this reign: proven data for all of them, or made-up ones dealt by the seed. Everything else reads S.parties, never R.PARTIES.
// No rule here knows a slot: swap the data of two and their results swap, nothing else.
(() => {
const sum = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0), KEYS = () => R.POPS.map(p => p.id);
const rng = seed => { let s = (seed * 7919 + 1) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 5; i++) r(); return r; };
const now = S => S.year * 12 + S.month - 1, at = d => { const [y, m] = String(d).split('-').map(Number); return y * 12 + (m || 1) - 1; };
const valid = (S, l) => (l || []).find(x => (!x.from || at(x.from) <= now(S)) && (!x.to || now(S) < at(x.to)) && R.isChecked(x.fact)); // the checked record for today
const share = x => typeof x === 'number' && x >= 0 && x <= 1;

const stances = (S, p) => Object.fromEntries(R.LAWS.map(l => { const x = valid(S, p.stance[l.id]); return [l.id, x && [0, 1, 2].includes(x.step) && (x.how === 1 || x.how === 2) ? { step: x.step, how: x.how } : null]; }));
// All or nothing: every slot has a checked name and first seats, and the shares add up. A stance nobody has proven is silent
function ready(S) {
  const L = R.PARTIES;
  return !!R.packs[S.pack].eras[S.era].realParties && L.length > 1 && L.every(p => { const n = valid(S, p.names); return n && n.text && share(p.start.share) && R.isChecked(p.start.fact); }) && Math.abs(sum(L, p => p.start.share) - 1) < 0.02;
}
// Who voted for whom: only when it is proven for all of them. Else every kind starts out alike, in the shares of the first seats
const voters = () => R.PARTIES.every(p => R.isChecked(p.lean.fact) && KEYS().every(k => share(p.lean[k]))) && KEYS().every(k => sum(R.PARTIES, p => p.lean[k]) > 0.5) ? (p, k) => p.lean[k] / sum(R.PARTIES, q => q.lean[k]) : p => p.start.share / sum(R.PARTIES, q => q.start.share);
// The name of today: a checked one, else an open one that covers today (it wears the stamp), else the last checked one, stamped too -> { text, short, open } or null
const begun = (S, q) => q.names.filter(n => n.text && (!n.from || at(n.from) <= now(S)));
function named(S, q) { const l = begun(S, q), sure = valid(S, l), n = sure || l.find(n => !n.to || now(S) < at(n.to)) || l.filter(n => R.isChecked(n.fact)).pop(); return n ? { text: n.text, short: n.short || n.text, open: !sure, fact: n.fact } : null; }
const real = S => !!S.parties.proven && R.PARTIES.every(q => !S.parties[q.id] || begun(S, q).some(n => R.isChecked(n.fact))); // one name taken away, and all are made-up again
// Made up by the seed: broad voters (at most about half of a kind), and stances that suit them more than they suit others
function deal(r, n) {
  const K = KEYS(), head = R.POPRULES.start, order = K.map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), slot = Array.from({ length: n }, (_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const lean = Array.from({ length: n }, () => ({})); K.forEach(k => { const own = slot[order.indexOf(k) % n], w = lean.map((_, i) => (i === own ? 1.9 : 0.55) * (0.7 + 0.6 * r())), t = sum(w); lean.forEach((l, i) => { l[k] = w[i] / t; }); });
  const likes = lean.map(l => (law, s) => sum(K, k => l[k] * head[k] * law.steps[s].like[k]) / sum(K, k => l[k] * head[k]));
  return lean.map((l, i) => ({ lean: l, stance: Object.fromEntries(R.LAWS.map(w => {
    const v = [0, 1, 2].map(s => likes[i](w, s) * 1.35 - sum(likes, f => f(w, s)) / n + (r() - 0.5) * 0.3), hi = Math.max(...v), gap = hi - Math.min(...v);
    return [w.id, gap < 0.35 ? null : { step: v.indexOf(hi), how: gap > 1 ? 2 : 1 }]; })) }));
}
// A hundred seats out of any shares, by largest remainder
function seats(shares) {
  const ids = Object.keys(shares), t = sum(ids, p => shares[p]), N = R.VOTETUNE.seats, x = ids.map(p => shares[p] / t * N), s = x.map(Math.floor);
  ids.map((_, i) => i).sort((a, b) => x[b] - s[b] - (x[a] - s[a])).slice(0, N - sum(s)).forEach(i => { s[i]++; }); return Object.fromEntries(ids.map((p, i) => [p, s[i]]));
}
const ids = S => Object.keys(S.parties).filter(k => k !== 'proven');
// How a kind would vote on day one, nobody in government: leaning, the fixed first push and the programmes -> { party: share }
function pull(S, k) {
  const T = R.VOTETUNE, u = ids(S).map(p => { const q = S.parties[p]; return Math.log(Math.max(0.002, q.lean[k])) + q.bias + T.law * sum(S.programme[p], l => { const to = R.gov.step(S, p, l); return to === null ? 0 : R.gov.feel(S, l, to)[k]; }); }), top = Math.max(...u), e = u.map(x => Math.exp(x - top)), t = sum(e);
  return Object.fromEntries(ids(S).map((p, i) => [p, e[i] / t]));
}

R.parties = {
  ids, seats, ready,
  // The seats of the first month -> { party: seats }, or null in a reign that never wrote them down
  first: S => S.tale && S.tale.first ? { ...S.tale.first } : null,
  // Fills S.parties, S.seats, S.support and S.programme. The seats of day one are the proven ones, or the same for all
  start(S) {
    const L = R.PARTIES, proven = ready(S), who = proven && voters(), made = proven ? null : deal(rng(S.reign ?? S.seed), L.length); S.parties = { proven };
    L.forEach((p, i) => { S.parties[p.id] = { ...(proven ? { lean: Object.fromEntries(KEYS().map(k => [k, who(p, k)])), stance: stances(S, p), ask: {} } : made[i]), bias: 0 }; });
    const first = Object.fromEntries(L.map(p => [p.id, proven ? p.start.share : 1 / L.length])), t = sum(Object.values(first)); S.seats = seats(first); S.support = {}; S.tale = { laws: [], votes: [], first: { ...S.seats } }; // the tale of the reign, for the last page (R.gov.tell)
    for (const p of ids(S)) S.support[p] = { ...S.parties[p].lean }; S.programme = {}; R.gov.write(S, true);
    // The first push: found so that the first vote gives the seats of day one. Never touched again
    const n = Object.fromEntries(KEYS().map(k => { const m = Math.abs(R.pops.average(S, k, a => R.pops.mood(a, k)) - 50), T = R.VOTETUNE; return [k, sum(S.areas, a => a.pops[k].n) * (T.turnout + T.stirred * Math.min(1, m / T.stirredBy))]; }));
    for (let i = 0; i < 60; i++) { const v = Object.fromEntries(KEYS().map(k => [k, pull(S, k)])), all = sum(KEYS(), k => n[k]); for (const p of ids(S)) if (first[p] > 0) S.parties[p].bias += Math.log(first[p] / t / (sum(KEYS(), k => v[k][p] * n[k]) / all)); }
    for (const k of KEYS()) { const v = pull(S, k); for (const p of ids(S)) S.support[p][k] = v[p]; }
  },
  // A party that changed its mind, on the proven date
  january(S) { if (S.parties.proven) for (const p of R.PARTIES) if (S.parties[p.id]) S.parties[p.id].stance = stances(S, p); },
  proven: real,
  open: (S, p) => { if (!real(S)) return true; const q = R.PARTIES.find(x => x.id === p), n = q && named(S, q); return !n || n.open; }, // its name of today isn't proven: the red stamp
  name(S, p, long) { if (real(S)) { const q = R.PARTIES.find(x => x.id === p), n = q && named(S, q); if (n) return long ? n.text : n.short; } return 'Party ' + String.fromCharCode(65 + ids(S).indexOf(p)); },
  // The facts behind the half circle: the count of the first seats, and every name so far
  sources: S => [...new Set([...R.PARTIES.map(q => q.start.fact), ...R.PARTIES.flatMap(q => { const l = begun(S, q); return (l.length ? l : q.names.slice(0, 1)).map(n => n.fact); })])],
};
})();
