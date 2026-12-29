var R = globalThis.R = globalThis.R || {};
// Election night and the campaign card. R.night.play(result, done): about 20 seconds, landskap by landskap from the north; .skip(): straight to the end.
// result = what R.vote.count(S) gave. It is kept in S.night until the check is tapped, so a closed page shows the same night again: R.night.resume(S, done).
// R.night.campaign(S, done): one pledge out of the open laws, or none. The votes are the player's own Sweden, and every picture says so.
// The map may help: R.map.dusk(on), R.map.light(id, party). Without them the night draws its own dark and its own signs.
(() => {
  const IN = 1400, LAST = 2700, REACH = 2500, REST = 900, ALL = 20400, FLY = 640, FLASH = 700; // ms: dusk, the last landskap, the bracket, the verdict, all of it
  const clip = (x, a, b) => Math.max(a, Math.min(b, x)), ease = f => f * f * (3 - 2 * f), sum = l => l.reduce((s, x) => s + x, 0), esc = s => R.esc(s);
  const put = (e, h) => { if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }, game = (f, ...a) => R.game && R.game[f] && R.game[f](...a), pct = x => Math.round(x * 100) + '%';
  const yours = `<span class="mine" role="img" aria-label="Your Sweden"><i></i><b>Your<br>Sweden</b></span>`;
  let el, N = null, S = null;

  // ---- the plan of a night: who reports when, and which seat falls when. Pure, so the end is always the result ----
  // Seats follow the votes counted so far and end on result.seats. In the last landskap the side that decides comes last
  function plan(s, res) {
    const at = Object.fromEntries(res.areas.map(a => [a.id, a])), list = s.areas.map(a => a.id).filter(id => at[id]).reverse(), P = R.parties.ids(s), gov = p => s.gov.includes(p); // the pack lists its landskap from the south
    const w = id => R.pops.adults(R.area(s, id)) * (at[id].voted || 1), full = Object.fromEntries(P.map(p => [p, sum(list.map(id => w(id) * at[id].shares[p])) || 1])), cum = Object.fromEntries(P.map(p => [p, 0])), had = Object.fromEntries(P.map(p => [p, 0]));
    const n = list.length, slow = i => i < 2 ? 1.75 : i >= n - 4 ? 1.7 + (i - n + 4) * 0.35 : 1, unit = (ALL - IN - LAST - REACH - REST) / sum(list.slice(0, -1).map((_, i) => slow(i))), seats = []; let t = IN;
    const calls = list.map((id, i) => {
      const last = i === n - 1, dur = last ? LAST : unit * slow(i), got = [];
      for (const p of P) { cum[p] += w(id) * at[id].shares[p]; let to = last ? res.seats[p] : Math.min(res.seats[p], Math.floor(res.seats[p] * cum[p] / full[p] + 1e-9)); for (; had[p] < to; had[p]++) got.push(p); }
      if (last) got.sort((a, b) => res.held ? gov(a) - gov(b) : gov(b) - gov(a)); else got.sort((a, b) => (hash(id + a) - hash(id + b)));
      got.forEach((p, j) => { const f = got.length > 1 ? j / (got.length - 1) : 0; seats.push({ p, id, man: voter(s, id, p, seats.length), t: t + 90 + (last ? (dur - FLY - 150) * f ** 0.8 : dur * 0.6 * f) }); });
      const c = { id, t, dur, gained: at[id].gained, n: got.length }; t += dur; return c;
    });
    return { calls, seats, order: [...P.filter(gov), ...P.filter(p => !gov(p))], reach: t, verdict: t + REACH, end: t + REACH + REST, at };
  }
  const hash = x => { let h = 7; for (const c of x) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return (h ^ h >>> 15) >>> 0; };
  const crowd = (s, id, p) => { const a = R.area(s, id); return R.pops.KEYS.map(k => [k, a.pops[k].n * (a.pops[k].vote ? a.pops[k].vote[p] : s.support[p][k])]).sort((x, y) => y[1] - x[1]); }; // who voted for it there, the most first
  const voter = (s, id, p, i) => { const l = crowd(s, id, p); let x = (i * 0.618 + 0.3) % 1 * sum(l.map(x => x[1])), j = 0; while (j < l.length - 1 && x > l[j][1]) x -= l[j++][1]; return l[j][0]; };

  // ---- drawing ----
  const slots = (() => { const rad = [168, 148, 128, 108, 88], t = sum(rad), n = rad.map(r => Math.round(100 * r / t)); n[0] += 100 - sum(n); return rad.flatMap((r, i) => Array.from({ length: n[i] }, (_, j) => ({ r, a: j / (n[i] - 1) }))).sort((x, y) => x.a - y.a || y.r - x.r); })();
  const sprites = {};
  function sprite(name, px) {
    const id = name + '/' + px; if (sprites[id]) return sprites[id]; const [what, a] = name.split(':'), src = what === 'man' ? R.figure.cells(a + 'Tiny') : R.lawArt.cells(a) || R.lawArt.cells('p0'), rows = what === 'man' ? src.rows.slice(0, 7) : src.rows, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.max(...rows.map(r => r.length)) * px; c.height = rows.length * px; rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') { g.fillStyle = src.ink[k]; g.fillRect(x * px, y * px, px, px); } })); return sprites[id] = c;
  }
  const stars = Array.from({ length: 46 }, (_, i) => [hash('x' + i) % 997 / 997, hash('y' + i) % 991 / 991, hash('z' + i) % 7]);
  function draw() {
    const c = N.cv, W = el.clientWidth, H = el.clientHeight, D = Math.min(3, devicePixelRatio || 1), g = N.g, t = N.t, calm = N.calm; if (!W) return;
    if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
    const top = N.top, sky = N.sky, u = Math.min((W / 2 - 14) / 184, (sky - top - 34) / 196), X = W / 2, Y = sky - 24, on = clip(t / IN, 0, 1), P = N.plan, last = P.calls[P.calls.length - 1], doubt = t > last.t && t < P.verdict ? 1 : 0, beat = doubt && !calm ? Math.max(0, Math.sin((t - last.t) / 1000 * Math.PI * 2 * 1.4)) ** 6 : 0;
    const pos = (r, a) => [X - Math.cos(a * Math.PI) * r * u, Y - Math.sin(a * Math.PI) * r * u], bow = (r, a, b, w, col) => { g.beginPath(); g.arc(X, Y, r * u, Math.PI * (1 + a), Math.PI * (1 + b)); g.lineWidth = w * u; g.strokeStyle = col; g.stroke(); };
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = on;
    const night = g.createLinearGradient(0, 0, 0, sky + 26); night.addColorStop(0, '#0d1c2b'); night.addColorStop(0.8, '#1b3850'); night.addColorStop(1, '#1b385000'); g.fillStyle = night; g.fillRect(0, 0, W, sky + 26);
    for (const [x, y, z] of stars) { g.globalAlpha = on * (0.25 + 0.5 * Math.abs(Math.sin(t / 900 + z))); g.fillStyle = '#f3e8d0'; g.fillRect(Math.round(x * W), Math.round(y * sky * 0.8), z ? 1.5 : 3, z ? 1.5 : 3); } g.globalAlpha = on;
    if (doubt) { const v = g.createRadialGradient(X, Y - 130 * u, 20, X, Y - 130 * u, 190 * u); v.addColorStop(0, `rgba(227,179,65,${0.16 + 0.2 * beat})`); v.addColorStop(1, 'rgba(227,179,65,0)'); g.fillStyle = v; g.fillRect(0, 0, W, sky); }
    if (beat) { g.translate(X, Y); g.scale(1 + 0.022 * beat, 1 + 0.022 * beat); g.translate(-X, -Y); }
    bow(184, 0, 1, 3, '#3d5b73');
    for (const s of slots) { const [x, y] = pos(s.r, s.a); g.fillStyle = '#34526a'; g.beginPath(); g.arc(x, y + 2 * u, 3.2 * u, 0, 7); g.fill(); } // empty chairs
    // the bracket round the government
    const mine = N.count.gov, far = mine / 100, held = N.res.held, r = clip((t - P.reach) / REACH, 0, 1), done = t >= P.verdict; if (r > 0) {
      let f = r < 0.55 ? ease(r / 0.55) * 0.86 : 0.86 + 0.14 * ease((r - 0.55) / 0.45); if (!done && !calm && r > 0.55) f += Math.sin(t / 34) * 0.006 * (1 - r) * 3; // it slows down, it trembles, it gets there
      const col = !done ? '#e3b341' : held ? '#9cc27a' : '#d9694f'; g.lineCap = 'round'; bow(184, 0, Math.max(0.002, far * f), 8, col); const [x1, y1] = pos(173, far * f), [x2, y2] = pos(196, far * f); g.lineWidth = 5 * u; g.strokeStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.lineCap = 'butt';
    }
    // the half line: it glows when somebody gets near
    const near = clip(1 - Math.abs(50 - mine) / 9, 0, 1), hit = N.cross ? clip(1 - (t - N.cross) / FLASH, 0, 1) : 0, line = done ? held ? '#9cc27a' : '#d9694f' : '#f7dc8e'; g.strokeStyle = line; g.shadowColor = line; g.shadowBlur = (6 + 22 * Math.max(near * (0.5 + 0.5 * beat), hit)) * D / 2; g.lineWidth = 2.5 + 3 * hit; g.beginPath(); g.moveTo(...pos(76, 0.5)); g.lineTo(...pos(200, 0.5)); g.stroke(); g.shadowBlur = 0;
    // the people on their chairs
    const px = Math.max(1, Math.round(2 * u * D)), men = N.men.filter(m => m.on).sort((a, b) => a.y - b.y);
    for (const m of men) {
      const own = S.gov.includes(m.p), i = sprite('man:' + m.man, px), w = i.width / D, h = i.height / D, k = m.k, s = 18 * u; let x = m.x, y = m.y;
      if (k < 1) { const [x0, y0] = m.from; x = x0 + (m.x - x0) * ease(k); y = y0 + (m.y - y0) * ease(k) - Math.sin(k * Math.PI) * 46; }
      else if (!calm) { const b = clip((t - m.t - FLY) / 220, 0, 1); y -= Math.sin(b * Math.PI) * 5; if (done && held && own) y -= Math.abs(Math.sin((t - P.verdict) / 210 - m.a * 7)) * 9 * clip(1.6 - (t - P.verdict) / 2600, 0.12, 1); if (done && !held && own) y += 2; }
      g.globalAlpha = on * (k < 1 ? 1 : done && !held && own ? 0.62 : own ? 1 : 0.66); g.fillStyle = own ? '#e3b341' : '#7e92a0'; if (k >= 1) { g.beginPath(); g.roundRect(x - s / 2, y - 6 * u, s, 15 * u, 4 * u); g.fill(); }
      g.imageSmoothingEnabled = false; const z = k < 1 ? 1.35 - 0.35 * k : 1; g.drawImage(i, x - w * z / 2, y + 5 * u - h * z, w * z, h * z);
    }
    g.globalAlpha = on;
    for (const p of P.order) { const l = N.men.filter(m => m.on && m.k >= 1 && m.p === p); if (l.length < 4) continue; const a = sum(l.map(m => m.a)) / l.length, [x, y] = pos(68, clip(a, 0.06, 0.94)), i = sprite('sign:' + p, Math.max(1, Math.round(1.4 * u * D))), w = i.width / D, h = i.height / D; g.globalAlpha = S.gov.includes(p) ? 1 : 0.6; g.drawImage(i, x - w / 2, y - h / 2, w, h); }
    g.globalAlpha = on; g.textAlign = 'center'; const jig = doubt && !calm ? Math.sin(t / 23) * 1.6 * beat : 0, big = Math.round(54 * u) + 'px'; g.font = `800 ${big} ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
    g.fillStyle = done ? held ? '#b8da98' : '#ee8a70' : '#f7dc8e'; g.fillText(mine, X + jig, Y + 3); // the government's seats
    if (done && held && !calm) for (let i = 0; i < 44; i++) { const q = (t - P.verdict) / 1000, x = hash('cx' + i) % 1000 / 1000 * W, y = -20 + (q * (70 + hash('cv' + i) % 70)) - (hash('cy' + i) % 160); if (y < 0 || y > sky + 30) continue; g.globalAlpha = clip((sky + 30 - y) / 60, 0, 1); g.fillStyle = ['#e3b341', '#f3e8d0', '#8fb6cc', '#9cc27a'][i % 4]; g.fillRect(x + Math.sin(q * 3 + i) * 7, y, 5, 5); }
    g.globalAlpha = 1; g.setTransform(D, 0, 0, D, 0, 0);
    if (N.signs) { const at = where(); for (const s of N.lit) { const q = at[s.id]; if (!q) continue; const y = q.y, f = calm ? 1 : clip((t - s.t) / 260, 0, 1), i = sprite('sign:' + s.party, Math.max(1, Math.round(1.2 * D))), z = 1 + (1 - f) * 1.6, w = i.width / D * z, h = i.height / D * z; if (y < sky + 6 || y > N.low - 12) continue; g.globalAlpha = f; if (s === N.lit[N.lit.length - 1] && !done) { g.fillStyle = '#f7dc8e55'; g.beginPath(); g.arc(q.x, y, 24 + 5 * Math.sin(t / 120), 0, 7); g.fill(); } g.imageSmoothingEnabled = false; g.drawImage(i, q.x - w / 2, y - h / 2, w, h); } g.globalAlpha = 1; }
  }
  // Where the landskap are on the page now
  function where() { try { const b = R.$('#map').getBoundingClientRect(), e = el.getBoundingClientRect(), o = R.map.probe().areas, out = {}; for (const id in o) out[id] = { x: o[id].x + b.left - e.left, y: o[id].y + b.top - e.top }; return out; } catch (x) { return {}; } }

  // ---- one step of time ----
  function place() { // everybody who has come has a chair: the government from the left, the others from the right
    const P = N.plan, own = P.order.filter(p => S.gov.includes(p)), rest = P.order.filter(p => !S.gov.includes(p)), on = p => N.men.filter(m => m.on && m.p === p); let i = 0; for (const p of own) for (const m of on(p)) m.slot = i++;
    N.count = { gov: 0, all: 0, by: Object.fromEntries(P.order.map(p => [p, 0])) }; for (const m of N.men) if (m.on && m.k >= 1) { N.count.all++; N.count.by[m.p]++; if (S.gov.includes(m.p)) N.count.gov++; }
    i = 99; for (const p of rest.slice().reverse()) for (const m of on(p)) m.slot = i--;
  }
  function step(dt) {
    const P = N.plan, was = N.t, t = N.t = Math.min(P.end + 9e6, N.t + dt * N.speed), W = el.clientWidth, u = Math.min((W / 2 - 14) / 184, (N.sky - N.top - 34) / 196), Y = N.sky - 24;
    for (const c of P.calls) if (c.t <= t && !c.said) { c.said = true; N.now = c; if (R.map && R.map.light) R.map.light(c.id, c.gained); N.lit.push({ id: c.id, party: c.gained, t: c.t }); if (!N.skipped) { call(c); look(c.id); } }
    let at = null; const near = N.men.filter(m => !m.on && m.t <= t); for (const m of near) { at = at || where(); const q = at[m.id] || { x: W / 2, y: (N.sky + N.low) / 2 }; m.on = true; m.from = [q.x, clip(q.y, N.sky + 20, N.low - 6)]; m.x = null; }
    for (const m of N.men) if (m.on) m.k = N.calm ? 1 : clip((t - m.t) / FLY, 0, 1);
    const had = N.count.gov; place(); if (had < 50 && N.count.gov >= 50 && !N.cross) N.cross = t;
    const f = N.calm || N.skipped ? 1 : 1 - Math.exp(-dt * N.speed / 110);
    for (const m of N.men) if (m.on) { const q = slots[m.slot], first = m.x === null; m.r = first ? q.r : m.r + (q.r - m.r) * f; m.a = first ? q.a : m.a + (q.a - m.a) * f; m.x = W / 2 - Math.cos(m.a * Math.PI) * m.r * u; m.y = Y - Math.sin(m.a * Math.PI) * m.r * u; }
    score(); if (was < P.verdict && t >= P.verdict) verdict(); if (was < P.end && t >= P.end) finish();
  }
  function frame(now) { if (!N) return; const dt = Math.min(250, Math.max(0, now - N.last)); N.last = now; step(dt); draw(); N.raf = requestAnimationFrame(frame); } // a hidden page sleeps, and so does the night
  function look(id) { if (!R.map || !R.map.scrollTo) return; const q = where()[id]; if (!q || q.y < N.sky + 30 || q.y > N.low - 40) R.map.scrollTo(id, N.calm); }

  // ---- the panel below ----
  function call(c) {
    const a = R.area(S, c.id), l = crowd(S, c.id, c.gained).slice(0, 4).map(x => x[0]);
    put(q('.call'), `<span class="who">${l.map((k, i) => `<i style="--i:${i}">${R.figure(k + 'Head', 34)}<s>${R.icon(R.pops.face ? R.pops.face(a, k) : a.pops[k].face, 17)}</s></i>`).join('')}</span><span class="tell"><b>${esc(a.name)}</b><em>${R.icon('up', 8)}${R.partySign(c.gained, 22)}${esc(R.parties.name(S, c.gained))}</em></span>`);
    const e = q('.call'); e.classList.remove('pop1'); void e.offsetWidth; e.classList.add('pop1');
  }
  const q = s => el.querySelector(s), order = () => N.plan.order;
  // Five parties: seats so far; at the end with what they won or lost; or the votes of one landskap, now and last time
  function score() {
    const n = N.count.by, end = N.t >= N.plan.verdict, a = N.see && N.plan.at[N.see], old = a && S.votesWas && S.votesWas[N.see];
    put(q('.score'), order().map(p => { const d = a ? old ? Math.round(a.shares[p] * 100) - Math.round(old[p] * 100) : 0 : end ? N.res.seats[p] - (N.res.seatsWas[p] || 0) : 0; return `<span class="${S.gov.includes(p) ? 'own' : ''}" data-party="${p}" aria-label="${esc(R.parties.name(S, p))} ${a ? pct(a.shares[p]) : n[p] + ' seats'}${old ? ', last time ' + pct(old[p]) : ''}">${R.partySign(p, 30)}<b>${a ? pct(a.shares[p]) : n[p]}</b><small class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d ? R.icon(d > 0 ? 'up' : 'down', 7) + Math.abs(d) : a || end ? '\u00b10' : ''}</small></span>`; }).join(''));
  }
  function verdict() {
    const held = N.res.held; el.classList.add(held ? 'held' : 'lost'); N.see = null; told(); reasons();
  }
  function told() { const held = N.res.held, n = N.count.gov; put(q('.call'), `<span class="crown">${R.trustCrown(held ? 4 : 0, 46)}</span><span class="tell v"><b>${held ? 'Your government holds' : 'Your government falls short'}</b><em><u>${n}</u>${R.icon('crown', 16)}<u class="them">${100 - n}</u></em></span>`); }
  // Why: the three that moved most, each a kind, its reason and the seats it gave or took. Then one thing to do now; a tap goes there
  const WHY = { mood: ['Mood', () => R.icon('heart', 18)], tired: ['Tired', () => R.icon('glass', 18)], pledge: ['Pledge', () => R.lawArt('ribbon', 20)], law: ['Laws', () => R.lawArt('gavel', 20)], tour: ['Tour', () => R.house.pic('horn', 16)] };
  function reasons() {
    const l = (N.res.why || []).filter(x => WHY[x.why] && Math.round(x.seats)), n = N.res.next, law = n && n.law && R.LAWS.find(x => x.id === n.law), head = k => R.figure(k + 'Head', 30), name = k => R.POPS.find(p => p.id === k).name; if (!l.length && !n) return;
    put(q('.because'), l.map(x => `<span class="${x.seats > 0 ? 'win' : 'loss'}" role="img" aria-label="${esc(name(x.kind))}, ${WHY[x.why][0]}, ${R.signed(x.seats)} seats">${head(x.kind)}<i>${WHY[x.why][1]()}<em>${WHY[x.why][0]}</em></i><b>${R.signed(x.seats)}${R.house.pic('seat', 14)}</b></span>`).join('')); q('.because').hidden = !l.length;
    if (n) put(q('.then'), n.do === 'form' ? `${R.icon('people', 26)}<span class="signs">${n.set.map(p => R.partySign(p, 24)).join('')}</span>` : law ? `${R.lawIcon(law.id, 30)}<span><b>${esc(law.name)}</b><em>${esc(law.steps[n.to].name)}</em></span>${head(n.kind)}` : `${R.figure(n.kind + 'Head', 34)}<span><b>${esc(name(n.kind))}</b></span>${R.icon(R.pops.nation(S, n.kind).face, 22)}`);
    if (n) { q('.then').hidden = false; q('.then').setAttribute('aria-label', n.do === 'form' ? 'Form a government' : law ? esc(law.name) : esc(name(n.kind))); } size(); // the panel grew: the map ends higher
  }
  function finish() { el.classList.add('done'); q('.ok').disabled = false; }
  function pick(id) { // after the verdict: the votes of one landskap
    N.see = id && N.see !== id ? id : null; if (N.see) put(q('.call'), `<span class="crown">${R.icon('people', 40)}</span><span class="tell"><b>${esc(R.area(S, N.see).name)}</b><em>${N.plan.at[N.see].voted ? `${R.icon('people', 16)}${pct(N.plan.at[N.see].voted)}` : ''}</em></span>`); else told(); score();
  }
  function tap(e) {
    if (!N) return; if (e.target.closest('.ok')) { if (N.t >= N.plan.end) close(); return; } if (e.target.closest('.then')) { if (N.t >= N.plan.end) close(N.res.next); return; } if (e.target.closest('.fast')) return R.night.skip();
    { const y = e.target.closest('.year'); if (y && y.dataset.fact && N.t >= N.plan.verdict) return R.event.facts([y.dataset.fact]); }
    if (N.t >= N.plan.verdict) { const b = R.$('#map').getBoundingClientRect(), y = e.clientY; pick(y > N.sky && y < N.low && R.map && R.map.hit ? R.map.hit(e.clientX - b.left, y - b.top) : null); return; }
    if (N.speed === 1) N.speed = 2; else R.night.skip(); // a tap doubles the speed, another goes to the end
  }
  function size() { const h = el.clientHeight, t = parseFloat(getComputedStyle(el).paddingTop) || 0; N.top = t; N.low = q('.under').offsetTop; document.body.style.setProperty('--low', h - N.low + 'px'); /* the map ends where the panel begins */ N.sky = Math.min(t + Math.round(h * 0.4), t + el.clientWidth * 0.86); }
  function close(go) {
    const d = N.done, n = N; cancelAnimationFrame(N.raf); removeEventListener('resize', size); N = null; delete S.night; el.classList.add('gone'); document.body.classList.remove('night'); document.body.style.removeProperty('--low'); if (R.map && R.map.dusk) R.map.dusk(false); if (R.$('#bar')) R.$('#bar').inert = false;
    const e = el; setTimeout(() => e.remove(), 320); game('free', 'night'); game('save'); if (R.vote.truth(S)) game('say', [{ type: 'truth', area: null }]); if (d) d(n.res, go); // your night first, then how it really went
  }

  // ---- the campaign: one pledge ----
  function campaign(s, done) {
    S = s; const ev = S.tour ? [] : R.vote.campaign(S).events; S.night = { campaign: true }; game('hold', 'campaign'); game('save'); if (ev.length) game('say', ev);
    const open = R.laws.open(S), d = document.createElement('div'); let at = null, sent = false; d.className = 'veil camp'; const law = id => R.LAWS.find(l => l.id === id), $ = x => d.querySelector(x), born = performance.now();
    d.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="Campaign"><div class="rally"><span class="flags">${S.gov.map(p => `<i>${R.partySign(p, 30)}</i>`).join('')}</span>${yours}<span class="folk0"></span></div><div class="owe"></div><div class="vows">${open.map((x, i) => `<button class="vow" data-i="${i}" aria-pressed="false" aria-label="${x.to === S.law[x.law].at ? 'Renew ' : ''}${esc(law(x.law).name)}: ${esc(law(x.law).steps[x.to].name)}">${R.lawIcon(x.law, 30)}<span><b>${esc(law(x.law).name)}</b><em>${esc(law(x.law).steps[x.to].name)}</em></span></button>`).join('')}</div><div class="foot2"><button class="none" aria-label="No pledge">${R.icon('close', 18)}</button><button class="ok" aria-label="Pledge" disabled>${R.lawArt('ribbon', 34)}${R.icon('check', 24)}</button></div></div>`;
    put($('.mine i'), R.icon('crown', 12));
    const show = () => {
      const f = at && R.gov.feel(S, at.law, at.to), T = R.LAWTUNE, price = at && Math.round(R.laws.price(S, at.law, at.to)); for (const b of d.querySelectorAll('.vow')) { const on = open[b.dataset.i] === at; b.classList.toggle('in', on); b.setAttribute('aria-pressed', on); }
      if (!$('.folk0').firstChild) $('.folk0').innerHTML = R.POPS.map(p => `<span data-pop="${p.id}">${R.figure(p.id, 62)}<b></b></span>`).join('');
      for (const e of d.querySelectorAll('.folk0 span')) { const v = f ? f[e.dataset.pop] : 0, n = Math.min(3, Math.ceil(Math.abs(v))); e.className = v > 0.01 ? 'win' : v < -0.01 ? 'lose' : f ? 'cold' : ''; e.style.setProperty('--n', n); put(e.querySelector('b'), Math.abs(v) > 0.01 ? R.icon(v > 0 ? 'up' : 'down', 8).repeat(n) : ''); e.setAttribute('aria-label', R.POPS.find(p => p.id === e.dataset.pop).name + (v > 0.01 ? ' for' : v < -0.01 ? ' against' : '')); }
      put($('.owe'), at ? `<span>${R.lawArt('ribbon', 24)}${R.icon('glass', 17)}<b>${T.promise}</b></span><span>${R.icon('check', 13)}${R.trustCrown(3, 20)}<b class="up">${R.signed(T.kept)}</b></span><span>${R.icon('close', 12)}${R.trustCrown(1, 20)}<b class="down">${R.signed(-T.broken)}</b></span><span class="fee">${R.icon('chest', 20)}${price ? `<b class="down">${R.signed(-price)}</b>` : '<b>\u00b10</b>'}</span>` : ''); $('.ok').disabled = !at; $('.ok').classList.toggle('go', !!at);
    };
    const end = x => { sent = true; delete S.night; d.classList.add('gone'); setTimeout(() => { d.remove(); game('free', 'campaign'); game('save'); if (done) done(x); }, 300); };
    d.onclick = e => { const b = e.target.closest('button'); if (!b || sent || performance.now() - born < 350) return; if (b.dataset.i) { const x = open[b.dataset.i]; at = at === x ? null : x; show(); } else if (b.className === 'none') end(null); else if (at) { const r = R.vote.pledge(S, at.law, at.to); if (!r) return; if (r.events) game('say', r.events); end(at); } };
    show(); R.$('#over').appendChild(d);
  }

  // The day of this election once it is proven, else its month with the red stamp; only the year when the reign votes in a month of its own. A tap after the verdict opens the proof
  function date() { const d = R.vote.day(S); return `<b class="year"${d ? ` data-fact="${d.fact}"` : ''}>${d ? R.event.day(d.proven ? d.date : d.date.slice(0, 7)) + (d.proven ? '' : `<i role="img" aria-label="Unchecked">${R.icon('stamp', 20)}</i>`) : S.year}</b>`; }

  R.night = {
    play(res, done) {
      if (N) return; S = R.game.S; S.night = res; game('hold', 'night'); game('save'); if (R.sheet) R.sheet.close(); if (R.folk && R.folk.close0) R.folk.close0(); if (R.house) R.house.close(true);
      el = document.createElement('section'); el.id = 'night'; el.setAttribute('aria-label', 'Election night'); const own = !(R.map && R.map.dusk);
      el.innerHTML = `${own ? '<div class="dark"></div>' : ''}<canvas aria-hidden="true"></canvas>${date()}${!R.parties.ids(S).some(p => R.parties.open(S, p)) ? '' : `<span class="open1" role="img" aria-label="Unchecked">${R.icon('stamp', 26)}</span>`}${yours}<div class="under"><div class="call" aria-live="polite"><span class="tell"><b>Election night</b></span></div><div class="score"></div><div class="because" hidden></div><div class="foot1"><button class="then" hidden></button><button class="fast" aria-label="To the result">${R.icon('play3', 22)}</button><button class="ok go" aria-label="Go on" disabled>${R.icon('check', 24)}</button></div></div>`;
      R.$('#app').appendChild(el); put(q('.mine i'), R.icon('crown', 12)); document.body.classList.add('night'); if (R.$('#bar')) R.$('#bar').inert = true;
      const P = plan(S, res), cv = q('canvas'); N = { res, done, plan: P, men: P.seats.map(x => ({ ...x, on: false, k: 0 })), t: 0, speed: 1, last: performance.now(), lit: [], signs: !(R.map && R.map.light), cv, g: cv.getContext('2d'), count: { gov: 0, all: 0, by: {} }, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
      size(); addEventListener('resize', size); el.onclick = tap; if (!own) R.map.dusk(true); if (R.map && R.map.scrollTo) R.map.scrollTo(P.calls[0].id, N.calm); place(); N.raf = requestAnimationFrame(frame);
    },
    skip() { if (!N || N.t >= N.plan.verdict) return; N.skipped = true; N.speed = 1; for (const m of N.men) if (m.t + FLY > N.plan.reach - 1) m.t = N.plan.reach - FLY; N.t = Math.max(N.t, N.plan.verdict - 1); N.plan.end = N.plan.verdict + 250; step(0); }, // the verdict comes at once
    // What a closed page left behind: the same night, or the campaign card. -> false when there is nothing
    resume(s, done) { if (!s.night) return false; if (s.night.campaign) campaign(s, done); else R.night.play(s.night, done); return true; },
    campaign, plan, isOpen: () => !!N,
    clear() { if (N) { cancelAnimationFrame(N.raf); removeEventListener('resize', size); N = null; el.remove(); document.body.classList.remove('night'); document.body.style.removeProperty('--low'); if (R.map && R.map.dusk) R.map.dusk(false); if (R.$('#bar')) R.$('#bar').inert = false; game('free', 'night'); } const c = R.$('.camp'); if (c) { c.remove(); game('free', 'campaign'); } }, // a new reign
    probe: () => N && { t: N.t, speed: N.speed, end: N.plan.end, verdict: N.plan.verdict, reach: N.plan.reach, count: { ...N.count, by: { ...N.count.by } }, on: N.men.filter(m => m.on).length, slots: N.men.filter(m => m.on).map(m => ({ p: m.p, slot: m.slot })), sky: N.sky, low: N.low, see: N.see || null, now: N.now && N.now.id, lit: N.lit.length },
  };
})();
