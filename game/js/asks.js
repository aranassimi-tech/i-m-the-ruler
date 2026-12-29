var R = globalThis.R = globalThis.R || {};
// Requests: now and then the unhappiest kind of people somewhere asks for something. Grant it with its lever, or let it run out. Numbers live in R.TUNE.ask.
(() => {
  const RANK = { tax: ['high', 'normal', 'low'], services: ['lean', 'normal', 'generous'], project: ['small', 'big'] }; // kinder to the right
  const NEVER = ['same', 'wait', 'building', 'slots', 'over', 'unknown'];
  const ALL = [['tax', 'normal'], ['tax', 'low'], ['services', 'normal'], ['services', 'generous'], ['project', 'small'], ['project', 'big']];
  // What a kind of people may want: anything kinder that helps it. The more it helps, the more tickets in the draw; a big project counts half, it is dear.
  function wants(S, a, k) {
    const D = R.POPRULES, out = [];
    for (const [l, c] of ALL) {
      if (!R.asks.kind(a, l, c) || NEVER.includes(R.can(S, a.id, l, c).why)) continue;
      const gain = l === 'project' ? D.project[c][k] * (c === 'big' ? 0.5 : 1) : D[l][c][k] - D[l][a[l]][k];
      if (gain > 0.5) out.push([gain, l, c]);
    }
    return out;
  }
  // All luck of a reign comes from S.seed, so a saved reign goes on the same way
  const luck = S => (S.seed = (S.seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  R.asks = {
    at: (S, id) => S.asks.find(q => q.area === id) || null, // { area, pop, lever, choice, left }
    // Would this choice grant what the area asks for? The same lever, that choice or a kinder one.
    granted(S, id, lever, choice) {
      const q = this.at(S, id);
      return !!q && q.lever === lever && RANK[lever].indexOf(choice) >= RANK[lever].indexOf(q.choice);
    },
    kind: (a, lever, choice) => lever === 'project' || RANK[lever].indexOf(choice) > RANK[lever].indexOf(a[lever]),
    feel(a, pop, x) { for (const k of R.pops.KEYS) R.pops[x > 0 && k === pop ? 'cheer' : 'remember'](a, k, k === pop ? x : x * R.TUNE.ask.others); a.mood = R.mood.of(a); }, // those who asked remember most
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
        const can = wants(S, a, k); if (!can.length) continue;
        let x = luck(S) * can.reduce((s, w) => s + w[0], 0), i = 0; while (i < can.length - 1 && (x -= can[i][0]) > 0) i++;
        const [, lever, choice] = can[i];
        a.asked = now; S.heard = [k, ...S.heard].slice(0, T.turns); S.asks.push({ area: a.id, pop: k, lever, choice, left: T.open }); ev.push({ type: 'ask', area: a.id, pop: k });
        break;
      }
      S.nextAsk = T.gap[0] + Math.floor(luck(S) * (T.gap[1] - T.gap[0] + 1));
      return ev;
    },
  };
})();
