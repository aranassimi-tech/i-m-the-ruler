// Reigns that stand on the eve of an election, for tools/test/night.html. The game's own rules play them; only the moods are pushed, to get the result wanted.
// T.eve('held' | 'lost' | 'close' | 'short', seed) starts that reign; T.vote() counts and plays the night. By hand: open night.html?held
var T = (() => {
  const seats = (S, r) => S.gov.reduce((s, p) => s + r.seats[p], 0), copy = x => JSON.parse(JSON.stringify(x)), want = { held: n => n > 54, lost: n => n < 45, close: n => n >= 50 && n < 53, short: n => n > 46 && n < 50 };
  function reign(seed) {
    const S = R.newGame(R.packs.sweden, 'folkhemmet', seed), P = R.parties.ids(S); let b = null; for (let m = 1; m < 32; m++) { const s = P.filter((_, i) => m >> i & 1); if (s.length > 3) continue; const t = R.gov.worth(S, s).trust; if (!b || t > b[0]) b = [t, s]; }
    R.gov.form(S, b[1]); for (let i = 0; i < 24; i++) R.tick(S); S.cards = []; S.asks = []; return S;
  }
  return {
    seats, copy,
    eve(how, seed = 1) {
      for (let s = seed; s < seed + 12; s++) { const A = reign(s); for (let m = -30; m <= 30; m += 3) { const S = copy(A); for (const a of S.areas) for (const k of R.pops.KEYS) a.pops[k].mem += m; if (how !== 'card') { R.vote.campaign(S); S.v0 = m; const C = copy(S), r = R.vote.count(C); if (!want[how](seats(C, r))) continue; } R.game.start(S); return s; } }
      return null;
    },
    vote(done) { const S = R.game.S; T.res = R.vote.count(S); T.sure = copy(T.res); R.night.play(T.res, r => { T.done = (T.done || 0) + 1; if (done) done(r); }); },
  };
})();
if (location.search) { const w = location.search.slice(1); T.eve(w); if (w === 'card') R.night.campaign(R.game.S, x => { T.said = x; }); else T.vote(); }
