// Only the JSON and TypeScript languages are registered, to keep the bundle small.
import * as monaco from 'monaco-editor/esm/vs/editor/edcore.main.js';
import 'monaco-editor/esm/vs/language/json/monaco.contribution.js';
import 'monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker.js?worker';

self.MonacoEnvironment = {
  getWorker: (_, label) => (label === 'json' ? new JsonWorker() : new EditorWorker()),
};

monaco.editor.defineTheme('schema-light', {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'string.key.json', foreground: '1d4ed8' },
    { token: 'string.value.json', foreground: 'b45309' },
    { token: 'number.json', foreground: '047857' },
    { token: 'keyword.json', foreground: '047857' },
    { token: 'delimiter', foreground: '6e7482' },
    { token: 'keyword', foreground: '7c3aed' },
    { token: 'type.identifier', foreground: '0f766e' },
    { token: 'identifier', foreground: '131418' },
    { token: 'string', foreground: 'b45309' },
    { token: 'number', foreground: '047857' },
    { token: 'comment', foreground: '5e6470', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#ffffff',
    'editorLineNumber.foreground': '#9aa0ab',
    'editorLineNumber.activeForeground': '#282b32',
    'editor.lineHighlightBackground': '#f8f9fb',
    'editor.lineHighlightBorder': '#00000000',
    'editorIndentGuide.background1': '#eef0f4',
  },
});

monaco.editor.defineTheme('schema-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'string.key.json', foreground: '8db4ff' },
    { token: 'string.value.json', foreground: 'edb15f' },
    { token: 'number.json', foreground: '74d397' },
    { token: 'keyword.json', foreground: '74d397' },
    { token: 'delimiter', foreground: '9299a7' },
    { token: 'keyword', foreground: 'b9a2fb' },
    { token: 'type.identifier', foreground: '5fcfc2' },
    { token: 'identifier', foreground: 'f2f3f5' },
    { token: 'string', foreground: 'edb15f' },
    { token: 'number', foreground: '74d397' },
    { token: 'comment', foreground: 'a8aebb', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#1d2026',
    'editorLineNumber.foreground': '#6f7685',
    'editorLineNumber.activeForeground': '#d3d6dd',
    'editor.lineHighlightBackground': '#23262e',
    'editor.lineHighlightBorder': '#00000000',
    'editorIndentGuide.background1': '#2c313b',
  },
});

monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
  validate: true,
  allowComments: false,
  enableSchemaRequest: false,
  schemaRequest: 'ignore',
  schemaValidation: 'ignore',
});

export const EDITOR_OPTIONS = {
  automaticLayout: true,
  minimap: { enabled: false },
  fontSize: 12.5,
  lineHeight: 20,
  fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  scrollBeyondLastLine: false,
  smoothScrolling: true,
  tabSize: 2,
  insertSpaces: true,
  padding: { top: 12, bottom: 12 },
  fixedOverflowWidgets: true,
  glyphMargin: false,
  lineDecorationsWidth: 14,
  lineNumbersMinChars: 3,
  overviewRulerLanes: 0,
  hideCursorInOverviewRuler: true,
  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, alwaysConsumeMouseWheel: false },
  ariaLabel: 'Schema code',
  readOnlyMessage: { value: 'schema.d.ts is generated from the schema. Change the tree or schema.json instead.' },
};

export { monaco };
