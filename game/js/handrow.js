var R = globalThis.R = globalThis.R || {};
// A helping hand, on the screen: four buttons on a people's close-up. The button alone says what it costs, how much it helps here and who minds; the tap gives it, and takes it back until the card closes.
// All rules and numbers come from R.hands. people.js, sheet.js, house.js and crowd.js ask here; without R.hands nothing of this shows.
(() => {
  const HANDS = [['teach', 'Teach'], ['move', 'Move'], ['home', 'Home'], ['listen', 'Listen']], KEYS = () => R.pops.KEYS, esc = s => R.esc(s), nameOf = k => R.folk.nameOf(k), area = (S, id) => R.area(S, id);
  let mine = null, sides = false, sw = null, asked = null; // mine: the hand given on this card, { area, pop, kind }; asked: the wish that opened it
  const on = () => !!R.hands, all = S => on() ? R.hands.list(S) : [], T = () => R.HANDTUNE;
  const same = (a, b) => !!a && !!b && a.area === b.area && a.pop === b.pop;
  // Why not, in one picture
  const free = S => Math.min(...all(S).map(x => x.left)); // months until the next of the three is free
  const NOT = { rest: p => `${R.icon('glass', 14)}${p.handRest || ''}`, coins: (p, v) => `${R.icon('chest', 14)}<b class="down">${v.cost}</b>`, kind: () => R.icon('close', 12), calm: () => R.icon('calm', 18), full: (p, v, S) => `${R.icon('glass', 14)}${free(S)}`, has: p => `${R.icon('glass', 14)}${p.handLeft}`, over: () => '' };
  const WORD = { rest: 'resting', coins: 'no coins', kind: 'not for them', calm: 'nobody is angry', full: 'three hands already', has: 'has a hand' };

  function button(S, a, k, [h, name]) {
    const p = a.pops[k], held = p.hand === h, c = R.hands.can(S, a.id, k, h), v = R.hands.preview(S, a.id, k, h) || {}, back = held && same(mine, { area: a.id, pop: k }), flag = h === 'listen' && R.crowd.leads(S, a, k), wish = asked && asked.area === a.id && asked.pop === k && asked.choice === h && !held;
    const goal = v.to && c.why !== 'kind' ? h === 'teach' ? R.figure(v.to + 'Head', 18) : '' : '';
    const land = h === 'move' && v.to ? esc((area(S, v.to) || {}).name || '') : ''; // where they go, before you pay
    const label = `${name}${v.to && c.why !== 'kind' ? ' to ' + (h === 'teach' ? nameOf(v.to) : (area(S, v.to) || {}).name) : ''}, ${held ? `${p.handLeft} months left${back ? ', take back' : ''}` : c.ok ? `${v.cost} coins, helps ${v.arrows} of 3${v.minds ? ', ' + nameOf(v.minds) + ' mind' : ''}` : (WORD[c.why] || '') + (c.why === 'full' ? `, ${free(S)} months` : c.why === 'has' ? `, ${p.handLeft} months left` : '')}${flag ? ', heard by the crowd' : ''}`;
    return `<button class="hand1${held ? ' held1' : c.ok ? '' : ' pale'}${wish ? ' wished' : ''}${land ? ' far1' : ''}" data-hand="${h}" ${c.ok || back ? '' : 'aria-disabled="true"'} aria-label="${esc(label)}"><span class="pic0">${R.handIcon(h, 32)}${held ? R.ring(p.handLeft / T().months, 21) : ''}</span>` +
      (held ? `<span class="pay0">${R.icon('glass', 13)}${p.handLeft}</span>` : c.ok ? `<span class="ups">${R.icon('up', 7).repeat(v.arrows)}</span><span class="pay0">${R.icon('coin', 13)}${v.cost}</span>` : `<span class="pay0">${(NOT[c.why] || NOT.kind)(p, v, S)}</span>`) +
      `<em>${name}</em>` + (land ? `<small>${land}</small>` : '') + (flag ? `<span class="lead0">${R.lawIcon(S.move.law, 18)}</span>` : '') + (back ? `<span class="back0">${R.house.pic('again', 14)}</span>` : '') + (goal && !held ? `<span class="goal">${goal}</span>` : '') + (v.minds && c.ok ? `<span class="minds">${R.figure(v.minds + 'Head', 20)}${R.icon('sulk', 13)}</span>` : '') + '</button>';
  }
  // The three hands of the whole country; a tap goes to the next one that is somewhere else
  function pips(S, a, k) { const l = all(S); return `<button class="pips1" data-hands="1" ${l.some(x => x.area !== a.id || x.pop !== k) ? '' : 'aria-disabled="true"'} aria-label="${l.length} of 3 hands${l.length ? ': ' + l.map(x => esc(nameOf(x.pop) + ' in ' + area(S, x.area).name)).join(', ') : ''}">${[0, 1, 2].map(i => `<i class="${l[i] ? 'on' : ''}${l[i] && l[i].area === a.id && l[i].pop === k ? ' here' : ''}">${l[i] ? R.figure(l[i].pop + 'Head', 20) : R.handIcon('open', 14)}</i>`).join('')}</button>`; }

  const H = R.handrow = {
    on, pips,
    row: (S, a, k) => on() ? `<div class="hands1" role="group" aria-label="A helping hand">${HANDS.map(h => button(S, a, k, h)).join('')}${pips(S, a, k)}</div>` : '',
    // A tap on the row of the open card. Gives, or takes back what was given here
    tap(S, id, k, b) {
      if (b.dataset.hands) { const l = all(S), i = l.findIndex(x => x.area === id && x.pop === k), x = l.length ? l[(i + 1) % l.length] : null; if (x && !same(x, { area: id, pop: k })) R.sheet.open(S, x.area, x.pop); return; }
      const h = b.dataset.hand, p = area(S, id).pops[k]; let r;
      if (p.hand === h && same(mine, { area: id, pop: k })) { r = R.hands.undo(S); if (r) mine = null; }
      else if (!p.hand) { const why = R.hands.can(S, id, k, h).why; r = !why && R.hands.give(S, id, k, h); if (r) { mine = { area: id, pop: k, kind: h }; asked = null; } else if (why === 'coins') R.hud.shake(); }
      if (!r) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); if (R.hands.can(S, id, k, h).why === 'full') { const q = b.parentNode.querySelector('.pips1'); q.classList.remove('nope'); void q.offsetWidth; q.classList.add('nope'); } return; }
      if (r.events && r.events.length) R.game.say(r.events); R.game.save(); R.sheet.refresh(S); const n = R.$(`#sheet [data-hand=${h}]`); if (n && p.hand) n.classList.add('given');
    },
    shut() { mine = asked = null; if (R.hands && R.hands.keep) R.hands.keep(); }, // the card closed: what was given stays given
    // The wish that asks for a hand opens the close-up it is about
    wish(S, id) { const q = R.asks.at(S, id); asked = on() && q && q.lever === 'hand' ? q : null; return asked && asked.pop; },
    // What a figure wears, and the small hand of one that has one
    wear: p => on() && R.figure.wears ? R.figure.wears(p) : '',
    small: p => on() && p.hand ? `<i class="hand0">${R.handIcon(p.hand, 16)}</i>` : '',
    // The crowd of small figures: the loyal in ribbons first, the angry in scarves last
    crowd(S, a, k, n, h) {
      const l = a ? [a] : S.areas, t = l.reduce((s, x) => s + x.pops[k].n, 0) || 1, part = f => l.reduce((s, x) => s + x.pops[k].n * R.hands.side(x.pops[k])[f], 0) / t, L = Math.round(n * part('loyal')), A = Math.min(n - L, Math.round(n * part('angry')));
      return Array.from({ length: n }, (_, i) => R.figure(k + 'Tiny' + (i < L ? 'Loyal' : i >= n - A ? 'Angry' : ''), h)).join('');
    },
    // For the house: does this kind have a hand anywhere, and what it costs to make up for a law when its group has one
    helped: (S, k) => all(S).some(x => x.pop === k),
    mend: (S, group) => on() ? R.hands.mend(S, group) : R.LAWTUNE.mend,
    // For the banner: a hand listens to the crowd, and its clock stands still
    listens: S => on() && R.hands.listens(S),
    // The People view: how many they are, or whose side they are on
    draw() {
      const show = on() && !!R.map.sides && R.folk.isOpen() && !!R.folk.one(); if (!show && sides) { sides = false; R.map.sides(false); } if (!sw && !show) return;
      if (!sw) { sw = document.createElement('button'); sw.id = 'sides'; R.$('#app').appendChild(sw); sw.onclick = () => { sides = !sides; R.map.sides(sides); sw._k = ''; H.draw(); }; }
      const k = show ? R.folk.one() + sides : ''; if (sw._k === k) return; sw._k = k; sw.hidden = !show; if (!show) return;
      sw.innerHTML = R.figure(R.folk.one() + 'Tiny' + 'Loyal', 27) + R.figure(R.folk.one() + 'Tiny' + 'Angry', 27); sw.setAttribute('aria-pressed', sides); sw.setAttribute('aria-label', 'Loyal and angry'); sw.classList.toggle('in', sides);
    },
  };
})();
