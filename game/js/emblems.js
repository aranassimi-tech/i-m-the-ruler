var R = globalThis.R = globalThis.R || {};
(() => {
// The shields. R.emblem.draw(id, w, h) -> canvas, w x h css px, sharp on the phone it runs on. Don't change it, it is kept and reused.
// An emblem shows only when its record is checked, has started (since) and names a drawing. Otherwise: an empty shield,
// with the red stamp until somebody has checked it. No guesses.
//   R.emblem.art[name] = g => {...}    draws in cells on a 64 x 76 grid, already cut to the shield; the edge and shade come after.
//   R.emblem.state(id) -> 'art' | 'empty' (checked, but none or not yet) | 'open' (not checked: stamped)
const GW = 64, GH = 76, INK = '#33261f', CREAM = '#f3e8d0', RED = '#a63a2b';
const STAMP = ['.rrrrrrrrrrr.', 'rrcccccccccrr', 'rcccrrrrrcccr', 'rccrrcccrrccr', 'rcccccccrrccr', 'rcccccrrrcccr', 'rcccccrrccccr', 'rcccccccccccr', 'rcccccrrccccr', 'rcccccrrccccr', 'rrcccccccccrr', '.rrrrrrrrrrr.'];
const cache = {}, can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Half the shield's width at a row: straight sides, then two arcs down to the point
const half = y => { const top = 2, turn = 36, end = GH - 3; if (y < top || y > end) return 0; if (y <= turn) return 29; const t = (y - turn) / (end - turn); return Math.max(1, Math.round(29 * Math.pow(1 - Math.pow(t, 2.1), 0.72))); };
const inside = (x, y) => { const h = half(y); return h > 0 && x >= GW / 2 - h && x < GW / 2 + h; };
const depth = (x, y) => { if (!inside(x, y)) return 0; for (let d = 1; d < 4; d++) if (!inside(x - d, y) || !inside(x + d, y) || !inside(x, y - d) || !inside(x, y + d)) return d; return 4; };

const record = id => { for (const p of Object.values(R.packs || {})) for (const e of Object.values(p.eras)) { const a = e.areas.find(a => a.id === id); if (a) return a.emblem || null; } return null; };
function begun(since) { // '1953' or '1953-07-01' against the game's month
  const S = R.game && R.game.S; if (!since || !S) return true;
  const [y, m] = String(since).split('-').map(Number); return S.year * 12 + S.month >= y * 12 + (m || 1);
}
function state(id) {
  if (!id) return 'empty'; // a bare shield, for a caller that puts its own stamp on
  const e = record(id); if (!e || !e.fact || !R.isChecked(e.fact)) return 'open';
  return !e.none && e.art && R.emblem.art[e.art] && begun(e.since) ? 'art' : 'empty';
}
function cells(st, art) {
  const k = st + (st === 'art' ? art : ''); if (cache[k]) return cache[k];
  const c = can(GW, GH), g = c.getContext('2d'), px = (col, x, y) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  g.fillStyle = CREAM; g.fillRect(0, 0, GW, GH);
  if (st === 'art') { g.save(); R.emblem.art[art](g, GW, GH); g.restore(); }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const d = depth(x, y); if (!d) { g.clearRect(x, y, 1, 1); continue; }
    if (d === 1) px(INK, x, y);
    else if (d === 2) px(!inside(x + 2, y) || !inside(x + 1, y + 2) || !inside(x, y + 2) ? 'rgba(74,48,34,.42)' : 'rgba(255,253,244,.75)', x, y); // lit from the upper left
    else if (d === 3 && (!inside(x + 3, y) || !inside(x, y + 3))) px('rgba(74,48,34,.16)', x, y);
  }
  if (st === 'open') STAMP.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') px(q === 'r' ? RED : CREAM, 46 + x, 58 + y); }));
  return cache[k] = c;
}
R.emblem = {
  art: {}, state,
  draw(id, w = GW, h = GH) {
    const st = state(id), art = st === 'art' ? record(id).art : '', d = Math.min(4, window.devicePixelRatio || 1), k = [st, art, w, h, d].join();
    if (cache[k]) return cache[k];
    const c = can(Math.round(w * d), Math.round(h * d)), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(cells(st, art), 0, 0, c.width, c.height); c.style.width = w + 'px'; c.style.height = h + 'px';
    return cache[k] = c;
  },
};
})();
