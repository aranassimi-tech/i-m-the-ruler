var R = globalThis.R = globalThis.R || {};
// Moods: every area has one from 0 to 100. Its face decides how much tax it pays and how it grows. Numbers live in R.TUNE.mood.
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
    face: a => faces()[index(a)], // { id, from, pay, grow }
    faceAt: (a, mood) => faces()[faceFor(mood, index(a))],
    // What drives it, besides the base of 50. The points add up to target().
    why(S, a) {
      const m = M();
      return [{ icon: 'coin', points: m.tax[a.tax] }, { icon: 'heart', points: m.services[a.services] },
        { icon: 'crane', points: a.projects.reduce((s, p) => s + (p.left > 0 ? 0 : m.project[p.kind]), 0) },
        { icon: 'ask', points: a.memory }, { icon: 'chest', points: -Math.min(m.debtMax, Math.max(0, -S.coins) / m.debtPer) }];
    },
    target(S, a) { return this.why(S, a).reduce((s, w) => s + w.points, M().base); },
    // One month. -> events mood-up, mood-down
    tick(S) {
      const ev = [], m = M();
      for (const a of S.areas) {
        a.memory *= 1 - m.fade;
        a.mood = Math.max(0, Math.min(100, a.mood + (this.target(S, a) - a.mood) * m.pace));
        const was = index(a), now = faceFor(a.mood, was);
        if (now !== was) { a.face = faces()[now].id; ev.push({ type: now > was ? 'mood-up' : 'mood-down', area: a.id }); }
      }
      return ev;
    },
  };
})();
