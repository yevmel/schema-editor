import { MAX_FIELD_NAME, MAX_SCHEMA_DEPTH, MAX_SCHEMA_NODES, ROOT_ID, isRef, refTarget } from './schema.js';

function nameProblem(name, siblings) {
  if (!name.trim()) return 'Name is required';
  if (siblings.filter((s) => s.name === name).length > 1) return 'Duplicate name at this level';
  return null;
}

/** 'empty' or 'repeat' when an enum's values can't be saved, else null. */
function enumProblem(values) {
  if (values.some((v) => !v.trim())) return 'empty';
  if (new Set(values).size !== values.length) return 'repeat';
  return null;
}

export function valueProblem(values, i) {
  if (!values[i].trim()) return 'Value is required';
  if (values.filter((v) => v === values[i]).length > 1) return 'Duplicate value';
  return null;
}

function countNodes(nodes) { return nodes.reduce((n, c) => n + 1 + countNodes(c.children), 0); }
function depthOf(nodes) { return nodes.reduce((d, c) => Math.max(d, 1 + depthOf(c.children)), 0); }

export function schemaLimitProblem(schema) {
  const count = countNodes(schema.root.children) + countNodes(schema.types);
  if (count > MAX_SCHEMA_NODES) {
    return 'The schema has ' + count + ' fields and types; at most ' + MAX_SCHEMA_NODES + ' are allowed.';
  }
  const depth = Math.max(depthOf(schema.root.children), ...schema.types.map((t) => depthOf(t.children)));
  if (depth > MAX_SCHEMA_DEPTH) {
    return 'Objects are nested ' + depth + ' levels deep; at most ' + MAX_SCHEMA_DEPTH + ' are allowed.';
  }
  return null;
}

export function schemaProblem(schema) {
  if (schema.root.id !== ROOT_ID) return 'The root has the wrong id.';
  const ids = new Set([ROOT_ID]);
  const typeIds = new Set(schema.types.map((t) => t.id));
  const check = (nodes) => {
    for (const n of nodes) {
      if (ids.has(n.id)) return 'The id ' + n.id + ' is used twice.';
      ids.add(n.id);
      if (n.name.length > MAX_FIELD_NAME) {
        return '"' + n.name.slice(0, 20) + '…" is longer than ' + MAX_FIELD_NAME + ' characters.';
      }
      if (n.name !== n.name.trim()) return '"' + n.name + '" starts or ends with a space.';
      const problem = nameProblem(n.name, nodes);
      if (problem) {
        return problem === 'Name is required'
          ? 'Every field and type needs a name.'
          : '"' + n.name + '" is used twice at one level.';
      }
      if (n.type === 'enum') {
        const problem = enumProblem(n.values || []);
        if (problem) return '"' + (n.name || 'An enum') + '" has ' + (problem === 'empty' ? 'an empty value.' : 'a repeated value.');
      }
      if (isRef(n.type) && !typeIds.has(refTarget(n.type))) {
        return '"' + n.name + '" refers to a type that does not exist.';
      }
      const nested = check(n.children);
      if (nested) return nested;
    }
    return null;
  };
  return check(schema.root.children) || check(schema.types) || schemaLimitProblem(schema);
}
