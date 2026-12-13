import { MAX_SCHEMA_DEPTH, isRef, refTarget } from './schema.js';
import { valueProblem } from './validation.js';

export const PRIMITIVE_TYPES = [
  { type: 'string', label: 'String' },
  { type: 'number', label: 'Number' },
  { type: 'integer', label: 'Integer' },
  { type: 'boolean', label: 'Boolean' },
  { type: 'date', label: 'Date' },
  { type: 'enum', label: 'Enum' },
];

// The colours themselves are in style.css, one set per theme.
const colourSet = (name) => ['text', 'tint', 'border'].map((part) => `var(--${name}-${part})`);
const PALETTE = ['violet', 'teal', 'amber', 'pink', 'green', 'blue'].map(colourSet);
const GREY = colourSet('grey');

export function typeTextColour(s, n) {
  if (isRef(n.type)) return typeColour(s, refTarget(n.type))[0];
  return `var(--type-${primLabel.has(n.type) ? n.type : 'string'})`;
}

export const typeColour = (s, typeId) => {
  const i = s.types.findIndex((t) => t.id === typeId);
  return i < 0 ? GREY : PALETTE[i % PALETTE.length];
};

const primLabel = new Map(PRIMITIVE_TYPES.map((p) => [p.type, p.label]));

export function cardRows(s, head, opened) {
  const typeById = new Map(s.types.map((t) => [t.id, t]));
  const rows = [];
  const walk = (nodes, depth, prefix, source, parentId, siblings) => {
    nodes.forEach((n, index) => {
      const key = prefix + '/' + n.id;
      const target = !n.children.length && isRef(n.type) ? (typeById.get(refTarget(n.type)) || null) : null;
      const isEnum = !n.children.length && n.type === 'enum';
      const expandable = isEnum || n.children.length > 0 || (!!target && target.children.length > 0 && depth < MAX_SCHEMA_DEPTH);
      const remembered = opened.get(key);
      const open = expandable && (remembered === undefined ? n.children.length > 0 : remembered);
      let nameProblemLocal = null;
      if (!source && n !== s.root) {
        if (!n.name.trim()) nameProblemLocal = 'Name is required';
        else if (siblings.filter((x) => x.name === n.name).length > 1) nameProblemLocal = 'Duplicate name at this level';
      }
      rows.push({
        kind: 'field',
        key,
        node: n,
        depth,
        locked: !!source,
        source,
        expandable,
        open,
        typeLabel: target ? target.name || 'Untitled' : (primLabel.get(n.type) || 'String'),
        nameProblem: nameProblemLocal,
        parentId,
        index,
      });
      if (open) {
        if (n.children.length) walk(n.children, depth + 1, key, source, n.id, n.children);
        else if (target) walk(target.children, depth + 1, key, target, target.id, target.children);
        else if (isEnum) {
          const values = n.values || [];
          values.forEach((value, i) => rows.push({
            kind: 'value', key: key + '#' + i, ownerKey: key, node: n, depth: depth + 1, locked: !!source, source,
            parentId: n.id, value, valueIndex: i, valueProblem: source ? null : valueProblem(values, i),
          }));
          if (!source) rows.push({ kind: 'add', key: key + '#add', ownerKey: key, node: n, depth: depth + 1, locked: false, parentId: n.id });
        }
      }
    });
  };
  walk([head], 0, '', null, head.id, head === s.root ? [s.root] : s.types);
  return rows;
}
