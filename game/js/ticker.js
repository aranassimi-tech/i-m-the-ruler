var R = globalThis.R = globalThis.R || {};
// The ticker: one line at a time, a queue of 3, lever and chest lines first.
(() => {
  const FIRST = /^(tax|services|project|chest)/, STAY = 3800;
  let el, q = [], left = 0, now = null, span = null, off = 0, over = 0, wait = 0, used = {};
  function pick(type) {
    const all = (R.lines || {})[type] || []; if (!all.length) return null;
    const u = used[type] = used[type] || [], ok = all.map((_, i) => i).filter(i => !u.includes(i));
    const i = ok[Math.floor(Math.random() * ok.length)] ?? 0;
    u.push(i); while (u.length > Math.min(2, all.length - 1)) u.shift();
    return all[i];
  }
  const T = R.ticker = {
    reset() { q = []; left = 0; used = {}; now = null; el = R.$('#ticker'); el.innerHTML = ''; span = null; },
    push(events, S) {
      const add = [];
      for (const e of events || []) {
        if (e.type === 'change') { // a real change speaks only when its fact is checked, with its date and its source
          const f = R.fact(e.fact); if (f && f.checked && f.text) add.push({ text: f.date + ': ' + f.text, first: true, fact: e.fact });
          continue;
        }
        const a = S.areas.find(x => x.id === e.area), line = pick(e.type);
        if (line) add.push({ text: line.replace(/\{area\}/g, a ? a.name : ''), type: e.type, first: FIRST.test(e.type) });
      }
      if (!add.length) return;
      q.push(...add);
      while (q.length > 3) { const i = q.findIndex(x => !x.first); q.splice(i < 0 ? 0 : i, 1); }
      if (add.some(x => x.first) && now && !now.first) left = 0;
    },
    draw(dt) {
      left -= dt;
      if (q.length && left <= 0) {
        const i = q.findIndex(x => x.first); now = q.splice(i < 0 ? 0 : i, 1)[0]; left = STAY; off = 0; wait = 1200;
        el.innerHTML = '<span></span>'; span = el.firstChild; span.textContent = now.text; span.className = R.game.running() ? 'in' : '';
        if (now.fact) { const f = now.fact; span.classList.add('fact'); span.onclick = () => R.event.facts([f]); }
        over = Math.max(0, span.scrollWidth + 24 - el.clientWidth); if (over) left += over * 30;
      }
      if (over && span && R.game.running()) { if (wait > 0) wait -= dt; else if (off < over) { off = Math.min(over, off + dt * 0.04); span.style.transform = `translateX(${-off}px)`; } }
    },
    queue: () => q, text: () => now ? now.text : '',
  };
})();
