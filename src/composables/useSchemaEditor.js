import { computed, inject, onBeforeUnmount, provide, reactive, ref, shallowRef } from 'vue';
import {
  ROOT_ID, addField, addType, deleteNode, editValues, emptySchema, findNode, moveNode, newNodeId, renameNode,
  rootTitle, setTypeOf, toggleListOf, toggleRequiredOf, trimNames, uniqueName,
} from '../lib/schema.js';
import { loadSchemas, persistCurrent, persistSchema, removeSchema } from '../lib/storage.js';
import { schemaProblem } from '../lib/validation.js';
import { createCodeEditor } from './useCodeEditor.js';
import { useRowDrag } from './useRowDrag.js';

const KEY = Symbol('schema-editor');

/** The editor's state and actions, for any component below the one that provides it. */
export const useSchemaEditor = () => inject(KEY);

// A macrotask, not nextTick: Vue can flush while a click is still bubbling, and the row's own
// click handler would then run after the focus and take the selection back.
const after = (fn) => setTimeout(fn, 0);

/** Creates the state shared by the tree and the code editor. Call once, in the root component. */
export function provideSchemaEditor(rootEl) {
  const stored = loadSchemas();
  const currentId = ref(stored.current);
  // Every schema as it was when last left; `schema` is the live state of the open one.
  const saved = shallowRef(stored.schemas); // [{ id, schema, draft }]
  const schema = shallowRef(stored.schemas.find((s) => s.id === stored.current).schema);

  const opened = reactive(new Map()); // row key → open or closed, once the user has chosen
  const jsonError = ref(null);        // why the JSON on the right can't be read, or null
  const selectedId = ref(null);       // the field or type linked to the JSON
  const selectedKey = ref(null);      // the row it was picked from, when picked on the left
  const flashId = ref(null);
  const menu = shallowRef(null);      // { id, key, x, y }
  let saveTimer;
  let flashTimer;

  const query = (selector) => rootEl.value && rootEl.value.querySelector(selector);

  const code = createCodeEditor({
    schema,
    selectedId,
    jsonError,
    onSchemaEdited(next) {
      setSchema(next);
    },
    onInvalidText() {
      clearTimeout(saveTimer);
    },
    onCursorNode(id) {
      if (id === selectedId.value && !selectedKey.value) return;
      setSelection(id);
      code.highlight(false);
      after(() => {
        const el = query('.row.selected, .head.selected');
        if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    },
  });

  const drag = useRowDrag({
    canStart: () => !jsonError.value,
    onDrop(id, parentId, toIndex) {
      setSelection(id);
      commit(moveNode(schema.value, id, parentId, toIndex));
    },
  });

  onBeforeUnmount(() => {
    clearTimeout(saveTimer);
    clearTimeout(flashTimer);
    code.dispose();
  });

  /* ---- Selection ---- */

  function setSelection(id, key) {
    selectedId.value = id;
    selectedKey.value = key || null;
  }

  function select(id, key) {
    setSelection(id, key);
    code.highlight(true);
  }

  function isSelected(id, key, locked) {
    if (id !== selectedId.value) return false;
    return selectedKey.value ? key === selectedKey.value : !locked;
  }

  /* ---- Schema ---- */

  function save() {
    clearTimeout(saveTimer);
    if (!schemaProblem(trimNames(schema.value))) persistSchema(currentId.value, schema.value);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 600);
  }

  function setSchema(next) {
    schema.value = next;
    if (selectedId.value && !findNode(next, selectedId.value)) setSelection(null);
    scheduleSave();
  }

  /** Applies an edit made on the left, and writes it into the JSON at once. */
  function commit(next) {
    if (jsonError.value) return;
    setSchema(next);
    code.sync();
    code.highlight(true);
  }

  const toggle = (key, open) => opened.set(key, !open);
  const toggleList = (id) => commit(toggleListOf(schema.value, id));
  const toggleRequired = (id) => commit(toggleRequiredOf(schema.value, id));
  const rename = (id, name) => commit(renameNode(schema.value, id, name));
  const remove = (id) => commit(deleteNode(schema.value, id));

  function focusInput(selector) {
    after(() => {
      const input = query(selector);
      if (input) { input.focus(); input.select(); }
    });
  }
  const focusNode = (id) => focusInput('input[data-node="' + CSS.escape(id) + '"]');
  const focusValue = (id, i) => focusInput('input[data-value="' + CSS.escape(id + ':' + i) + '"]');

  function addChild(id, key) {
    if (jsonError.value) return;
    const res = addField(schema.value, id);
    opened.set(key, true);
    setSelection(res.id);
    commit(res.schema);
    focusNode(res.id);
  }

  function newType() {
    if (jsonError.value) return;
    const res = addType(schema.value);
    setSelection(res.id);
    commit(res.schema);
    focusNode(res.id);
  }

  /* ---- Switching between schemas ---- */

  const schemas = computed(() => saved.value.map((s) => ({
    id: s.id,
    name: rootTitle(s.id === currentId.value ? schema.value : s.schema),
  })));

  /** Keeps the open schema as it is, with any JSON that can't be read yet, for when it is opened again. */
  function stash() {
    code.flush();
    save();
    const left = { id: currentId.value, schema: schema.value, draft: jsonError.value ? code.text() : undefined };
    saved.value = saved.value.map((s) => (s.id === left.id ? left : s));
  }

  function show(id) {
    const next = saved.value.find((s) => s.id === id);
    currentId.value = id;
    schema.value = next.schema;
    persistCurrent(id);
    opened.clear();
    setSelection(null);
    flashId.value = null;
    closeMenu();
    jsonError.value = null;
    code.open(next.draft);
    after(() => {
      const pane = query('.left');
      if (pane) pane.scrollTop = 0;
    });
  }

  function openSchema(id) {
    if (id === currentId.value) return;
    stash();
    show(id);
  }

  function createSchema() {
    const id = newNodeId();
    const created = emptySchema(uniqueName(schemas.value, 'Untitled'));
    persistSchema(id, created);
    saved.value = [...saved.value, { id, schema: created }];
    show(id);
  }

  function newSchema() {
    stash();
    createSchema();
    focusNode(ROOT_ID); // so it can be named right away
  }

  /** Deletes a schema for good. If it was open, its neighbour opens, or a new one when none are left. */
  function deleteSchema(id) {
    const i = saved.value.findIndex((s) => s.id === id);
    const wasOpen = id === currentId.value;
    if (wasOpen) clearTimeout(saveTimer); // or the save would bring it back
    removeSchema(id);
    saved.value = saved.value.filter((s) => s.id !== id);
    if (!wasOpen) return;
    if (saved.value.length) show(saved.value[Math.min(i, saved.value.length - 1)].id);
    else createSchema();
  }

  /* ---- Enum values ---- */

  const setValue = (id, i, value) => commit(editValues(schema.value, id, (v) => { v[i] = value; return v; }));
  const removeValue = (id, i) => commit(editValues(schema.value, id, (v) => { v.splice(i, 1); return v; }));

  function addValue(id, at) {
    const node = findNode(schema.value, id);
    const i = at === undefined ? (node && node.values ? node.values.length : 0) : at;
    commit(editValues(schema.value, id, (v) => { v.splice(i, 0, ''); return v; }));
    focusValue(id, i);
  }

  /* ---- Type menu ---- */

  function openMenu(id, key, position) {
    if (jsonError.value) return;
    menu.value = { id, key, ...position };
  }

  const closeMenu = () => { menu.value = null; };

  function pickType(type) {
    const { id, key } = menu.value;
    const node = findNode(schema.value, id);
    closeMenu();
    if (!node) return;
    if (type === 'enum' && node.type !== 'enum') opened.set(key, true); // so its values can be added
    commit(setTypeOf(schema.value, id, type));
  }

  /* ---- Jump to a definition ---- */

  /** Opens the type card, and any object inside it that holds `targetId`, so the target's row is shown. */
  function openTo(type, targetId) {
    const walk = (nodes, key) => {
      for (const n of nodes) {
        if (n.id === targetId) return true;
        if (n.children.length && walk(n.children, key + '/' + n.id)) { opened.set(key + '/' + n.id, true); return true; }
      }
      return false;
    };
    opened.set('/' + type.id, true); // a type card's own key, as cardRows builds it
    if (targetId !== type.id) walk(type.children, '/' + type.id);
  }

  /** Shows the type card `id`, with `selectId` (one of its fields, or the type) selected. */
  function jump(id, selectId) {
    const node = findNode(schema.value, id);
    if (!node) return;
    closeMenu();
    openTo(node, selectId);
    flashId.value = node.id;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flashId.value = null; }, 1400);
    select(selectId);
    after(() => {
      // Bring the selected field into view; the name box is left alone, so nothing starts editing.
      const card = query('[data-type="' + CSS.escape(node.id) + '"]');
      const target = (card && card.querySelector('.row.selected, .head.selected')) || card;
      if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }

  const store = {
    schemas, currentId, openSchema, newSchema, deleteSchema,
    schema, opened, jsonError, flashId, menu, code, drag,
    select, isSelected,
    toggle, toggleList, toggleRequired, rename, remove, addChild, newType,
    setValue, addValue, removeValue, focusValue,
    openMenu, closeMenu, pickType, jump,
  };
  provide(KEY, store);
  return store;
}
