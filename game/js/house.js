var R = globalThis.R = globalThis.R || {};
// The house: a hundred seats, the government you put together, nine laws, the bill on the table and the hearings.
// It only shows and passes on what you tap: every number comes from R.laws and R.gov, every party, law and group from the data.
// No party is known here by name or slot: names come from R.parties.name, and until all is proven the red stamp stays on. The seats are the player's own Sweden and say so.
(() => {
  // ---- small drawings that only the house needs; the rest is in figures-law.js ----
  const INK = { k: '#33261f', r: '#a63a2b', d: '#74251b', p: '#d98a75', c: '#f3e8d0', w: '#fffaf0', b: '#3f7396', n: '#26495f', l: '#8fb6cc', y: '#e3b341', o: '#a8771f', g: '#6b8f4e', t: '#9a6b42', u: '#6d472a', s: '#a99c88', f: '#f2c9a0' };
  const ART = {
    seat: '.kkkkkk.|.krrrrk.|.krrrrk.|.krrrrk.|kkkkkkkk|krrrrrrk|kkkkkkkk|.k....k.|.k....k.',
    horn: '.........kk|......kkkyk|...kkkyyyyk|kkkyyyyyyyk|kyyyyyyyyyk|kkkyyyyyyyk|.kukkkyyyyk|.kuk..kkkyk|.kk......kk',
    shake: 'kkk......kkk|kbbkkkkkkrrk|kbbkffffkrrk|kbbffffffrrk|kbbfkffkfrrk|kbbkfkffkrrk|kkk.kkkk.kkk',
    again: '..kkkk.k|.k....kk|k....kkk|k.......|k......k|.k....k.|..kkkk..',
    gauge: '......kk..|kkkkkkkkkk|kyyyykkcck|kyyyykkcck|kkkkkkkkkk|......kk..',
    fist: '..kkkkkkk..|.kfkfkfkfk.|.kfkfkfkfk.|kkfffffffk.|kfkkkkfffk.|kffffffffk.|.kfffffffk.|..kkkkkkk..|..kbbbbbk..|..kbbbbbk..',
  };
  const pic = (n, h) => {
    try { return R.icon(n, h); } catch (e) { if (!ART[n]) return ''; }
    const rows = ART[n].split('|'), W = Math.max(...rows.map(r => r.length)), P = {};
    rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let q = 1; while (r[x + q] === c) q++; if (c !== '.') P[c] = (P[c] || '') + `M${x} ${y}h${q}v1h-${q}z`; x += q; } });
    return `<svg class="ic ic-${n}" aria-hidden="true" width="${Math.round(h * W / rows.length)}" height="${h}" viewBox="0 0 ${W} ${rows.length}" shape-rendering="crispEdges">${Object.keys(P).map(c => `<path fill="${INK[c]}" d="${P[c]}"/>`).join('')}</svg>`;
  };
  const TINT = ['#c4b596', '#8d8678', '#d8ccb6', '#a5937c', '#756e64']; // sand and stone only: a party is known by its sign, never by a colour
  const put = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } }, esc = s => R.esc(s), clip = (x, a, b) => Math.max(a, Math.min(b, x));
  const ids0 = s => R.parties.ids(s), ids = () => ids0(S), tint = p => TINT[ids().indexOf(p) % 5], lawOf = l => R.LAWS.find(x => x.id === l), nameOf = p => R.parties.name(S, p), sign = (p, h) => R.partySign(p, h), law0 = (l, h) => R.lawIcon(l, h), popName = k => R.POPS.find(p => p.id === k).name;
  // Who votes for a party: [kind, weight], the most first; and its people: the two kinds it has most of
  const voters = p => R.POPS.map(x => [x.id, (S.support[p][x.id] || 0) * R.pops.nation(S, x.id).share]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const crew = p => R.POPS.map(x => [x.id, S.support[p][x.id] || 0]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const FACES = ['sulk', 'grumpy', 'calm', 'happy'], faceOf = p => { const l = voters(p), t = l.reduce((s, x) => s + x[1], 0) || 1; return FACES[Math.round(l.reduce((s, [k, w]) => s + FACES.indexOf(R.pops.nation(S, k).face) * w, 0) / t)] || 'calm'; };
  // What a party asks for now: its laws, each with the next step towards what it wanted
  const asks = p => (S.programme[p] || []).map(law => ({ law, to: R.gov.step(S, p, law) })).filter(x => x.to !== null && x.to !== undefined).map(x => ({ ...x, pop: R.gov.asker(S, p, x.law) }));
  // A long name breaks between its syllables: before 'parti', else a soft hyphen before a consonant with a vowel on both sides
  const soft = s => s.replace(/\S{11,}/g, w => w.replace(/([aeiouy\u00e5\u00e4\u00f6])(?=[b-df-hj-np-tv-xz][aeiouy\u00e5\u00e4\u00f6])/g, '$1\u00ad').replace(/(?<=\S{3})\u00ad?(?=parti)/, '\u00ad'));
  // Who stands behind a law: the party's sign; or, when only its voters ask for it, the head of those people and never the party
  const flag = (p, l, h) => { const k = R.gov.asker(S, p, l); return k ? R.figure(k + 'Head', h) : sign(p, h); };
  const crown = h => R.hud.crown(S.trust, h);
  const game = (f, ...a) => R.game && R.game[f] && R.game[f](...a);

  let el, S = null, on = false, tab = 'laws', set = [], at = null, bump = 0, whyOn = false, fresh = [];
  const q = s => R.$(s, el);

  // ---- the half circle: a hundred people on benches, the trust needle in the middle ----
  const H = { seats: [], key: '', needle: 0, v: 0, aim: 0, arc: 0, arcTo: 0, last: 0, raf: 0, sprites: {} };
  const slots = (() => { // a hundred places in five rows, from left to right
    const rad = [168, 148, 128, 108, 88], sum = rad.reduce((s, r) => s + r, 0), n = rad.map(r => Math.round(100 * r / sum)); n[0] += 100 - n.reduce((s, x) => s + x, 0);
    return rad.flatMap((r, i) => Array.from({ length: n[i] }, (_, j) => ({ r, a: j / (n[i] - 1) }))).sort((x, y) => x.a - y.a || y.r - x.r);
  })();
  // Governing parties sit together from the left, so the lit part can be seen reaching for the half
  const order = g => [...ids().filter(p => g.includes(p)), ...ids().filter(p => !g.includes(p))];
  const count = g => g.reduce((s, p) => s + (S.seats[p] || 0), 0);
  function sprite(name, px) { // a drawing at whole device pixels
    const id = name + px; if (H.sprites[id]) return H.sprites[id]; const [what, a] = name.split(':'), c = document.createElement('canvas'), g = c.getContext('2d');
    const src = what === 'man' ? R.figure.cells(a + 'Tiny') : R.lawArt.cells(a), rows = what === 'man' ? src.rows.slice(0, 7) : src.rows; c.width = Math.max(...rows.map(r => r.length)) * px; c.height = rows.length * px;
    rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { g.fillStyle = src.ink[k]; g.fillRect(x * px, y * px, px, px); } })); return H.sprites[id] = c;
  }
  function seat(g, quick) {
    const key = JSON.stringify(S.seats), now = performance.now(), born = H.key !== key;
    if (born) { H.key = key; H.seats = ids().flatMap(p => { const l = voters(p), t = l.reduce((s, x) => s + x[1], 0); return Array.from({ length: S.seats[p] || 0 }, (_, j) => { let x = (j * 0.618 + 0.3) % 1 * t, i = 0; while (i < l.length - 1 && x > l[i][1]) x -= l[i++][1]; return { p, j, man: l.length ? l[i][0] : 'work' }; }); }); }
    let n = 0; const off = {}; for (const p of order(g)) { off[p] = n; n += S.seats[p] || 0; }
    H.mid = {}; for (const p of ids()) if (S.seats[p]) H.mid[p] = (off[p] + S.seats[p] / 2) / 100;
    H.cuts = []; for (const p of order(g)) if (off[p] && off[p] < 100 && S.seats[p]) H.cuts.push((slots[off[p] - 1].a + slots[off[p]].a) / 2); H.half = count(g) >= 50;
    for (const m of H.seats) { const to = slots[off[m.p] + m.j], lit = g.includes(m.p) ? 1 : 0; if (born) { m.r = to.r; m.a = to.a; m.lit = 0; } m.from = { r: m.r, a: m.a, lit: m.lit }; m.to = { ...to, lit }; m.t = now + (born ? to.a * 260 : m.from.a * 140); m.far = Math.abs(to.a - m.from.a); }
    H.signs = H.signs && !born ? H.signs : { ...H.mid }; H.arcTo = count(g) / 100; H.aim = g.length ? R.gov.worth(S, g).trust : 0; H.quick = quick || matchMedia('(prefers-reduced-motion: reduce)').matches; run();
  }
  const way = d => Math.abs(d) < 1.5 ? '' : `<i class="${d > 0 ? 'up' : 'down'}">${R.icon(d > 0 ? 'up' : 'down', 7)}</i>`;
  const run = () => { if (!H.raf) { H.last = performance.now(); H.raf = requestAnimationFrame(frame); } };
  function frame(now) {
    H.raf = 0; if (!on || !el.offsetParent) return; const dt = Math.min(40, now - H.last) / 1000; H.last = now; let move = false;
    for (const m of H.seats) { if (!m.to) continue; let f = H.quick ? 1 : clip((now - m.t) / (320 + 380 * m.far), 0, 1); if (f < 1) move = true; const e = f * f * (3 - 2 * f); m.r = m.from.r + (m.to.r - m.from.r) * e; m.a = m.from.a + (m.to.a - m.from.a) * e; m.lit = m.from.lit + (m.to.lit - m.from.lit) * e; m.hop = Math.sin(f * Math.PI) * (m.far > 0.01 ? 5 : m.from.lit !== m.to.lit ? 8 : 0); }
    if (H.quick) { H.needle = H.aim; H.arc = H.arcTo; H.signs = { ...H.mid }; } else {
      for (let i = 0; i < 4; i++) { H.v += ((H.aim - H.needle) * 90 - H.v * 7.5) * dt / 4; H.needle += H.v * dt / 4; } // a spring: past the mark, and back
      H.arc += (H.arcTo - H.arc) * Math.min(1, dt * 7); for (const p in H.mid) H.signs[p] += (H.mid[p] - (H.signs[p] ?? H.mid[p])) * Math.min(1, dt * 7);
      if (Math.abs(H.aim - H.needle) > 0.05 || Math.abs(H.v) > 0.3 || Math.abs(H.arc - H.arcTo) > 0.001) move = true; else { H.needle = H.aim; H.v = 0; H.arc = H.arcTo; }
    }
    H.moving = move; draw(); if (move) H.raf = requestAnimationFrame(frame);
  }
  function draw() {
    const c = q('.hemi canvas'), box = q('.hemi'), W = box.clientWidth, h = box.clientHeight, D = Math.min(3, devicePixelRatio || 1); if (!W || !h) return;
    if (c.width !== Math.round(W * D) || c.height !== Math.round(h * D)) { c.width = Math.round(W * D); c.height = Math.round(h * D); }
    const g = c.getContext('2d'), u = Math.min((W / 2 - 13) / 179, (h - 36) / 170), X = W / 2, Y = h - 17, at = (r, a) => [X - Math.cos(a * Math.PI) * r * u, Y - Math.sin(a * Math.PI) * r * u], px = Math.max(1, Math.round(2 * u * D));
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, h); g.lineCap = 'round';
    const bow = (r, a, b, w, col) => { g.beginPath(); g.arc(X, Y, r * u, Math.PI * (1 + a), Math.PI * (1 + b)); g.lineWidth = w * u; g.strokeStyle = col; g.stroke(); };
    bow(183, 0, 1, 3, '#d9c7a0'); if (H.arc > 0.005) bow(183, 0, H.arc, 6, H.half ? '#6b8f4e' : '#e3b341'); // how far the government reaches
    g.strokeStyle = INK.k; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...at(80, 0.5)); g.lineTo(...at(188, 0.5)); g.stroke();
    for (const m of [...H.seats].sort((a, b) => b.r - a.r || a.a - b.a)) {
      const [x, y0] = at(m.r, m.a), y = y0 - (m.hop || 0), s = 17 * u, man = sprite('man:' + m.man, px), w = man.width / D, hh = man.height / D;
      g.globalAlpha = 0.34 + 0.66 * m.lit; g.fillStyle = tint(m.p); g.beginPath(); g.roundRect(x - s / 2, y - 6 * u, s, 15 * u, 4 * u); g.fill();
      g.imageSmoothingEnabled = false; g.drawImage(man, Math.round((x - w / 2) * D) / D, Math.round((y + 5 * u - hh) * D) / D, w, hh);
      g.fillStyle = m.lit > 0.5 ? '#33261f55' : '#33261f22'; g.beginPath(); g.roundRect(x - s / 2, y + 5 * u, s, 5 * u, 2 * u); g.fill(); // the bench in front
    }
    g.globalAlpha = 1; if (!H.moving) for (const a of H.cuts) { g.strokeStyle = '#6d472a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...at(80, a)); g.lineTo(...at(177, a)); g.stroke(); } // where one party ends and the next begins
    let last = -1; for (const p of Object.keys(H.signs).sort((a, b) => H.signs[a] - H.signs[b])) { if (H.signs[p] - last < 0.09) continue; last = H.signs[p]; const lit = H.sel && H.sel.includes(p), [x, y] = at(69, clip(H.signs[p], 0.07, 0.93)), i = sprite('sign:' + p, Math.max(1, Math.round(1.4 * u * D))), w = i.width / D, hh = i.height / D; g.globalAlpha = lit ? 1 : 0.4; g.drawImage(i, x - w / 2, y - hh / 2, w, hh); }
    g.globalAlpha = 1; g.lineCap = 'butt'; bow(45, 0, 1, 11, '#c9b88f'); bow(45, 0, 0.2, 11, '#a63a2b'); bow(45, 0.2, 0.35, 11, '#d9883f'); bow(45, 0.6, 1, 11, '#93b573');
    const pin = (v, r, w, col) => { const a = clip(v / 100, -0.02, 1.02), [x, y] = at(r, a), dx = Math.sin(a * Math.PI) * w * u, dy = -Math.cos(a * Math.PI) * w * u; g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(X + dx, Y + dy); g.lineTo(X - dx, Y - dy); g.fill(); };
    g.globalAlpha = 0.38; pin(H.needle, 55, 6, INK.k); g.globalAlpha = 1; { const [x, y] = at(56, clip(H.needle / 100, 0.01, 0.99)); g.fillStyle = INK.k; g.beginPath(); g.arc(x, y, 4 * u, 0, 7); g.fill(); g.fillStyle = INK.y; g.beginPath(); g.arc(x, y, 2.4 * u, 0, 7); g.fill(); } // the ghost: where it is heading
    pin(S.trust, 47, 6, INK.k); put(q('.hub'), Math.round(S.trust) + (H.sel && H.sel.length ? way(H.aim - S.trust) : '')); // one number: trust today
  }

  // What trust is made of, each part by its name
  const PART = { seat: 'Seats', horn: 'Voices', shake: 'Agree', heart: 'Mood', cup: 'No winner', people: 'Too many', chest: 'Debt' };
  const parts = w => `<div class="parts" role="img" aria-label="${w.parts.filter(p => Math.round(p.points)).map(p => PART[p.icon] + ' ' + R.signed(p.points)).join(', ')}">${w.parts.filter(p => Math.round(p.points)).map(p => `<span class="${p.points < 0 ? 'minus' : ''}" style="flex-grow:${Math.abs(p.points).toFixed(1)}"><b>${pic(p.icon, 15)}<small>${R.signed(p.points)}</small></b><em>${PART[p.icon] || ''}</em></span>`).join('')}</div>`;
  // Living is what they HAVE: gold bars and a number. How they like it is on the scale: figures and faces
  const lives = f => `<div class="have0"><em>${pic('gauge', 12)}Living</em><div class="lives">${R.POPS.map(x => { const v = Math.round(f(x.id)); return `<span class="${v ? v > 0 ? 'up' : 'down' : 'off'}" aria-label="${esc(x.name)} living ${R.signed(v)}"><s><u style="height:${Math.min(100, 20 + 10 * Math.abs(v))}%"></u>${v ? `<small>${R.signed(v)}</small>` : ''}</s>${R.figure(x.id + 'Head', 20)}</span>`; }).join('')}</div></div>`;

  // ---- law steps ----
  // Only R.laws.open says what is open. A shut step can still have a party that would open it: one that asks for it now
  const opener = (law, to) => ids().find(p => !S.gov.includes(p) && asks(p).some(x => x.law === law && x.to === to));
  // The three steps of a law as dots: lit is now, gold can be laid, a sign means that party would open it
  function dots(l, open, signs) {
    const now = S.law[l.id].at;
    return `<span class="dots">${l.steps.map((s, i) => { const o = open.some(x => x.law === l.id && x.to === i), near = Math.abs(i - now) === 1, who = signs && near && !o && opener(l.id, i), run = S.bill && S.bill.law === l.id && S.bill.to === i; return `<i class="${i === now ? o ? 'now renew' : 'now' : o ? 'open' : near ? 'shut' : 'far'}${run ? ' run' : ''}${signs && R.move && S.move && S.move.law === l.id && S.move.to === i ? ' want2' : ''}">${who ? flag(who, l.id, 20) : i === now && o ? again(signs ? 12 : 9) : ''}</i>`; }).join('')}</span>`;
  }
  // An old law can be taken again: the step it stands on is open. Its dot is worn, with a round arrow
  const isNew = (l, i) => i === S.law[l].at, again = h => pic('again', h);
  const aim = x => `<span class="ask0${x.pop ? ' folk1' : ''}">${x.pop ? R.figure(x.pop + 'Head', 22) : ''}${law0(x.law, 24)}<span class="dots mini">${lawOf(x.law).steps.map((_, i) => `<i class="${i === x.to ? 'open' : 'far'}"></i>`).join('')}</span>${isNew(x.law, x.to) ? `<b class="re">${again(9)}</b>` : ''}</span>`;
  const readings = b => `<span class="reads">${[0, 1, 2].map(i => `<span class="${i < b.step ? 'done' : ''}">${i < b.step ? R.icon('check', 13) : ''}${R.ring(i < b.step ? 1 : i === b.step ? b.p : 0, 13)}</span>`).join('')}</span>`;

  // ---- the four faces of the panel ----
  function laws() {
    const mob = R.crowd ? R.crowd.bar(S) : '', want = R.move && S.move; el.classList.toggle('crowded', !!mob);
    const open = R.laws.open(S), b = S.bill, l = b && lawOf(b.law), men = [0, 1].flatMap(i => S.gov.map(p => crew(p)[i])).filter((k, i, l) => k && l.indexOf(k) === i).slice(0, 7);
    put(q('.pane'), `<button class="table${b ? '' : ' bare'}" ${b ? `data-law="${b.law}" data-to="${b.to}"` : 'tabindex="-1"'} aria-label="${b ? `${esc(l.name)}, ${esc(l.steps[b.to].name)}, reading ${b.step + 1} of 3, ${Math.round(b.odds * 100)}%` : 'The table is empty'}"><span class="men">${men.map(k => R.figure(k + 'Head', 32)).join('')}</span>` +
      `<span class="top0">${b ? `${law0(b.law, 40)}<span class="nm"><b>${esc(l.name)}</b><em>${isNew(b.law, b.to) ? again(12) : ''}${esc(l.steps[b.to].name)}</em></span>${b.stuck ? `<span class="stuck">${R.icon('glass', 14).repeat(b.stuck)}</span>` : ''}${readings(b)}<small>${Math.round(b.odds * 100)}%</small>` : R.lawArt('gavel', 40)}</span></button>` +
      (whyOn ? `<div class="why0">${parts(R.gov.worth(S, S.gov))}</div>` : '') +
      mob + `<div class="laws">${R.LAWS.map(l => { const o = open.filter(x => x.law === l.id); return `<button class="law${o.some(x => !/trust|coins/.test(R.laws.why(S, x.law, x.to) || '')) ? ' can' : ''}${fresh.some(x => x.startsWith(l.id + ':')) ? ' fresh0' : ''}${S.law[l.id].age > (R.LAWTUNE.old || 72) ? ' worn' : ''}${want && want.law === l.id ? ' want1' : ''}" data-law="${l.id}" aria-label="${esc(l.name)}, ${esc(l.steps[S.law[l.id].at].name)}">${law0(l.id, 34)}<em>${esc(l.name)}</em>${dots(l, open, true)}${R.crowd ? R.crowd.head(S, l.id, undefined, 20) : ''}</button>`; }).join('')}</div>`);
    put(q('.foot'), `<button class="x" aria-label="Close">${R.icon('close', 16)}</button><button class="togov" aria-label="Government">${S.gov.length ? S.gov.map(p => { const o = (S.owed || []).find(o => !o.promise && o.party === p); return o && o.left <= 12 ? `<span class="late">${sign(p, 32)}<i>${R.icon('glass', 13)}${Math.max(0, o.left)}</i></span>` : sign(p, 32); }).join('') + `<span class="trust">${crown(26)}</span>` : R.icon('people', 30)}</button>`);
  }
  function builder() {
    const w = set.length ? R.gov.worth(S, set) : { trust: 0, parts: [], opens: [] }, same = same0(), was = R.laws.open(S);
    put(q('.pane'), parts(w) +
      `<div class="parties">${ids().map(p => { const inn = set.includes(p), a = asks(p), face = faceOf(p), nm = esc(nameOf(p)); return `<button class="party${inn ? ' inn' : ''}" style="--tint:${tint(p)}" data-party="${p}" aria-pressed="${inn}" aria-label="${nm}, ${S.seats[p] || 0} seats, ${face}${a.length ? ', wants ' + a.map(x => `${x.pop ? esc(popName(x.pop)) + ' want ' : ''}${esc(lawOf(x.law).name)}: ${esc(lawOf(x.law).steps[x.to].name)}`).join(' and ') : ''}"><span class="sg">${sign(p, 44)}${R.parties.open(S, p) ? `<i>${R.icon('stamp', 16)}</i>` : ''}</span><span class="mug">${R.icon(face, 22)}</span><span class="crew">${crew(p).map(k => R.figure(k + 'Head', 28)).join('')}</span><em>${soft(nm)}</em><small>${pic('seat', 13)}${S.seats[p] || 0}</small><span class="asks">${a.map(aim).join('')}</span></button>`; }).join('')}</div>` +
      `<div class="opens" role="img" aria-label="Opens ${w.opens.map(x => esc(lawOf(x.law).name)).join(', ')}">${R.LAWS.map(l => { const o = w.opens.some(x => x.law === l.id); return `<span class="${o ? 'can' : ''}${o && !was.some(x => x.law === l.id) ? ' fresh' : ''}" data-law="${l.id}">${law0(l.id, 27)}${dots(l, w.opens)}</span>`; }).join('')}</div>`);
    const wait = !same && S.govWait > 0, drop = S.bill && set.length && !w.opens.some(x => x.law === S.bill.law && x.to === S.bill.to);
    put(q('.foot'), `${must() ? '' : `<button class="ret" aria-label="Back">${R.icon('play1', 18)}</button>`}<span class="cost">${drop ? `<span class="down">${law0(S.bill.law, 22)}${R.icon('close', 12)}</span>` : ''}${wait ? `<span class="down">${R.icon('glass', 20)}<b>${S.govWait}</b></span>` : !same && S.gov.length ? `<span class="down">${crown(22)}<b>${R.signed(-(R.LAWTUNE.rebuild || 5))}</b></span>` : ''}</span><button class="ok${set.length && !same && !wait ? ' go' : ''}" aria-label="Form the government">${R.icon('check', 24)}</button>`);
  }
  const same0 = () => set.length === S.gov.length && set.every(p => S.gov.includes(p));

  function law() {
    const l = lawOf(at.law), now = S.law[l.id].at, p = R.laws.preview(S, l.id, at.to), why = R.laws.why(S, l.id, at.to), run = S.bill && S.bill.law === l.id && S.bill.to === at.to, open = R.laws.open(S), who = opener(l.id, at.to);
    const pan = d => R.POPS.map(x => [x.id, p.pops[x.id].like * d]).filter(x => x[1] > 0.01).sort((x, y) => y[1] - x[1]), side = (d, c) => { const L = pan(d), tall = el.clientHeight > 640, n = L.length > 4 ? tall ? 66 : 40 : L.length > 2 ? tall ? 82 : 52 : tall ? 118 : 64; return `<div class="pan ${c}"><span class="ps">${ids().filter(y => p.parties[y] * d > 0).map(y => `<i class="${S.gov.includes(y) ? 'inn' : ''}">${flag(y, l.id, 22)}</i>`).join('')}</span><span class="crowd0">${L.map(([k, v]) => `<i>${R.figure(k, Math.round(n + 6 * Math.min(4, v)))}${R.icon(c === 'for' ? 'happy' : 'sulk', 18)}${c === 'against' && R.handrow && R.handrow.helped(S, k) ? `<b class="prop0">${R.handIcon('open', 14)}</b>` : ''}</i>`).join('')}</span><u>${c === 'for' ? 'Likes' : 'Dislikes'}</u></div>`; };
    put(q('.scale .pans'), side(-1, 'against') + side(1, 'for')); put(q('.scale .post b'), Math.round(p.odds * 100) + '%');
    q('.scale').setAttribute('aria-label', `For: ${pan(1).map(x => popName(x[0])).join(', ')}. Against: ${pan(-1).map(x => popName(x[0])).join(', ')}. ${Math.round(p.odds * 100)}%`);
    requestAnimationFrame(() => { const t = clip((p.odds - 0.5) * 26, -11, 11), dy = Math.sin(t * Math.PI / 180) * q('.scale .beam').offsetWidth * 0.43; q('.beam').style.transform = `rotate(${t}deg)`; q('.pan.for').style.transform = `translateY(${dy}px)`; q('.pan.against').style.transform = `translateY(${-dy}px)`; });
    put(q('.pane'), `<h2>${law0(l.id, 34)}${esc(l.name)}${run ? readings(S.bill) : ''}</h2><div class="steps">${l.steps.map((s, i) => { const near = Math.abs(i - now) === 1, o = open.some(x => x.law === l.id && x.to === i), w = !o && opener(l.id, i), re = i === now && (o || w); return `<button class="step ${i === now ? re ? 'now renew' : 'now' : o ? 'open' : 'shut'}${i === at.to ? ' in' : ''}${R.move && S.move && S.move.law === l.id && S.move.to === i ? ' want2' : ''}" data-to="${i}" ${near || re ? '' : 'disabled'} aria-label="${re ? 'Renew ' : ''}${esc(s.name)}">${w ? `<span class="who0">${flag(w, l.id, 22)}</span>` : ''}<i>${re ? again(12) : ''}</i><em>${esc(s.name)}</em>${R.crowd ? R.crowd.head(S, l.id, i, 20) : ''}</button>`; }).join('')}</div>` +
      (at.to === now ? `<div class="anew" role="img" aria-label="Renew ${esc(l.steps[now].name)}"><span class="dull">${law0(l.id, 30)}</span>${again(21)}<span class="bright">${law0(l.id, 30)}</span><b>Renew</b></div>` : '') +
      lives(k => p.pops[k].living));
    // Shut: the sign of who would open it, or what is in the way
    const [pict, words] = run ? [R.lawArt('gavel', 26), 'Being read'] : why === 'shut' ? who ? [flag(who, l.id, 28), esc(R.gov.asker(S, who, l.id) ? popName(R.gov.asker(S, who, l.id)) : nameOf(who))] : [R.icon('people', 24), 'Nobody asks'] : { trust: [crown(24), 'Low trust'], coins: [R.icon('chest', 24), 'No coins'], busy: [R.lawArt('gavel', 26), 'Table busy'] }[why] || [R.icon('close', 18), ''];
    put(q('.foot'), `<button class="ret" aria-label="Back">${R.icon('play1', 18)}</button><span class="cost">${why ? '' : `<span>${R.icon('glass', 20)}<b>${p.months}</b></span>`}${p.price ? `<span class="down pay">${R.icon('chest', 20)}<b>${R.signed(-p.price)}</b></span>` : at.to !== now && p.coins < 0 && p.price === 0 ? `<span class="up free" aria-label="Free, low trust">${crown(18)}<b>Free</b></span>` : ''}<span class="${p.coins < 0 ? 'down' : p.coins > 0 ? 'up' : ''}">${R.icon('coin', 20)}<b>${R.signed1(p.coins)}</b></span></span>` +
      (why ? `<${why === 'shut' && who ? 'button' : 'span'} class="whynot${who && why === 'shut' ? ' togov' : ''}" aria-label="${words}">${pict}<em>${words}</em></${why === 'shut' && who ? 'button' : 'span'}>` : `<button class="ok go" aria-label="Lay the law on the table">${R.icon('check', 24)}</button>`));
  }

  const show = t => { tab = t; el.dataset.tab = t; R.house.refresh(S); };
  function pickLaw(id, to) {
    const n = S.law[id].at, near = [n + 1, n - 1].filter(i => lawOf(id).steps[i]), o = R.laws.open(S).find(x => x.law === id);
    whyOn = false; at = { law: id, to: to ?? (o ? o.to : near.find(i => opener(id, i)) ?? near[0]) }; for (const s of ['.beam', '.pan']) for (const e of el.querySelectorAll(s)) e.style.transform = ''; show('law');
  }
  const said = x => { if (x && x.events && x.events.length) game('say', x.events); };
  const must = () => !S.gov.length && !S.over; // a reign can't go on without a government: no way out but forming one
  const no = b => { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); };
  function click(e) {
    const b = e.target.closest('button'); if (el._slid) return; if (e.target.closest('.hub') && tab === 'laws') return R.house.why(); if (e.target.closest('.why0')) return R.house.why(false);
    if (!b) { if (e.target.closest('.hemi')) { if (tab === 'laws') R.house.open('gov'); else if (tab === 'gov') R.event.facts(R.parties.sources(S)); } return; } // the true counts behind the first seats, and the names
    const c = b.classList, d = b.dataset;
    if (d.mob) R.crowd.open(); else if (c.contains('x')) R.house.close(); else if (c.contains('ret')) back(); else if (c.contains('togov')) R.house.open('gov');
    else if (d.party) { set = set.includes(d.party) ? set.filter(p => p !== d.party) : [...set, d.party]; show('gov'); }
    else if (c.contains('step')) { at.to = +d.to; law(); } else if (d.law) pickLaw(d.law, d.to && +d.to);
    else if (c.contains('ok')) {
      if (!c.contains('go')) return no(b);
      if (tab === 'gov') said(R.gov.form(S, set.slice())); else { const x = R.laws.lay(S, at.law, at.to); if (!x) return no(b); said(x); bump = 1; }
      el.classList.remove('first'); game('save'); show('laws'); if (bump) { bump = 0; q('.table').classList.add('land'); }
    }
  }
  const back = () => { if (must()) return; if (tab === 'laws') R.house.close(); else { set = S.gov.slice(); show('laws'); } };
  function build() {
    el = document.createElement('section'); el.id = 'house'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('aria-label', 'The house'); R.$('#app').appendChild(el);
    el.innerHTML = `<div class="hemi"><canvas aria-hidden="true"></canvas><b class="hub"></b><span class="yours" role="img" aria-label="Your Sweden">${R.icon('crown', 12)}<b>Your<br>Sweden</b></span><span class="open0" role="img" aria-label="Unchecked">${R.icon('stamp', 26)}</span></div><div class="scale" role="img"><div class="post"><b></b></div><div class="beam"></div><div class="pans"></div></div><div class="pane"></div><div class="foot"></div>`;
    el.addEventListener('click', click); R.slide(el, () => on, d => { if (d === 'down') R.house.close(); else if (d === 'right') back(); });
    addEventListener('resize', () => { if (on) run(); });
  }

  // ---- a hearing: the loudest group against it stands up, and you answer. A group, not a party ----
  function hearing(s, done) {
    const h = s.hearing, b = s.bill; if (!h || !b) return done && done(); S = s;
    const p = R.laws.preview(s, b.law, b.to), G = R.GROUPS.find(g => g.id === h.group), all = Object.keys(G.of), k = all.slice().sort((x, y) => p.pops[x].like - p.pops[y].like)[0], T = R.LAWTUNE, crowd = all.filter(x => x !== k), mend = R.handrow ? R.handrow.mend(s, h.group) : T.mend;
    const d = document.createElement('div'); d.className = 'veil hear'; game('hold', 'hearing');
    const ans = (id, name, icon, body, off) => `<button class="ans" data-a="${id}" ${off ? 'disabled' : ''} aria-label="${name}">${icon}<em>${name}</em><span>${body}</span></button>`;
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="Hearing, ${esc(G.name)}"><div class="stage"><span class="flag">${pic('horn', 34)}</span><span class="behind">${Array.from({ length: 4 }, (_, i) => [...crowd, k][i % (crowd.length + 1)]).map(x => R.figure(x, 92)).join('')}</span><span class="loud">${R.figure(k, 150)}</span><span class="mug">${R.icon('sulk', 40)}</span><span class="cry">${law0(b.law, 40)}${R.icon('close', 18)}</span><span class="desk0"></span></div>` +
      `<div class="case"><b>${esc(G.name)}</b>${T.stood ? `<span class="lost0 down">${crown(20)}<b>${R.signed(-T.stood)}</b></span>` : ''}${readings(b)}<small>${Math.round(b.odds * 100)}%</small></div><div class="answers">` +
      ans('mend', 'Make up for it', R.icon('chest', 34), `${mend < T.mend ? `<s class="half0">${T.mend}</s>${R.handIcon('open', 14)}` : ''}<b class="down">${R.signed(-mend)}</b>`, R.TUNE && s.coins - mend < R.TUNE.credit) + ans('promise', 'Promise', R.lawArt('ribbon', 42), h.promise ? aim(h.promise) : '', !h.promise) +
      ans('force', 'Force', pic('fist', 36), `${crown(20)}<b class="down">${R.signed(-T.force)}</b>`) + ans('wait', 'Wait', R.icon('glass', 34), `<span class="pips">${Array.from({ length: T.stuck }, (_, i) => `<i class="${i < b.stuck ? 'on' : i === b.stuck ? 'next' : ''}"></i>`).join('')}</span>`) + `</div></div>`;
    R.$('#over').appendChild(d); const born = performance.now(); let sent = false;
    d.onclick = e => { const x = e.target.closest('.ans'); if (!x || x.disabled || sent || performance.now() - born < 500) return; const snap = R.house.before(s), y = R.laws.answer(s, x.dataset.a); if (y === false) return no(x); sent = true; if (y) R.house.after(s, snap, y.events); said(y); x.classList.add('in'); d.classList.add('gone'); setTimeout(() => { d.remove(); game('free', 'hearing'); game('save'); if (on) R.house.refresh(s); if (done) done(x.dataset.a); }, 320); };
  }

  // ---- a law passes, or falls: who cheers, who sulks, what changes, who wanted it. S.news waits for its card, also over a reload ----
  function moment(s, done) {
    const m = s.news; if (!m) return done && done(); S = s; const l = lawOf(m.law), won = m.type === 'law-pass', re = m.to === m.from, side = d => R.POPS.map(x => [x.id, m.like[x.id] * d * (won ? 1 : -1)]).filter(x => x[1] > 0.01).sort((x, y) => y[1] - x[1]).map(x => x[0]), folk = (d, face) => side(d).map((k, i) => `<i style="--i:${i}">${R.icon(face, 19)}${R.figure(k, 58)}</i>`).join('');
    const d = document.createElement('div'), born = performance.now(); let sent = false; d.className = 'veil moment' + (won ? ' won' : ' fell'); game('hold', 'moment');
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(l.name)}: ${won ? 'passed' : 'fell'}"><div class="show"><span class="rays"></span><span class="seal">${law0(m.law, 78)}<u>${R.icon(won ? 'check' : 'close', 22)}</u></span><span class="yay" role="img" aria-label="Glad: ${side(1).map(popName).join(', ')}">${folk(1, 'happy')}</span><span class="nay" role="img" aria-label="Angry: ${side(-1).map(popName).join(', ')}">${folk(-1, 'sulk')}</span></div>` +
      `<h2>${esc(l.name)}</h2><p>${re ? `${again(15)}<b>${esc(l.steps[m.to].name)}</b>` : won ? `<em>${esc(l.steps[m.from].name)}</em>${R.icon('play1', 11)}<b>${esc(l.steps[m.to].name)}</b>` : `<b class="cut0">${esc(l.steps[m.to].name)}</b>`}</p>${won ? lives(k => m.living[k]) : ''}<div class="foot3"><span class="by">${m.by.map(p => `<i class="${s.gov.includes(p) ? 'inn' : ''}" aria-label="${esc(m.ask && m.ask[p] ? popName(m.ask[p]) : nameOf(p))}">${m.ask && m.ask[p] ? R.figure(m.ask[p] + 'Head', 24) : sign(p, 24)}</i>`).join('')}</span>${won && Math.abs(m.coins) >= 0.05 ? `<span class="${m.coins < 0 ? 'down' : 'up'}">${R.icon('coin', 20)}<b>${R.signed1(m.coins)}</b></span>` : ''}<button class="ok" aria-label="Go on">${R.icon('check', 24)}</button></div></div>`;
    R.$('#over').appendChild(d); d.onclick = () => { if (sent || performance.now() - born < 600) return; sent = true; delete s.news; d.classList.add('gone'); setTimeout(() => { d.remove(); game('free', 'moment'); game('save'); if (on) R.house.refresh(s); if (done) done(); }, 260); };
  }
  const keyOf = x => x.law + ':' + x.to, look = s => { const o = s.gov.length ? R.laws.open(s).map(keyOf) : []; if (!s.openSeen) s.openSeen = o; fresh = o.filter(x => !s.openSeen.includes(x)); };

  R.house = {
    moment, pic,
    // The bill as it stands, taken before a month or an answer; and what became of it
    before(s) { const b = s.bill; if (!b) return null; const p = R.laws.preview(s, b.law, b.to), f = g => Object.fromEntries(R.POPS.map(x => [x.id, p.pops[x.id][g]])); return { law: b.law, to: b.to, from: s.law[b.law].at, like: f('like'), living: f('living'), coins: p.coins, by: ids0(s).filter(x => p.parties[x] > 0), ask: Object.fromEntries(ids0(s).map(x => [x, R.gov.asker(s, x, b.law)]).filter(x => x[1])) }; }, // ask: { party: the people behind it }
    after(s, snap, ev) { const e = snap && (ev || []).find(e => /^law-(pass|fell|dropped)$/.test(e.type) && e.law === snap.law); if (e) s.news = { type: e.type, ...snap }; },
    fresh: () => fresh.length, // laws that opened since you last looked
    why(to) { if (!on || tab !== 'laws') return; whyOn = to ?? !whyOn; laws(); },
    // want = the partners to start with, when somebody advised them
    open(t, want) {
      S = (R.game && R.game.S) || S; if (!S || S.over || (R.event && R.event.isOpen())) return; if (!el) build(); if (R.sheet) R.sheet.close(); if (R.folk) R.folk.close0();
      if (!on) { on = true; el.setAttribute('aria-hidden', 'false'); document.body.classList.add('house'); game('hold', 'house'); H.key = ''; H.needle = 0; H.v = 0; H.arc = 0; if (R.$('#bar')) R.$('#bar').inert = true; }
      if (want) set = want.filter(p => ids().includes(p)); else if (!(on && tab === 'gov' && t === 'gov')) set = S.gov.slice(); if (/^law:/.test(t || '')) return pickLaw(t.slice(4)); el.classList.toggle('first', must()); look(S); whyOn = t === 'why' && !must(); if (t === 'why') t = 'laws'; show(must() ? 'gov' : t || 'laws');
    },
    close(force) { if (!on || (!force && must())) return; on = false; whyOn = false; S.openSeen = R.laws.open(S).map(keyOf); fresh = []; el.setAttribute('aria-hidden', 'true'); document.body.classList.remove('house'); if (R.$('#bar')) R.$('#bar').inert = false; game('free', 'house'); },
    refresh(s) { S = s || S; look(S); if (!on) return; if (tab === 'law') return law(); H.sel = tab === 'gov' ? set : S.gov; q('.open0').hidden = !ids().some(p => R.parties.open(S, p)); if (tab === 'gov') builder(); else laws(); seat(H.sel); },
    isOpen: () => on, tab: () => tab, hearing,
    probe: () => ({ moving: !!H.moving, needle: H.needle, trust: S.trust, set: set.slice(), seats: H.seats.map(m => ({ party: m.p, a: m.a, lit: m.lit })) }), // for the tests
  };
})();
