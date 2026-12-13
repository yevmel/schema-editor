import { isRef, refTarget } from './schema.js';

/** Where each object member sits in a JSON text: path (array of keys) → { start, end } offsets, key to value end. */
export function indexJson(text) {
  const map = new Map();
  let i = 0;
  const ws = () => { while (i < text.length && /\s/.test(text[i])) i++; };
  const str = () => {
    const s = i;
    i++;
    while (i < text.length && text[i] !== '"') { if (text[i] === '\\') i++; i++; }
    i++;
    return JSON.parse(text.slice(s, i));
  };
  const value = (path, depth) => {
    if (depth > 200) throw new Error('too deep');
    ws();
    const c = text[i];
    if (c === '{') {
      i++; ws();
      if (text[i] === '}') { i++; return; }
      for (;;) {
        ws();
        const ks = i;
        const key = str();
        ws(); i++; // the colon
        const p = path.concat([key]);
        value(p, depth + 1);
        map.set(JSON.stringify(p), { start: ks, end: i });
        ws();
        if (text[i] === ',') { i++; continue; }
        i++;
        return;
      }
    }
    if (c === '[') {
      i++; ws();
      if (text[i] === ']') { i++; return; }
      for (let k = 0; ; k++) {
        value(path.concat([k]), depth + 1);
        ws();
        if (text[i] === ',') { i++; continue; }
        i++;
        return;
      }
    }
    if (c === '"') { str(); return; }
    while (i < text.length && !/[\s,}\]]/.test(text[i])) i++;
  };
  try { value([], 0); } catch (e) { /* the text is checked elsewhere */ }
  return map;
}

/** Where each field and type is written in the generated JSON Schema: node id → path of keys. */
export function nodePaths(schema) {
  const byId = new Map();
  const walk = (nodes, base) => {
    for (const n of nodes) {
      const p = base.concat(['properties', n.name || 'untitled']);
      byId.set(n.id, p);
      if (n.children.length) walk(n.children, n.isList ? p.concat(['items']) : p);
    }
  };
  walk(schema.root.children, schema.root.isList ? ['items'] : []);
  for (const t of schema.types) {
    const p = ['$defs', t.name || 'Untitled'];
    byId.set(t.id, p);
    if (t.children.length) walk(t.children, t.isList ? p.concat(['items']) : p);
  }
  return byId;
}

/** Keeps the ids of fields and types that survive an edit of the JSON, so selection and open state stay put. */
export function adoptIds(next, prev) {
  const used = new Set();
  const pairUp = (nodes, olds) => {
    const names = new Set(nodes.map((n) => n.name));
    return nodes.map((n, i) => {
      let o = olds.find((x) => x.name === n.name && !used.has(x.id));
      if (!o && olds[i] && !names.has(olds[i].name) && !used.has(olds[i].id)) o = olds[i]; // renamed in place
      if (o) used.add(o.id);
      return { n, o };
    });
  };
  const typePairs = pairUp(next.types, prev.types);
  const typeMap = new Map(typePairs.filter((p) => p.o).map((p) => [p.n.id, p.o.id]));
  const retype = (t) => (isRef(t) && typeMap.has(refTarget(t)) ? 'ref:' + typeMap.get(refTarget(t)) : t);
  const fix = (nodes, olds) =>
    pairUp(nodes, olds).map(({ n, o }) => ({
      ...n, id: o ? o.id : n.id, type: retype(n.type), children: fix(n.children, o ? o.children : []),
    }));
  const root = { ...next.root, children: fix(next.root.children, prev.root.children) };
  const types = typePairs.map(({ n, o }) => ({
    ...n, id: o ? o.id : n.id, type: retype(n.type), children: fix(n.children, o ? o.children : []),
  }));
  return { root, types };
}
