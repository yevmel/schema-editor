export const ROOT_ID = 'root';
export const MAX_SCHEMA_NODES = 500;
export const MAX_SCHEMA_DEPTH = 12;
export const MAX_FIELD_NAME = 80;
export const MAX_IMPORT_DEPTH = 24;
/** The schema's title, and the name of the top-level TypeScript interface: Root's name. */
export const rootTitle = (schema) => schema.root.name.trim() || 'Root';

export function newNodeId() {
  return 'n' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
}

export const isRef = (type) => typeof type === 'string' && type.startsWith('ref:');
export const refTarget = (type) => type.slice(4);

export function uniqueName(siblings, base) {
  let name = base;
  for (let i = 2; siblings.some((s) => s.name === name); i++) name = base + i;
  return name;
}

export function normalizeSchema(schema) {
  const valid = new Set(schema.types.filter((t) => t.children.length).map((t) => t.id));
  const fix = (n) => {
    const children = n.children.map(fix);
    let type = n.type;
    if (children.length) type = 'object';
    else if (type === 'object') type = 'string';
    else if (isRef(type) && !valid.has(refTarget(type))) type = 'string';
    const out = { ...n, type, required: !!n.required, children };
    if (type === 'enum') out.values = Array.isArray(n.values) ? n.values.map(String) : [];
    else delete out.values;
    return out;
  };
  return {
    root: { ...schema.root, type: 'object', children: schema.root.children.map(fix) },
    types: schema.types.map((t) => ({ ...fix(t), isList: false })), // lists are set on the fields that use a type
  };
}

export function trimNames(schema) {
  const fix = (n) => ({ ...n, name: n.name.trim(), children: n.children.map(fix) });
  return { root: fix(schema.root), types: schema.types.map(fix) };
}

/* ---- Schema tree edits ---- */

function mapNodes(nodes, id, fn) {
  return nodes.map((n) => {
    if (n.id === id) return fn(n);
    return n.children.length ? { ...n, children: mapNodes(n.children, id, fn) } : n;
  });
}

function removeNodes(nodes, id) {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children.length ? { ...n, children: removeNodes(n.children, id) } : n));
}

function updateNode(schema, id, fn) {
  return normalizeSchema({
    root: mapNodes([schema.root], id, fn)[0],
    types: mapNodes(schema.types, id, fn),
  });
}

export function findNode(schema, id) {
  const walk = (nodes) => {
    for (const n of nodes) {
      if (n.id === id) return n;
      const hit = walk(n.children);
      if (hit) return hit;
    }
    return null;
  };
  return walk([schema.root, ...schema.types]);
}

export const renameNode = (s, id, name) => updateNode(s, id, (n) => ({ ...n, name }));
export const toggleListOf = (s, id) => updateNode(s, id, (n) => ({ ...n, isList: !n.isList }));
export const toggleRequiredOf = (s, id) => updateNode(s, id, (n) => ({ ...n, required: !n.required }));
export const setTypeOf = (s, id, type) => updateNode(s, id, (n) => ({ ...n, type }));
export const editValues = (s, id, fn) => updateNode(s, id, (n) => ({ ...n, values: fn((n.values || []).slice()) }));

export function emptySchema(name) {
  return { root: { id: ROOT_ID, name, type: 'object', isList: false, children: [] }, types: [] };
}

export function addField(s, parentId) {
  const id = newNodeId();
  const schema = updateNode(s, parentId, (n) => ({
    ...n,
    children: [
      ...n.children,
      { id, name: uniqueName(n.children, 'field'), type: 'string', isList: false, required: false, children: [] },
    ],
  }));
  return { schema, id };
}

export function addType(s) {
  const id = newNodeId();
  const type = {
    id,
    name: uniqueName(s.types, 'NewType'),
    type: 'object',
    isList: false,
    children: [{ id: newNodeId(), name: 'id', type: 'string', isList: false, required: false, children: [] }],
  };
  return { schema: normalizeSchema({ ...s, types: [...s.types, type] }), id };
}

export function deleteNode(s, id) {
  return normalizeSchema({
    root: { ...s.root, children: removeNodes(s.root.children, id) },
    types: removeNodes(s.types, id),
  });
}

/** Moves a field to another place among its siblings. `toIndex` is the index in the sibling list after removal. */
export function moveNode(s, id, parentId, toIndex) {
  const reorder = (children) => {
    const from = children.findIndex((n) => n.id === id);
    if (from < 0) return children;
    const next = children.slice();
    const [node] = next.splice(from, 1);
    next.splice(Math.max(0, Math.min(toIndex, next.length)), 0, node);
    return next;
  };
  return updateNode(s, parentId, (n) => ({ ...n, children: reorder(n.children) }));
}
