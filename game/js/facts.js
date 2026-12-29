var R = globalThis.R = globalThis.R || {};
(() => {
// The proof behind the history. A fact counts only with two sources and a second person's check.
R.fact = id => (R.facts || []).find(f => f.id === id) || null;

// Two sources, or one official count (a number from the state's own book, see facts data)
R.enough = f => !!f.sources && (f.sources.filter(s => !s.lead).length >= 2 || f.kind === 'number' && f.sources.some(s => s.official && s.primary));

// Why a fact can't be shown as history yet: 'missing', 'sources' or 'check'; null = checked
R.factWhy = function (id) {
  const f = R.fact(id);
  if (!f) return 'missing';
  if (!R.enough(f)) return 'sources'; // a lead only shows where something was read
  return f.checked && f.checked.by && f.checked.on ? null : 'check';
};
R.isChecked = id => R.factWhy(id) === null;

// Every { id, at, holder } a pack points to: keys 'fact' and '...Fact', at any depth
R.factRefs = function (node, at = 'pack', out = []) {
  if (!node || typeof node !== 'object') return out;
  for (const k of Object.keys(node)) {
    if (k === 'fact' || k.endsWith('Fact')) out.push({ id: node[k], key: k, at, holder: node });
    else R.factRefs(node[k], at + '.' + (node[k] && node[k].id || k), out);
  }
  return out;
};

// The checked pack entry ({ value } or { path, labelAt } ...) with placeholder:false,
// or else the stand-in with placeholder:true, or null when there is neither.
R.value = function (id) {
  if (R.isChecked(id)) {
    for (const p of Object.values(R.packs || {})) {
      const r = R.factRefs(p).find(r => r.id === id);
      if (r) return r.key === 'fact' ? { ...r.holder, placeholder: false } : { value: r.holder[r.key.slice(0, -4)], fact: id, placeholder: false };
    }
  }
  const s = (R.placeholders || {})[id];
  return s ? { ...s, fact: id, placeholder: true } : null;
};

// Facts in use that are not checked -> [{ id, why, kind, date, text }]. The red stamp shows while this has any.
R.openFacts = function (pack) {
  const packs = pack ? [typeof pack === 'string' ? R.packs[pack] : pack] : Object.values(R.packs || {});
  const ids = new Set(packs.flatMap(p => R.factRefs(p).map(r => r.id)));
  return [...ids].filter(id => !R.isChecked(id)).map(id => {
    const f = R.fact(id) || {};
    return { id, why: R.factWhy(id), kind: f.kind || null, date: f.date || null, text: f.text || null };
  });
};
})();
