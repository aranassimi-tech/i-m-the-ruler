var R = globalThis.R = globalThis.R || {};
// Requests: now and then an area asks for something. Grant it with its lever, or let it run out. Numbers live in R.TUNE.ask.
(() => {
  const RANK = { tax: ['high', 'normal', 'low'], services: ['lean', 'normal', 'generous'], project: ['small', 'big'] }; // kinder to the right
  const NEVER = ['same', 'wait', 'building', 'slots', 'over', 'unknown'];
  // What an area may want; each entry is one ticket in the draw
  const wants = a => a.tax === 'high' ? [['tax', 'normal']] : a.services === 'lean' ? [['services', 'normal']]
    : [['project', 'small'], ['project', 'small'], ['project', 'big'], ['project', 'big'], ['services', 'generous'], ['tax', 'low']];
  // All luck of a reign comes from S.seed, so a saved reign goes on the same way
  const luck = S => (S.seed = (S.seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  R.asks = {
    at: (S, id) => S.asks.find(q => q.area === id) || null, // { area, lever, choice, left }
    // Would this choice grant what the area asks for? The same lever, that choice or a kinder one.
    granted(S, id, lever, choice) {
      const q = this.at(S, id);
      return !!q && q.lever === lever && RANK[lever].indexOf(choice) >= RANK[lever].indexOf(q.choice);
    },
    kind: (a, lever, choice) => lever === 'project' || RANK[lever].indexOf(choice) > RANK[lever].indexOf(a[lever]),
    // One month. -> events ask, ask-no
    tick(S) {
      const T = R.TUNE.ask, ev = [], now = S.year * 12 + S.month - 1;
      for (const q of S.asks) if (!--q.left) { R.area(S, q.area).memory += T.no; ev.push({ type: 'ask-no', area: q.area }); }
      S.asks = S.asks.filter(q => q.left > 0);
      if (--S.nextAsk > 0 || S.asks.length >= T.max) return ev;
      // the worst mood first, with a little luck
      const line = S.areas.filter(a => a.asked === null || now - a.asked >= T.rest).map(a => [a.mood + luck(S) * T.luck, a]).sort((x, y) => x[0] - y[0]);
      for (const [, a] of line) {
        const can = wants(a).filter(([l, c]) => !NEVER.includes(R.can(S, a.id, l, c).why));
        if (!can.length) continue;
        const [lever, choice] = can[Math.floor(luck(S) * can.length)];
        a.asked = now; S.asks.push({ area: a.id, lever, choice, left: T.open }); ev.push({ type: 'ask', area: a.id });
        break;
      }
      S.nextAsk = T.gap[0] + Math.floor(luck(S) * (T.gap[1] - T.gap[0] + 1));
      return ev;
    },
  };
})();
