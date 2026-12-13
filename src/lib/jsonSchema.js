import { MAX_FIELD_NAME, MAX_IMPORT_DEPTH, ROOT_ID, isRef, newNodeId, normalizeSchema, refTarget } from './schema.js';
import { schemaLimitProblem } from './validation.js';

const pointerKey = (name) => encodeURIComponent(name.replace(/~/g, '~0').replace(/\//g, '~1'));

function objectSchema(children, typeById) {
  const properties = {};
  const required = [];
  for (const c of children) {
    const key = c.name || 'untitled';
    properties[key] = nodeSchema(c, typeById);
    if (c.required) required.push(key);
  }
  const out = { type: 'object', properties };
  if (required.length) out.required = required;
  return out;
}

function nodeSchema(node, typeById) {
  let base;
  if (node.children.length) base = objectSchema(node.children, typeById);
  else if (isRef(node.type)) base = { $ref: '#/$defs/' + pointerKey((typeById.get(refTarget(node.type)) || {}).name || 'Untitled') };
  else if (node.type === 'date') base = { type: 'string', format: 'date-time' };
  else if (node.type === 'enum') base = { type: 'string', enum: (node.values || []).slice() };
  else base = { type: node.type === 'object' ? 'string' : node.type };
  return node.isList ? { type: 'array', items: base } : base;
}

function toJsonSchema(schema, title) {
  const typeById = new Map(schema.types.map((t) => [t.id, t]));
  const body = objectSchema(schema.root.children, typeById);
  const out = { $schema: 'https://json-schema.org/draft/2020-12/schema', title };
  if (schema.root.isList) Object.assign(out, { type: 'array', items: body });
  else {
    Object.assign(out, { type: 'object', properties: body.properties });
    if (body.required) out.required = body.required;
  }
  if (schema.types.length) {
    const defs = {};
    for (const t of schema.types) defs[t.name || 'Untitled'] = nodeSchema(t, typeById);
    out.$defs = defs;
  }
  return out;
}

export const formatJsonSchema = (schema, title) => JSON.stringify(toJsonSchema(schema, title), null, 2);

class SchemaImportError extends Error {}

export const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const firstType = (t) => (Array.isArray(t) ? t.find((x) => x !== 'null') : t);
export const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function unwrap(s) {
  if (!isObj(s)) return {};
  for (const k of ['anyOf', 'oneOf', 'allOf']) {
    const options = s[k];
    if (Array.isArray(options)) {
      const rest = { ...s };
      delete rest[k];
      const opt = options.find((o) => isObj(o) && firstType(o.type) !== 'null');
      return opt ? unwrap({ ...rest, ...opt }) : rest;
    }
  }
  return s;
}

export const isArraySchema = (s) =>
  firstType(s.type) === 'array' || (s.type === undefined && s.items !== undefined && s.properties === undefined);
const itemsOf = (s) => unwrap(Array.isArray(s.items) ? s.items[0] : s.items);
export const hasProps = (s) => isObj(s.properties) && Object.keys(s.properties).length > 0;

function fromJsonSchema(json, makeId) {
  makeId = makeId || newNodeId;
  if (!isObj(json)) throw new SchemaImportError('A JSON schema is an object: it starts with {.');
  const defs = {
    ...(isObj(json.definitions) ? json.definitions : {}),
    ...(isObj(json.$defs) ? json.$defs : {}),
  };
  const ids = new Map(Object.keys(defs).map((k) => [k, makeId()]));

  const refName = (ref) => {
    const m = typeof ref === 'string' ? /^#\/(?:\$defs|definitions)\/(.+)$/.exec(ref) : null;
    if (!m) return null;
    let key = m[1];
    try { key = decodeURIComponent(key); } catch (e) { /* not percent-encoded */ }
    key = key.replace(/~1/g, '/').replace(/~0/g, '~');
    return hasOwn(defs, key) ? key : null;
  };

  const refable = (d) => {
    let s = unwrap(d);
    if (isArraySchema(s)) s = itemsOf(s);
    return hasProps(s);
  };

  const plain = (type) => ({ type, isList: false, children: [] });

  const shape = (s, depth) => {
    if (depth > MAX_IMPORT_DEPTH) return plain('string');
    const r = refName(s.$ref);
    if (r) {
      if (refable(defs[r])) return { type: 'ref:' + ids.get(r), isList: isArraySchema(unwrap(defs[r])), children: [] };
      const alias = node('', defs[r], depth + 1);
      return { type: alias.type, isList: alias.isList, children: alias.children, values: alias.values };
    }
    if (Array.isArray(s.enum)) {
      return { type: 'enum', isList: false, children: [], values: s.enum.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))) };
    }
    if (hasProps(s)) {
      const props = s.properties;
      const required = Array.isArray(s.required) ? s.required : [];
      return {
        type: 'object',
        isList: false,
        children: Object.keys(props).map((k) => node(k, props[k], depth + 1, required.includes(k))),
      };
    }
    const t = firstType(s.type);
    if (t === 'string' && (s.format === 'date-time' || s.format === 'date')) return plain('date');
    return plain(t === 'number' || t === 'integer' || t === 'boolean' ? t : 'string');
  };

  const node = (name, raw, depth, required) => {
    let s = unwrap(raw);
    let isList = false;
    if (isArraySchema(s)) { isList = true; s = itemsOf(s); }
    const b = shape(s, depth);
    const out = { id: makeId(), name, type: b.type, isList: isList || b.isList, children: b.children, required: !!required };
    if (b.type === 'enum') out.values = b.values || [];
    return out;
  };

  let body = unwrap(json);
  let rootList = false;
  if (isArraySchema(body)) { rootList = true; body = itemsOf(body); }
  const r = refName(body.$ref);
  if (r) body = unwrap(defs[r]);
  const t = firstType(body.type);
  if (t !== undefined && t !== 'object' && !hasProps(body)) {
    throw new SchemaImportError(
      'The document has to be an object, or a list of objects, with fields to read into. ' +
      'This schema describes ' + (rootList ? 'a list of ' : 'a ') + String(t) + '.',
    );
  }
  const props = isObj(body.properties) ? body.properties : {};
  const required = Array.isArray(body.required) ? body.required : [];
  const schema = normalizeSchema({
    root: {
      id: ROOT_ID,
      name: typeof json.title === 'string' && json.title.trim() ? json.title.trim().slice(0, MAX_FIELD_NAME) : 'Root',
      type: 'object',
      isList: rootList,
      children: Object.keys(props).map((k) => node(k, props[k], 1, required.includes(k))),
    },
    types: Object.keys(defs).map((k) => ({ ...node(k, defs[k], 0), id: ids.get(k) })),
  });
  const problem = schemaLimitProblem(schema);
  if (problem) throw new SchemaImportError(problem);
  return schema;
}

export function parseJsonSchemaText(text, makeId) {
  let json;
  try {
    json = JSON.parse(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new SchemaImportError(
      'This is not valid JSON (' + message + '). Fix it, or discard your changes, to go back to the editor.',
    );
  }
  return fromJsonSchema(json, makeId);
}
