import { hasOwn, hasProps, isArraySchema, isObj } from './jsonSchema.js';

const TS_SKIP = new Set([
  'type', 'properties', 'required', 'items', '$ref', 'enum', 'const', 'anyOf', 'oneOf', 'allOf',
  'additionalProperties', '$defs', 'definitions', '$schema', '$id',
]);
const TS_IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function typeIdent(name, fallback) {
  const words = String(name).match(/[A-Za-z0-9]+/g) || [];
  let id = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  if (!id) id = fallback;
  if (/^[0-9]/.test(id)) id = '_' + id;
  return id;
}

/** The facts a TypeScript type can't say, as a line comment: format, limits, description and the like. */
function schemaNotes(s, prefix) {
  if (!isObj(s)) return [];
  const notes = [];
  const types = Array.isArray(s.type) ? s.type : [s.type];
  if (types.includes('integer')) notes.push(prefix + 'integer');
  for (const k of Object.keys(s)) {
    if (TS_SKIP.has(k)) continue;
    const note = prefix + k + ': ' + JSON.stringify(s[k]);
    if (k === 'description') notes.unshift(note);
    else notes.push(note);
  }
  if (isArraySchema(s) && isObj(s.items) && !s.items.$ref && !hasProps(s.items)) {
    notes.push(...schemaNotes(s.items, prefix + 'items.'));
  }
  if (isObj(s.additionalProperties) && !s.additionalProperties.$ref && !hasProps(s.additionalProperties)) {
    notes.push(...schemaNotes(s.additionalProperties, prefix + 'values.'));
  }
  return notes;
}

/**
 * Writes TypeScript for a JSON Schema document. Returns the text and, for each property
 * and definition, the lines it takes: JSON path (as JSON text) → { a, b } (0-based lines).
 */
