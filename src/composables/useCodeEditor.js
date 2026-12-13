import { ref, watch } from 'vue';
import { adoptIds, indexJson, nodePaths } from '../lib/jsonIndex.js';
import { formatJsonSchema, isObj, parseJsonSchemaText } from '../lib/jsonSchema.js';
import { rootTitle } from '../lib/schema.js';
import { toTypeScript } from '../lib/typescript.js';
import { theme } from './useTheme.js';

/**
 * Owns the Monaco editor and its two models, schema.json and schema.d.ts.
 * Monaco objects stay out of Vue's reactivity: proxying them breaks the editor.
 */
export function createCodeEditor({ schema, selectedId, jsonError, onSchemaEdited, onInvalidText, onCursorNode }) {
  const status = ref('loading'); // 'loading' | 'ready' | 'failed'
  const tab = ref('json');       // 'json' | 'ts'
  const tsStale = ref(false);
  const copied = ref(false);

  let monaco = null;
  let editor = null;
  let disposed = false;
  let applying = false; // true while our own edits run, so they aren't read back as the user's
  let ranges = { json: new Map(), ts: new Map() };
  let idPaths = new Map();
  let editTimer = null;
  let pulseTimer;
  let copyTimer;
  const models = { json: null, ts: null };
  const viewStates = {};
  const decorations = { json: [], ts: [] };

  const generated = () => formatJsonSchema(schema.value, rootTitle(schema.value));

  const monacoTheme = () => 'schema-' + theme.value;
  watch(theme, () => { if (monaco) monaco.editor.setTheme(monacoTheme()); });

  async function mount(host) {
    let lib;
    try {
      lib = await import('../lib/monaco.js');
    } catch (e) {
      console.error(e);
      status.value = 'failed';
      return;
    }
    if (disposed) return;
    monaco = lib.monaco;
    models.json = monaco.editor.createModel(generated(), 'json');
    models.ts = monaco.editor.createModel('', 'typescript');
    editor = monaco.editor.create(host, {
      ...lib.EDITOR_OPTIONS,
      theme: monacoTheme(),
      model: models[tab.value],
      readOnly: tab.value === 'ts',
    });
    models.json.onDidChangeContent(() => {
      if (applying) return;
      clearTimeout(editTimer);
      editTimer = setTimeout(applyText, 250);
    });
    editor.onDidChangeCursorPosition((e) => {
      if (applying || jsonError.value || (e.source !== 'mouse' && e.source !== 'keyboard')) return;
      onCursorNode(nodeAt(e.position));
    });
    status.value = 'ready';
    reindex();
    highlight(false);
  }

  function dispose() {
    disposed = true;
    clearTimeout(editTimer);
    clearTimeout(pulseTimer);
    clearTimeout(copyTimer);
    if (editor) editor.dispose();
    if (models.json) models.json.dispose();
    if (models.ts) models.ts.dispose();
  }

  /** Reads back an edit that is still waiting for the typing to pause. */
  function flush() {
    if (!editTimer) return;
    clearTimeout(editTimer);
    applyText();
  }

  /** Shows another schema. `draft` is JSON text that could not be read when that schema was left. */
  function open(draft) {
    if (!editor) return;
    clearTimeout(editTimer);
    editTimer = null;
    setText(generated()); // even with a draft, so schema.d.ts has a version that worked
    monaco.editor.setModelMarkers(models.json, 'schema', []);
    reindex();
    if (draft !== undefined) {
      setText(draft);
      applyText();
    }
    delete viewStates.json;
    delete viewStates.ts;
    editor.setPosition({ lineNumber: 1, column: 1 });
    editor.setScrollPosition({ scrollTop: 0, scrollLeft: 0 });
    highlight(false);
  }

  /** Unlike replaceText, forgets the undo history: undo must not bring back another schema's text. */
  function setText(text) {
    applying = true;
    try { models.json.setValue(text); } finally { applying = false; }
  }

  const text = () => (models.json ? models.json.getValue() : generated());

  /** Replaces a model's text with a minimal edit, so scroll, cursor and undo survive. */
  function replaceText(model, text) {
    const cur = model.getValue();
    if (cur === text) return;
    let s = 0;
    while (s < cur.length && s < text.length && cur[s] === text[s]) s++;
    let e = 0;
    while (e < cur.length - s && e < text.length - s && cur[cur.length - 1 - e] === text[text.length - 1 - e]) e++;
    const a = model.getPositionAt(s);
    const b = model.getPositionAt(cur.length - e);
    applying = true;
    try {
      model.pushStackElement();
      model.pushEditOperations(
        [],
        [{ range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), text: text.slice(s, text.length - e) }],
        () => null,
      );
      model.pushStackElement();
    } finally {
      applying = false;
    }
  }

  /** Writes the schema into the JSON editor. */
  function sync() {
    if (!editor) return;
    replaceText(models.json, generated());
    reindex();
  }

  function reindex() {
    ranges.json = indexJson(models.json.getValue());
    idPaths = nodePaths(schema.value);
    regenTypes();
  }

  /** Rebuilds schema.d.ts from the JSON as it stands. Only runs while the JSON parses. */
  function regenTypes() {
    let json;
    try { json = JSON.parse(models.json.getValue()); } catch (e) { tsStale.value = true; return; }
    tsStale.value = false;
    const out = toTypeScript(isObj(json) ? json : {});
    ranges.ts = out.ranges;
    replaceText(models.ts, out.text);
  }

  /** Reads the edited JSON back into the tree. */
  function applyText() {
    editTimer = null;
    const model = models.json;
    const text = model.getValue();
    let next;
    try {
      next = parseJsonSchemaText(text);
    } catch (err) {
      let syntax = false;
      try { JSON.parse(text); } catch (e) { syntax = true; }
      jsonError.value = syntax
        ? 'The JSON has a syntax error, marked in red on the right.'
        : err.message;
      monaco.editor.setModelMarkers(model, 'schema', syntax ? [] : [{
        severity: monaco.MarkerSeverity.Error, message: err.message,
        startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: model.getLineMaxColumn(1),
      }]);
      regenTypes();
      clearHighlight();
      onInvalidText();
      return;
    }
    monaco.editor.setModelMarkers(model, 'schema', []);
    jsonError.value = null;
    onSchemaEdited(adoptIds(next, schema.value));
    reindex();
    highlight(false);
  }

  /** The lines that the selected field or type takes in a tab. */
  function selectedRange(name) {
    const path = selectedId.value && idPaths.get(selectedId.value);
    const r = path && ranges[name].get(JSON.stringify(path));
    if (!r) return null;
    const model = models[name];
    const first = name === 'ts' ? r.a + 1 : model.getPositionAt(r.start).lineNumber;
    const last = name === 'ts' ? r.b + 1 : model.getPositionAt(r.end).lineNumber;
    return new monaco.Range(first, 1, last, model.getLineMaxColumn(last));
  }

  /** The smallest field or type around a position in the open tab, or null. */
  function nodeAt(position) {
    const ts = tab.value === 'ts';
    const at = ts ? position.lineNumber - 1 : models.json.getOffsetAt(position);
    let best = null;
    let size = Infinity;
    for (const [id, path] of idPaths) {
      const r = ranges[tab.value].get(JSON.stringify(path));
      if (!r) continue;
      const [start, end] = ts ? [r.a, r.b] : [r.start, r.end];
      if (start <= at && at <= end && end - start < size) { best = id; size = end - start; }
    }
    return best;
  }

  function decorate(name, range, pulse) {
    decorations[name] = models[name].deltaDecorations(decorations[name], range ? [{
      range,
      options: {
        isWholeLine: true,
        className: 'json-link' + (pulse ? ' json-pulse' : ''),
        linesDecorationsClassName: 'json-link-bar',
        overviewRuler: { color: '#2563eb', position: monaco.editor.OverviewRulerLane.Full },
      },
    }] : []);
  }

  function clearHighlight() {
    decorate('json', null);
    decorate('ts', null);
  }

  /** Marks the selected field in both tabs; with reveal, scrolls the open tab to it and pulses it. */
  function highlight(reveal) {
    if (!editor) return;
    const found = {
      json: jsonError.value ? null : selectedRange('json'),
      ts: jsonError.value || tsStale.value ? null : selectedRange('ts'),
    };
    const paint = (pulse) => {
      decorate('json', found.json, pulse && tab.value === 'json');
      decorate('ts', found.ts, pulse && tab.value === 'ts');
    };
    paint(reveal);
    clearTimeout(pulseTimer);
    const range = found[tab.value];
    if (!reveal || !range) return;
    pulseTimer = setTimeout(() => paint(false), 900);
    const visible = editor.getVisibleRanges()[0];
    const inView = visible && visible.startLineNumber <= range.startLineNumber && visible.endLineNumber >= range.endLineNumber;
    if (inView) return;
    const tall = visible && range.endLineNumber - range.startLineNumber > visible.endLineNumber - visible.startLineNumber - 2;
    if (tall) editor.revealRangeAtTop(range, monaco.editor.ScrollType.Smooth);
    else editor.revealRangeInCenter(range, monaco.editor.ScrollType.Smooth);
  }

  function setTab(next) {
    if (next === tab.value) return;
    if (editor) {
      viewStates[tab.value] = editor.saveViewState();
      editor.setModel(models[next]);
      editor.updateOptions({ readOnly: next === 'ts' });
      if (viewStates[next]) editor.restoreViewState(viewStates[next]);
    }
    tab.value = next;
    highlight(true);
  }

  async function copyText() {
    const model = models[tab.value];
    try {
      await navigator.clipboard.writeText(model ? model.getValue() : generated());
      copied.value = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copied.value = false; }, 1500);
    } catch (e) {
      // No clipboard access: select the text so it can be copied by hand.
      if (editor) { editor.focus(); editor.setSelection(model.getFullModelRange()); }
    }
  }

  function format() {
    const action = editor && editor.getAction('editor.action.formatDocument');
    if (action) action.run();
  }

  return { status, tab, tsStale, copied, mount, dispose, flush, open, text, sync, highlight, setTab, copyText, format };
}
