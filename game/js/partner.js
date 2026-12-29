var R = globalThis.R = globalThis.R || {};
// A partner that waits for its law: a card half a year before it walks out, and one when it does. All names come from the data.
// S.partner = { gone: [{ party, law, to }], warn: [party] } waits for its card, also over a reload. The months come from R.LAWTUNE.warn
(() => {
  const esc = s => R.esc(s), law = id => R.LAWS.find(l => l.id === id), owes = (S, p) => (S.owed || []).find(o => !o.promise && o.party === p);
  const crew = (S, p) => R.POPS.map(x => [x.id, S.support[p][x.id] || 0]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  const seats = S => S.gov.reduce((s, p) => s + (S.seats[p] || 0), 0);
  function card(S, done) {
    const q = S.partner, out = !!q.gone.length, list = out ? q.gone : q.warn.map(p => owes(S, p)).filter(o => o && S.gov.includes(o.party)), end = () => { if (out) q.gone = []; else q.warn = []; if (!q.gone.length && !q.warn.length) delete S.partner; };
    if (!list.length) { end(); return done(); }
    const d = document.createElement('div'), n = seats(S), born = performance.now(); let sent = false; d.className = 'veil part0' + (out ? ' out' : ''); R.game.hold('partner');
    const men = list.map(o => `<span class="lot"><i class="flag1">${R.partySign(o.party, 34)}</i>${crew(S, o.party).map((k, i) => `<i style="--i:${i}">${R.figure(k, list.length > 1 ? 72 : 100)}</i>`).join('')}</span>`).join('');
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${out ? 'A partner walks out' : 'A partner is about to leave'}"><div class="hall0"><span class="door"><u></u></span><span class="mine" role="img" aria-label="Your Sweden"><i>${R.icon('crown', 12)}</i><b>Your<br>Sweden</b></span>${men}</div><h2>${out ? 'Walks out' : 'Leaves soon'}${out ? `<span class="left2 ${n < 50 ? 'down' : ''}">${R.house.pic('seat', 18)}${n}<small>/100</small></span>` : ''}</h2>` +
      list.map(o => { const l = law(o.law), st = l && l.steps[o.to], on = S.bill && S.bill.law === o.law; return `<${out ? 'div' : 'button'} class="wish1" ${out ? '' : `data-law="${o.law}"`} aria-label="${esc(R.parties.name(S, o.party))}: ${esc(l.name)}${out ? '' : `, ${o.left} months`}">${R.partySign(o.party, 30)}<span><b>${esc(R.parties.name(S, o.party))}</b><em>${esc(l.name)}${st ? ` \u00b7 ${esc(st.name)}` : ''}</em></span>${R.gov.asker(S, o.party, o.law) ? R.figure(R.gov.asker(S, o.party, o.law) + 'Head', 26) : ''}${R.lawIcon(o.law, 32)}${out ? R.icon('close', 16) : on ? R.lawArt('gavel', 26) : `<span class="left0">${R.icon('glass', 20)}<b>${o.left}</b></span>`}</${out ? 'div' : 'button'}>`; }).join('') +
      `<div class="foot2"><button class="hall" aria-label="Government">${R.icon('people', 30)}</button><button class="ok" aria-label="Go on">${R.icon('check', 24)}</button></div></div>`;
    R.$('#over').appendChild(d);
    d.onclick = e => { const b = e.target.closest('button'); if (!b || sent || performance.now() - born < 500) return; sent = true; const to = b.className === 'hall' ? 'gov' : b.dataset.law ? 'law:' + b.dataset.law : null; end(); d.classList.add('gone'); setTimeout(() => { d.remove(); R.game.free('partner'); R.game.save(); if (to) { done(); if (!R.event.isOpen()) R.house.open(to); } else done(); }, 260); };
  }
  R.partner = {
    card, waits: S => !!S.partner,
    after(S, ev, quick) {
      const of = t => ev.filter(e => e.type === t), gone = of('gov-walk').map(e => ({ party: e.party, law: e.law, to: e.to })), warn = of('gov-warn').map(e => e.party);
      if (!quick && (gone.length || warn.length) && !S.over) { const q = S.partner || { gone: [], warn: [] }; S.partner = { gone: q.gone.concat(gone), warn: q.warn.concat(warn) }; }
    },
  };
})();
