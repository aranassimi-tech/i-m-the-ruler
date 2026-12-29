var R = globalThis.R = globalThis.R || {};
// Autosave: one reign and the best streak ever, on this phone. Without storage the game just runs.
(() => {
  const KEY = 'itr_save', BEST = 'itr_best', V = 5;
  const attempt = (f, or) => { try { return f(); } catch (e) { return or; } };
  const best = () => attempt(() => Math.max(0, Math.floor(+localStorage.getItem(BEST)) || 0), 0);
  // A save counts only when the game can go on with it
  const fits = S => S && S.v === V && R.packs[S.pack] && R.packs[S.pack].eras[S.era] && Number.isFinite(S.coins) && Number.isFinite(S.seed) && S.areas.length > 0
    && S.areas.every(a => R.packs[S.pack].eras[S.era].areas.some(d => d.id === a.id) && Number.isFinite(a.size) && Number.isFinite(a.young) && R.pops.KEYS.every(k => a.pops[k] && Number.isFinite(a.pops[k].n) && Number.isFinite(a.pops[k].living))) && R.LAWS.every(l => S.law[l.id] && l.steps[S.law[l.id].at]) && S.parties && S.seats && S.support && S.programme && Array.isArray(S.gov) && Array.isArray(S.owed) && Number.isFinite(S.trust) && Array.isArray(S.asks) && Array.isArray(S.cards);
  // A reign of version 4 goes on: it only lacks elections, what partners wait for, and may hold a building that is no more
  const later = S => {
    if (!S || S.v !== 4) return S; S.v = V; for (const a of S.areas) a.projects = (a.projects || []).filter(p => R.POPRULES.project[p.kind]); if (!fits(S)) return null;
    if (R.vote) { let at = R.vote.next(S); while (at <= S.year * 12 + S.month - 1 + R.VOTETUNE.campaign) at += R.VOTETUNE.term; S.nextVote = at; } R.gov.expect(S); return S;
  };
  R.save = {
    write(S) { // -> did it work
      return attempt(() => {
        localStorage.setItem(KEY, JSON.stringify({ v: V, S }));
        if (S.best > best()) localStorage.setItem(BEST, String(S.best));
        return true;
      }, false);
    },
    read() { return attempt(() => { const d = JSON.parse(localStorage.getItem(KEY)); if (!d || d.v !== (d.S && d.S.v)) return null; const S = later(d.S); return fits(S) ? S : null; }, null); },
    clear() { attempt(() => localStorage.removeItem(KEY)); }, // the best streak stays
    best, // the best streak of all reigns
  };
})();
