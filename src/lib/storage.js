import { ROOT_ID, newNodeId, normalizeSchema } from './schema.js';

const INDEX_KEY = 'json-schema-editor.schemas.v1';       // { current, ids }
const SCHEMA_KEY = 'json-schema-editor.schema.v1';       // + ':' + id, one entry per schema
const SINGLE_KEY = SCHEMA_KEY;                           // where the only schema was kept before there were several
const WIDTH_KEY = 'json-schema-editor.code-width.v1';
const THEME_KEY = 'json-schema-editor.theme.v1'; // index.html reads it too

function demo() {
  return {
    root: {
      id: ROOT_ID, name: 'Root', type: 'object', isList: false,
      children: [
        { id: 'n1', name: 'title', type: 'string', isList: false, required: true, children: [] },
        { id: 'n2', name: 'date', type: 'date', isList: false, required: false, children: [] },
        { id: 'n3', name: 'amount', type: 'number', isList: false, required: false, children: [] },
        { id: 'n4', name: 'lines', type: 'ref:t1', isList: true, required: false, children: [] },
      ],
    },
    types: [
      {
        id: 't1', name: 'LineItem', type: 'object', isList: false,
        children: [
          { id: 'n5', name: 'description', type: 'string', isList: false, required: true, children: [] },
          { id: 'n6', name: 'quantity', type: 'integer', isList: false, required: false, children: [] },
          { id: 'n7', name: 'price', type: 'number', isList: false, required: false, children: [] },
        ],
      },
    ],
  };
}

function readSchema(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return normalizeSchema(JSON.parse(raw));
  } catch (e) { /* fall through */ }
  return null;
}

function readIndex() {
  try {
    const index = JSON.parse(window.localStorage.getItem(INDEX_KEY));
    if (index && Array.isArray(index.ids)) return index;
  } catch (e) { /* fall through */ }
  return { current: null, ids: [] };
}

export function persistSchema(id, schema) {
  try { window.localStorage.setItem(SCHEMA_KEY + ':' + id, JSON.stringify(schema)); return true; }
  catch (e) { return false; }
}

/** Remembers `id` as the open schema, and lists it if it is new. */
export function persistCurrent(id) {
  const { ids } = readIndex(); // read afresh: another tab may have added schemas
  try {
    window.localStorage.setItem(INDEX_KEY, JSON.stringify({ current: id, ids: ids.includes(id) ? ids : [...ids, id] }));
    return true;
  } catch (e) { return false; }
}

export function removeSchema(id) {
  const { ids, current } = readIndex();
  try {
    window.localStorage.setItem(INDEX_KEY, JSON.stringify({ current, ids: ids.filter((x) => x !== id) }));
    window.localStorage.removeItem(SCHEMA_KEY + ':' + id);
  } catch (e) { /* it stays listed after a reload */ }
}

/** Every saved schema, and the one that was open last. There is always at least one. */
export function loadSchemas() {
  const { ids, current } = readIndex();
  const schemas = ids.map((id) => ({ id, schema: readSchema(SCHEMA_KEY + ':' + id) })).filter((s) => s.schema);
  if (schemas.length) return { schemas, current: schemas.some((s) => s.id === current) ? current : schemas[0].id };

  const id = newNodeId();
  const single = readSchema(SINGLE_KEY);
  const schema = single || demo();
  const saved = persistSchema(id, schema) && persistCurrent(id);
  if (single && saved) window.localStorage.removeItem(SINGLE_KEY);
  return { schemas: [{ id, schema }], current: id };
}

export function loadCodeWidth() {
  try {
    const w = Number(window.localStorage.getItem(WIDTH_KEY));
    return w > 0 ? w : null;
  } catch (e) { return null; }
}

export function persistCodeWidth(w) {
  try {
    if (w) window.localStorage.setItem(WIDTH_KEY, String(w));
    else window.localStorage.removeItem(WIDTH_KEY);
  } catch (e) { /* the width just isn't remembered */ }
}

export function persistTheme(theme) {
  try { window.localStorage.setItem(THEME_KEY, theme); } catch (e) { /* the theme just isn't remembered */ }
}
