var R = globalThis.R = globalThis.R || {};
// Cards over everything: a dated real event, the open facts, a source, what's new. All of them hold the clock.
(() => {
  let busy = false;
  const KIND = { name: 'sign', border: 'border', number: 'people', change: 'era', era: 'era', emblem: 'shield' };
  const box = () => R.$('#over');
  // '1968-01-01' -> '1 January 1968'. Never more exact than the record.
  const day = d => { const [y, m, n] = String(d || '').split('-'); return [n && +n, m && R.MONTHS[m - 1], y].filter(Boolean).join(' '); };
  // No written line yet: the pack's stand-in, or what the map just did in the pack's own names. The card then carries the red stamp.
  const standIn = c => {
    const v = R.value(c.fact); if (v && v.text) return v.text;
    const E = R.eraOf(R.game.S), n = id => (E.areas.find(a => a.id === id) || { name: '' }).name; return c.type === 'merge' ? `${n(c.from)} and ${n(c.into)} become one` : n(c.into || c.area);
  };
  // A record without a line of its own yet: name what it is about, in the pack's own names.
  const about = f => {
    const E = R.eraOf(R.game.S), ch = (E.changes || []).find(c => c.fact === f.id); if (ch) return standIn(ch);
    const hit = E.areas.filter(a => new RegExp('(^|-)' + a.id + '(-|$)').test(f.id)).map(a => a.name);
    return hit.length ? hit.join(' – ') : { 'era-start': 'Start of the era', 'era-end': 'End of the era', 'around-1950': 'Land around the map', 'all-changes-1950-1976': 'All map changes, 1950 to 1976' }[f.id] || String(f.id).replace(/-/g, ' ');
  };
  // Swallows the second half of a double tap after a card closes.
  function shield(ms) { const d = document.createElement('div'); d.className = 'veil clear'; box().appendChild(d); setTimeout(() => d.remove(), ms); }
  const isOpenFact = id => (R.openFacts() || []).some(f => (f.id || f) === id);

  function factRow(f) {
    if (typeof f === 'string') f = R.fact(f) || { id: f };
    const open = isOpenFact(f.id);
    return `<li>${R.icon(KIND[f.kind] || 'source', 22)}<div><b>${R.esc(f.text || about(f))}</b>${f.date ? `<time>${R.esc(day(f.date))}</time>` : ''}` +
      (f.sources || []).map(s => `<p>${/^https:\/\//.test(s.url || '') ? `<a href="${R.esc(s.url)}" target="_blank" rel="noopener">${R.esc(s.title || s.url)}</a>` : R.esc(s.title || '')}${s.quote ? `<q>${R.esc(s.quote)}</q>` : ''}</p>`).join('') +
      `</div>${open ? `<i class="n">${(f.sources || []).filter(s => !s.lead).length}/2</i>${R.icon('stamp', 22)}` : ''}</li>`;
  }
  // A scrolling paper with a close button; sits above an open event card.
  function paper(head, body, name) {
    const old = R.$('.paper'); if (old) old.remove();
    const d = document.createElement('div'); d.className = 'paper veil';
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${name}"><div class="top">${head}<button class="x" aria-label="Close">${R.icon('close', 16)}</button></div><div class="scroll">${body}</div></div>`;
    R.game.hold('paper'); box().appendChild(d);
    const shut = () => { d.remove(); R.game.free('paper'); };
    R.$('.x', d).onclick = shut; d.onclick = e => { if (e.target === d) shut(); };
    R.$('.x', d).focus({ preventScroll: true });
  }

  R.event = {
    show(change, done) {
      if (busy) return; busy = true;
      R.game.hold('event');
      const card = () => {
        const f = (R.fact && R.fact(change.fact)) || {}, open = isOpenFact(change.fact);
        const text = f.text || standIn(change);
        const d = document.createElement('div'); d.className = 'veil ev';
        d.innerHTML = `<div class="card news" role="dialog" aria-modal="true" aria-label="${R.esc(day(change.date))}"><div class="top"><time>${R.esc(day(change.date))}</time>${open ? `<span class="unchecked" role="img" aria-label="Unchecked">${R.icon('stamp', 40)}</span>` : ''}</div>` +
          `<h1>${R.esc(text)}</h1><div class="foot"><button class="src" aria-label="Source">${R.icon('source', 26)}</button><button class="ok" aria-label="OK">${R.icon('check', 20)}</button></div></div>`;
        box().appendChild(d);
        R.$('.src', d).onclick = () => R.event.facts([change.fact]);
        const born = performance.now();   // a tap meant for the button underneath must not close an unread card
        R.$('.ok', d).onclick = () => { if (performance.now() - born < 700) return; d.remove(); shield(400); busy = false; R.game.free('event'); if (done) done(); };
        R.$('.ok', d).focus({ preventScroll: true });
      };
      if (change.type === 'merge' && R.map.merge) R.map.merge(change, card); else card();
    },
    isOpen: () => busy || !!R.$('.hear, .camp, .moment, .mob0, .part0', box()) || R.night.isOpen(), day,
    hearing: (S, done) => R.house.hearing(S, done), // somebody stands up against a law (house.js)
    facts(list) { paper(R.icon(list.some(f => isOpenFact(f.id || f)) ? 'stamp' : 'source', 26), // the stamp only over what is still open
       `<ul class="facts">${list.map(factRow).join('')}</ul>`, 'Facts'); },
    changes() {
      paper(R.icon('crown', 22), R.changes.map(c => `<h2>b${c.b}<time>${day(c.d)}</time></h2><ul class="news-list">${c.items.map(i => `<li>${R.esc(i)}</li>`).join('')}</ul>`).join(''), "What's new");
    },
    clear() { box().innerHTML = ''; busy = false; },
  };
})();
