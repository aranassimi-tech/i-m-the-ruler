var R = globalThis.R = globalThis.R || {};
// Moods from 0 to 100. An area's mood is that of its people (pops.js); its face decides how willingly it pays tax. Numbers live in R.TUNE.mood.
(() => {
  const M = () => R.TUNE.mood, faces = () => M().faces; // worst first
  const index = a => Math.max(0, faces().findIndex(f => f.id === a.face));
  // The face for a mood, seen from the face shown now: it changes only when the mood is `sticky` past the line, so it never flickers.
  function faceFor(mood, now) {
    const F = faces(), k = M().sticky; let i = now;
    while (i < F.length - 1 && mood >= F[i + 1].from + k) i++;
    while (i > 0 && mood < F[i].from - k) i--;
    return i;
  }
  R.mood = {
    face: a => faces()[index(a)], // { id, from, pay }
    faceAt: (a, mood) => faces()[faceFor(mood, index(a))],
    of(a) { let s = 0; for (const k of R.pops.KEYS) s += R.pops.share(a, k) * R.pops.mood(a, k); return s; }, // the people's moods, by how many they are
    // What drives it, besides the base: the reasons of its people, by how many they are. With the base (R.POPRULES.base) they add up to a.mood.
    why(S, a) {
      const sum = {}; for (const k of R.pops.KEYS) for (const w of R.pops.why(S, a, k)) if (!w.base) sum[w.icon] = (sum[w.icon] || 0) + w.points * R.pops.share(a, k);
      return Object.entries(sum).map(([icon, points]) => ({ icon, points }));
    },
    // One month. -> events mood-up, mood-down
    tick(S) {
      const ev = [];
      S.areas.forEach((a, i) => {
        a.mood = this.of(a); if (!R.pops.turn(S, i, 8)) return;
        const was = index(a), now = faceFor(a.mood, was);
        if (now !== was) { a.face = faces()[now].id; ev.push({ type: now > was ? 'mood-up' : 'mood-down', area: a.id }); }
      });
      return ev;
    },
  };
})();
