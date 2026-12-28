var R = globalThis.R = globalThis.R || {};
// The chest: income, spending, project prices and the empty-chest rule. Numbers live in R.TUNE (rules.js).
R.budget = {
  taxOf: a => a.weight * a.size / 100 * R.TUNE.tax[a.tax].inc,             // one area's income a month
  costOf: a => a.weight * a.size / 100 * R.TUNE.services[a.services].cost, // one area's services a month
  income(S) { return S.areas.reduce((s, a) => s + this.taxOf(a), 0); },
  spend(S) { return R.TUNE.stateCost + S.areas.reduce((s, a) => s + this.costOf(a), 0); },
  net(S) { return this.income(S) - this.spend(S); },
  price(S, id, kind) { return Math.round(R.TUNE.project[kind].cost * Math.max(R.TUNE.priceFloor, R.area(S, id).weight)); },
  // Month end: money in and out, services step down when the chest would go below 0, chest limit.
  settle(S) {
    const T = R.TUNE, ev = [], was = S.coins;
    let net = this.net(S), cut = null;
    if (was + net < 0) while (was + net < 0 || net < T.rescueNet) {
      const a = S.areas.filter(x => x.services !== 'lean').sort((x, y) => this.costOf(y) - this.costOf(x))[0];
      if (!a) break;
      a.services = a.services === 'generous' ? 'normal' : 'lean';
      a.wait.services = a.waitMax.services = T.rescueLock;
      cut = cut || a.id;
      net = this.net(S);
    }
    S.net = net;
    S.coins = Math.max(0, Math.min(T.cap, was + net));
    if (cut) ev.push({ type: 'chest-empty', area: cut });
    else if (S.coins < T.low && !S.low) ev.push({ type: 'chest-low', area: null });
    if (S.coins >= T.cap && !S.full) ev.push({ type: 'chest-full', area: null });
    S.low = S.coins < T.low; S.full = S.coins >= T.cap;
    return ev;
  },
};
