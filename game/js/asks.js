var R = globalThis.R = globalThis.R || {};
// Requests: now and then the unhappiest kind of people somewhere asks for something. Grant it, or let it run out. Mostly buildings; one in four for a helping hand, the first one too (S.wishes counts them); now and then an end to a tax above the nation's. Numbers live in R.TUNE.ask.
(() => {
  const NEVER = ['same', 'wait', 'marks', 'building', 'slots', 'over', 'unknown'];
  // What a kind of people may want: something you can do now that helps it. The more it helps, the more tickets in the draw; a building they have counts half.
  // Never a tax below the nation's: what you never touched is never asked for.
  function wants(S, a, k) {
    const D = R.POPRULES, out = [];
    if (!NEVER.includes(R.can(S, a.id, 'project', 'homes').why)) for (const c in D.project) out.push([D.project[c][k] / (a.projects.some(p => p.kind === c) ? 2 : 1), 'project', c]);
    if (a.step > 0 && !NEVER.includes(R.can(S, a.id, 'step', 0).why)) out.push([-D.tax.high[k] * R.TUNE.tax.step / D.tax.full, 'step', 0]);
    return out;
  }
  const luck = S => R.luck(S);
  R.asks = {
    at: (S, id) => S.asks.find(q => q.area === id) || null, // { area, pop, lever, choice, left }
    // Would this choice grant what the area asks for? That building, or that tax or a lower one.
    granted(S, id, lever, choice) {
      const q = this.at(S, id);
      return !!q && q.lever === lever && lever !== 'hand' && (lever === 'project' ? choice === q.choice : choice <= q.choice);
    },
    kind: (S, a, lever, choice) => lever === 'project' || choice < (lever === 'tax' ? S.tax : a.step), // does it do people good?
    feel(a, pop, x) { for (const k of R.pops.KEYS) R.pops[x > 0 && k === pop ? 'cheer' : 'remember'](a, k, k === pop ? x : x * (x > 0 ? R.TUNE.ask.others : R.TUNE.ask.othersNo)); a.mood = R.mood.of(a); }, // those who asked remember most
    // One month. -> events ask, ask-no
    tick(S) {
      const T = R.TUNE.ask, ev = [], now = S.year * 12 + S.month - 1;
      for (const q of S.asks) if (!--q.left) { this.feel(R.area(S, q.area), q.pop, T.no); ev.push({ type: 'ask-no', area: q.area, pop: q.pop }); }
      S.asks = S.asks.filter(q => q.left > 0);
      if (--S.nextAsk > 0 || S.asks.length >= T.max) return ev;
      // the worst mood first, with a little luck; not a kind that asked lately, and kinds of under 1 in 30 don't get heard
      const line = [];
      for (const a of S.areas) if (a.asked === null || now - a.asked >= T.rest) for (const k of R.pops.KEYS) if (!S.heard.includes(k) && R.pops.share(a, k) >= 1 / 30) line.push([R.pops.mood(a, k) + luck(S) * T.luck, a, k]);
      line.sort((x, y) => x[0] - y[0]);
      for (const [, a, k] of line) {
        const hand = S.wishes === undefined || S.wishes % R.HANDTUNE.wish === 0 ? R.hands.best(S, a, k) : null, can = hand ? [[1, 'hand', hand]] : wants(S, a, k); if (!can.length) continue;
        let x = luck(S) * can.reduce((s, w) => s + w[0], 0), i = 0; while (i < can.length - 1 && (x -= can[i][0]) > 0) i++;
        const [, lever, choice] = can[i];
        S.wishes = (S.wishes || 0) + 1; a.asked = now; S.heard = [k, ...S.heard].slice(0, T.turns); S.asks.push({ area: a.id, pop: k, lever, choice, left: T.open }); ev.push({ type: 'ask', area: a.id, pop: k });
        break;
      }
      S.nextAsk = T.gap[0] + Math.floor(luck(S) * (T.gap[1] - T.gap[0] + 1));
      return ev;
    },
  };
})();
