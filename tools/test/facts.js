// Rule number one: nothing goes in without proof. Run: node tools/test/facts.js [--draft]
// --draft lists open facts and passes (private play-test builds with the red stamp). Everything else still fails.
'use strict';
const J = '../../game/js/';
for (const f of ['data/sweden', 'data/pops', 'data/facts', 'data/placeholders', 'facts', 'emblems']) require(J + f + '.js');
const R = globalThis.R, draft = process.argv.includes('--draft'), bad = [], fail = (id, m) => bad.push(id + ': ' + m);
const KINDS = ['name', 'border', 'number', 'change', 'era', 'emblem'];
const COLOURS = ['gold', 'silver', 'red', 'blue', 'black', 'green']; // sheet.js knows their paint
const month = (d, end) => { // '1950' covers its whole year
  const m = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(String(d));
  return m ? +m[1] * 12 + (m[2] ? m[2] - 1 : end ? 11 : 0) : NaN;
};

// Before its record is checked an emblem is either silent or a whole draft, with a quote and an address (the Director, 29 Dec 2026; emblems.js then stamps it,
// tools/test/map.js looks). After: a blazon (or none:true) and a date. -> what is wrong with it
function emblemFaults(e, checked, sources) {
  const out = [], set = ['blazon', 'since', 'colours', 'art'].filter(k => e[k] != null);
  if (!checked && !e.none) {
    if (!set.length) return out;
    if (!(sources || []).some(q => /^https:\/\//.test(q.url || '') && q.quote)) { out.push(set.join(', ') + ' filled in with neither a check nor a quote and an address'); return out; }
    for (const k of ['blazon', 'colours', 'art']) if (e[k] == null) out.push('is a draft without ' + k);
    if (e.colours && !(e.colours.length === 2 && e.colours.every(c => COLOURS.includes(c)))) out.push('colours must be two of the six');
    return out;
  }
  if (!checked && !set.length) return out;
  if (e.none) { if (set.length) out.push('says none:true but has ' + set.join(', ')); return out; }
  if (!e.blazon) out.push('is checked with neither a blazon nor none:true');
  else if (!e.since) out.push('is checked without a since date');
  if (e.colours && !(e.colours.length === 2 && e.colours.every(c => COLOURS.includes(c)))) out.push('colours must be two of the six');
  if (e.art && !e.colours) out.push('has art but no colours');
  return out;
}
{ // the check itself, tried on made-up emblems
  const nil = { blazon: null, since: null, colours: null, art: null }, full = { blazon: 'x', since: '1900', colours: COLOURS.slice(0, 2), art: 'x' };
  const tries = [[nil, false, 0], [{ ...nil, none: true }, false, 0], [{ ...nil, blazon: 'x' }, false, 1], [{ ...nil, colours: full.colours }, false, 1], [{ ...nil, art: 'x' }, false, 1], [{ ...nil, since: '1900' }, false, 1],
    [nil, true, 1], [{ ...nil, none: true }, true, 0], [full, true, 0], [{ ...full, none: true }, true, 1], [{ ...full, colours: ['red', 'pink'] }, true, 1],
    [full, false, 1], [full, false, 0, [{ url: 'https://x', quote: 'x' }]], [{ ...full, since: null }, false, 0, [{ url: 'https://x', quote: 'x' }]], [full, false, 1, [{ url: 'https://x' }]], [{ ...full, blazon: null }, false, 1, [{ url: 'https://x', quote: 'x' }]], [{ ...full, colours: ['red', 'pink'] }, false, 1, [{ url: 'https://x', quote: 'x' }]], [{ ...full, none: true }, false, 1]];
  tries.forEach(([e, c, n, s], i) => { if (emblemFaults(e, c, s).length !== n) fail('this test', 'emblem try ' + i + ' went wrong'); });
}

// 1. Everything in a pack points to a record, and nothing unproven sits in the pack as if it were true
for (const p of Object.values(R.packs)) for (const [eid, e] of Object.entries(p.eras)) {
  const at = p.id + '/' + eid, need = (o, k, what) => { if (!o || !o[k]) fail(at + ' ' + what, 'has no ' + k); };
  need(e.start, 'fact', 'start'); need(e.end, 'fact', 'end'); need(e.allChanges, 'fact', 'allChanges');
  if (e.around) need(e.around, 'fact', 'around');
  for (const a of e.areas) { need(a, 'nameFact', a.id); need(a.people, 'fact', a.id + ' people'); need(a.shape, 'fact', a.id + ' shape'); need(a.mix, 'fact', a.id + ' mix');
    if (!a.emblem) { fail(a.id, 'has no emblem entry'); continue; }
    need(a.emblem, 'fact', a.id + ' emblem'); for (const m of emblemFaults(a.emblem, R.isChecked(a.emblem.fact), (R.fact(a.emblem.fact) || {}).sources)) fail(a.emblem.fact, m);
    for (const q of [a.emblem, ...(a.emblem.later || [])]) { if (q.art && !Object.hasOwn(R.emblem.art, q.art)) fail(a.emblem.fact, 'no drawing called ' + q.art); if (q !== a.emblem && !(q.since && q.art && q.blazon)) fail(a.emblem.fact, 'a later emblem needs since, art and blazon'); }
  }
  const pairs = e.links.map(l => [l.a, l.b].sort().join('-')); pairs.forEach((l, i) => { if (pairs.indexOf(l) !== i) fail(at, 'link ' + l + ' is there twice'); });
  for (const l of e.links) {
    need(l, 'fact', 'link ' + l.a + '-' + l.b);
    for (const id of [l.a, l.b]) if (!e.areas.some(a => a.id === id)) fail(at, 'link to unknown area ' + id);
  }
  const lo = e.start.year * 12 + e.start.month - 1, hi = e.end.year * 12 + e.end.month - 1;
  const inside = (d, id) => { if (!(month(d, true) >= lo && month(d) <= hi)) fail(id, 'date ' + d + ' is outside the era or not a date'); };
  for (const c of e.changes) { need(c, 'fact', 'change ' + c.date); if (c.type === 'merge') { need(c, 'nameFact', 'change ' + c.date); need(c, 'shapeFact', 'change ' + c.date); } inside(c.date, c.fact); }
  for (const r of R.factRefs(e)) {
    const f = R.fact(r.id), h = r.holder;
    if (!f) { fail(r.id, 'no record (used at ' + r.at + ')'); continue; }
    inside(f.date, r.id);
    if (!R.isChecked(r.id) && r.key === 'fact' && (h.value != null || h.path != null || h.labelAt != null)) fail(r.id, 'a value is in the pack before its fact is checked');
    if (R.isChecked(r.id) && r.key === 'fact' && (('value' in h && h.value == null) || ('path' in h && h.path == null))) fail(r.id, 'is checked, but its value is missing from the pack');
  }
}

// 2. The records themselves
const seen = new Set();
for (const f of R.facts) {
  if (seen.has(f.id)) fail(f.id, 'is there twice'); seen.add(f.id);
  if (!KINDS.includes(f.kind)) fail(f.id, 'unknown kind ' + f.kind);
  if (!Array.isArray(f.sources)) { fail(f.id, 'sources is not a list'); continue; }
  for (const s of f.sources) {
    if (!s.title || !s.url || !s.quote) fail(f.id, 'a source lacks its title, url or quote');
    if (/wikipedia\.org/i.test(s.url || '') && !(s.lead === true && f.kind === 'emblem')) fail(f.id, 'Wikipedia never counts as a source'); // an emblem may show where it was read: a lead, which proves nothing
    if (s.lead && s.primary) fail(f.id, 'a lead is never primary');
  }
  if (f.checked) {
    if (!f.writer) fail(f.id, 'is checked but has no writer');
    if (f.writer && f.writer === f.checked.by) fail(f.id, 'the writer is also the checker');
    if (!f.checked.by || !f.checked.on) fail(f.id, 'the check lacks a name or a date');
    if (!f.text) fail(f.id, 'is checked but has no text');
    if (f.sources.filter(s => !s.lead).length < 2) fail(f.id, 'is checked with fewer than 2 sources');
    if (!f.sources.some(s => s.primary)) fail(f.id, 'is checked without a primary source');
  }
}

// 3. Stand-ins are flagged and belong to a record
for (const [id, s] of Object.entries(R.placeholders)) {
  if (s.placeholder !== true) fail(id, 'stand-in without placeholder:true');
  if ((R.fact(id) || {}).kind === 'emblem') fail(id, 'an emblem never gets a stand-in');
  if (!R.fact(id)) fail(id, 'stand-in for a fact that does not exist');
}

const used = new Set(Object.values(R.packs).flatMap(p => R.factRefs(p).map(r => r.id)));
const open = R.facts.filter(f => !R.isChecked(f.id));
const by = {}; for (const f of open) { const k = f.id.split('-')[0]; by[k] = (by[k] || 0) + 1; }
console.log('open: ' + Object.entries(by).map(([k, v]) => v + ' ' + k).join(', '));
console.log(`${R.facts.length} facts, ${used.size} in use, ${open.length} open`);
for (const f of open) console.log(`  open  ${f.id}  (${R.factWhy(f.id) === 'sources' ? 'needs sources' : 'needs a second check'})`);
for (const b of bad) console.log('  FAIL  ' + b);
if (bad.length || (open.length && !draft)) { console.log(bad.length ? 'FAILED' : 'FAILED: open facts can\'t ship'); process.exit(1); }
console.log(draft && open.length ? 'OK for a draft with the red stamp' : 'OK');
