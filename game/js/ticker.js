var R = globalThis.R = globalThis.R || {};
// The ticker: one line at a time, a queue of 3, lever and chest lines first.
(() => {
  const FIRST = /^(tax|nation|project|chest|debt|bank|ask-yes|law|hearing|promise|pledge|campaign|election|gov|trust|move|strike)/, STAY = 3800;
  let el, q = [], left = 0, now = null, span = null, off = 0, over = 0, wait = 0, used = {};
  function pick(type) {
    const all = (R.lines || {})[type] || []; if (!all.length) return null;
    const u = used[type] = used[type] || [], ok = all.map((_, i) => i).filter(i => !u.includes(i));
    const i = ok[Math.floor(Math.random() * ok.length)] ?? 0;
    u.push(i); while (u.length > Math.min(2, all.length - 1)) u.shift();
    return all[i];
  }
  // move-turn: the law moved on, so the crowd asks for another step now; e.law is the new wish.
  // Which events may speak. Replies to your own lever and chest lines always; of the rest the best one, one line in 2 months,
  // and no landskap named twice within 6. S.said remembers: { last, areas:{ id: month } }. Passing the result on to push is safe.
  const REPLY = /^(start$|truth$|hand-done$|turn-|tax-|nation-|law-|hearing$|promise|pledge$|campaign$|election$|gov-|trust-|move-|strike|project-start$|chest-|debt-|bank-|ask-yes$|streak$)/, GAP = 2, SAME = 6, MANY = 3;
  const RANK = ['change', 'ask', 'ask-no', 'mood-down', 'mood-up', 'state-grows', 'project-done', 'moving', 'pop', 'ripple', 'grow-many', 'shrink-many', 'grow', 'shrink', 'other', 'idle'];
  const rank = e => { const i = RANK.indexOf(e.type.startsWith('pop-') ? 'pop' : e.type); return i < 0 ? RANK.indexOf('other') : i; }, passed = new WeakSet();
  function filter(events, S) {
    if (passed.has(events)) return events;
    const m = S.year * 12 + S.month, said = S.said = S.said || {}, names = said.areas = said.areas || {}; // plain data, it will be saved
    const out = (events || []).filter(e => REPLY.test(e.type));
    let rest = (events || []).filter(e => !REPLY.test(e.type) && e.type !== 'open-new' && (e.type !== 'change' || R.isChecked(e.fact))); // an unchecked change has no line
    for (const type of ['grow', 'shrink']) if (rest.filter(e => e.type === type).length >= MANY) rest = rest.filter(e => e.type !== type).concat({ type: type + '-many', area: null });
    for (const e of out) if (e.area) names[e.area] = m;
    if (said.last === undefined || m - said.last >= GAP) {
      const fresh = a => !a || names[a] === undefined || m - names[a] >= SAME, e = rest.filter(e => fresh(e.area) && fresh(e.to)).sort((x, y) => rank(x) - rank(y))[0];
      if (e) { out.push(e); said.last = m; for (const a of [e.area, e.to]) if (a) names[a] = m; }
    }
    passed.add(out); return out;
  }
  const T = R.ticker = {
    filter,
    reset() { q = []; left = 0; used = {}; now = null; el = R.$('#ticker'); el.innerHTML = ''; span = null; },
    push(events, S) {
      const add = [];
      for (const e of filter(events, S)) {
        if (e.type === 'change') { // a real change speaks only when its fact is checked, with its date and its source
          const f = R.fact(e.fact); if (f && f.checked && f.text) add.push({ text: f.date + ': ' + f.text, first: true, fact: e.fact });
          continue;
        }
        if (e.type === 'truth') { const id = R.vote.truth(S), f = id && R.fact(id); if (f && f.text) add.push({ text: 'The real Sweden. ' + f.text, first: true, fact: id }); continue; } // after your own night, how it really went
        const title = (l, id) => (l.find(x => x.id === id) || { name: '' }).name, name = id => (S.areas.find(x => x.id === id) || { name: '' }).name, line = pick(e.type);
        if (line) add.push({ text: line.replace(/\{area\}/g, name(e.area)).replace(/\{to\}/g, name(e.to)).replace(/\{law\}/g, title(R.LAWS, e.law)).replace(/\{group\}/g, title(R.GROUPS, e.group)).replace(/\{party\}/g, e.party ? R.parties.name(S, e.party) : ''), type: e.type, first: FIRST.test(e.type) });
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