export function toTypeScript(json) {
  const defs = {};
  const defSource = {};
  for (const src of ['definitions', '$defs']) {
    if (isObj(json[src])) for (const k of Object.keys(json[src])) { defs[k] = json[src][k]; defSource[k] = src; }
  }
  const used = new Set();
  const claim = (base) => {
    let id = base;
    for (let i = 2; used.has(id); i++) id = base + i;
    used.add(id);
    return id;
  };
  const rootName = claim(typeIdent(json.title || 'Schema', 'Schema'));
  const defNames = new Map(Object.keys(defs).map((k) => [k, claim(typeIdent(k, 'Type'))]));

  const refName = (ref) => {
    const m = typeof ref === 'string' ? /^#\/(?:\$defs|definitions)\/(.+)$/.exec(ref) : null;
    if (!m) return 'unknown';
    let key = m[1];
    try { key = decodeURIComponent(key); } catch (e) { /* not percent-encoded */ }
    key = key.replace(/~1/g, '/').replace(/~0/g, '~');
    return defNames.get(key) || 'unknown';
  };
  const lit = (v) => (typeof v === 'string' ? JSON.stringify(v) : v === null || typeof v !== 'object' ? String(v) : 'unknown');
  const ind = (n) => '  '.repeat(n);
  const one = (text) => ({ lines: [text], marks: [] });
  const join = (parts, sep) => {
    const out = { lines: [], marks: [] };
    parts.forEach((p, i) => {
      const shift = out.lines.length ? out.lines.length - 1 : 0;
      p.marks.forEach((m) => out.marks.push({ key: m.key, a: m.a + shift, b: m.b + shift }));
      if (i === 0) out.lines.push(...p.lines);
      else {
        out.lines[out.lines.length - 1] += sep + p.lines[0];
        out.lines.push(...p.lines.slice(1));
      }
    });
    return out;
  };

  const typeOf = (raw, depth, path) => {
    const s = isObj(raw) ? raw : {};
    if (s.$ref) return one(refName(s.$ref));
    if (Array.isArray(s.enum)) return one(s.enum.map(lit).join(' | ') || 'never');
    if (hasOwn(s, 'const')) return one(lit(s.const));
    for (const k of ['anyOf', 'oneOf']) {
      if (Array.isArray(s[k]) && s[k].length) {
        const rest = { ...s };
        delete rest[k];
        return join(s[k].map((o, i) => typeOf({ ...rest, ...o }, depth, path.concat([k, i]))), ' | ');
      }
    }
    if (Array.isArray(s.allOf) && s.allOf.length) {
      return join(s.allOf.map((o, i) => typeOf(o, depth, path.concat(['allOf', i]))), ' & ');
    }
    if (Array.isArray(s.type)) {
      return join(s.type.map((t) => typeOf({ ...s, type: t }, depth, path)), ' | ');
    }
    if (isArraySchema(s)) {
      const item = typeOf(Array.isArray(s.items) ? s.items[0] : s.items, depth, path.concat(['items']));
      const last = item.lines.length - 1;
      if (last === 0 && / [|&] /.test(item.lines[0])) item.lines[0] = '(' + item.lines[0] + ')';
      item.lines[last] += '[]';
      return item;
    }
    if (s.type === 'object' || s.properties !== undefined) {
      if (hasProps(s)) return objectType(s, depth, path);
      if (isObj(s.additionalProperties)) {
        const v = typeOf(s.additionalProperties, depth, path.concat(['additionalProperties']));
        v.lines[0] = 'Record<string, ' + v.lines[0];
        v.lines[v.lines.length - 1] += '>';
        return v;
      }
      return one('Record<string, unknown>');
    }
    switch (s.type) {
      case 'string': return one('string');
      case 'number': case 'integer': return one('number');
      case 'boolean': return one('boolean');
      case 'null': return one('null');
      default: return one('unknown');
    }
  };

  const objectType = (s, depth, path) => {
    const lines = ['{'];
    const marks = [];
    const required = Array.isArray(s.required) ? s.required : [];
    for (const key of Object.keys(s.properties)) {
      const ps = s.properties[key];
      const fieldPath = path.concat(['properties', key]);
      const t = typeOf(ps, depth + 1, fieldPath);
      const start = lines.length;
      const notes = schemaNotes(ps, '');
      const comment = notes.length ? ' // ' + notes.join(', ') : '';
      const head = ind(depth + 1) + (TS_IDENT.test(key) ? key : JSON.stringify(key)) + (required.includes(key) ? '' : '?') + ': ';
      t.marks.forEach((m) => marks.push({ key: m.key, a: m.a + start, b: m.b + start }));
      if (t.lines.length === 1) lines.push(head + t.lines[0] + ';' + comment);
      else {
        lines.push(head + t.lines[0] + comment, ...t.lines.slice(1, -1), t.lines[t.lines.length - 1] + ';');
      }
      marks.push({ key: JSON.stringify(fieldPath), a: start, b: lines.length - 1 });
    }
    lines.push(ind(depth) + '}');
    return { lines, marks };
  };

  const out = [
    '// Generated from schema.json. Read-only.',
    '',
  ];
  const ranges = new Map();
  const declare = (name, raw, path, rootNotes) => {
    const s = isObj(raw) ? raw : {};
    const notes = rootNotes || schemaNotes(s, '');
    const comment = notes.length ? ' // ' + notes.join(', ') : '';
    const start = out.length;
    const t = typeOf(s, 0, path);
    const plainObject = t.lines.length > 1 && t.lines[0] === '{' && !isArraySchema(s);
    if (plainObject) {
      out.push('export interface ' + name + ' {' + comment, ...t.lines.slice(1));
    } else {
      const last = t.lines.length - 1;
      t.lines[last] += ';';
      out.push('export type ' + name + ' = ' + t.lines[0] + (last === 0 ? comment : ''), ...t.lines.slice(1));
      if (last > 0 && comment) out[start] += comment;
    }
    t.marks.forEach((m) => ranges.set(m.key, { a: m.a + start, b: m.b + start }));
    out.push('');
    return start;
  };

  const rootNotes = schemaNotes({ ...json, title: undefined }, '').filter((n) => !/^title: /.test(n));
  if (isArraySchema(json)) {
    const itemName = claim(rootName + 'Item');
    out.push('export type ' + rootName + ' = ' + itemName + '[];' + (rootNotes.length ? ' // ' + rootNotes.join(', ') : ''), '');
    declare(itemName, Array.isArray(json.items) ? json.items[0] : json.items, ['items']);
  } else {
    declare(rootName, json, [], rootNotes);
  }
  for (const k of Object.keys(defs)) {
    const start = declare(defNames.get(k), defs[k], [defSource[k], k]);
    ranges.set(JSON.stringify([defSource[k], k]), { a: start, b: out.length - 2 });
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return { text: out.join('\n') + '\n', ranges };
}
