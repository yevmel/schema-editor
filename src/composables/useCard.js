import { computed } from 'vue';
import { cardRows } from '../lib/rows.js';
import { useSchemaEditor } from './useSchemaEditor.js';

/** The rows of one card, Root or a type: its head row, and the visible rows below it. */
export function useCard(getHead) {
  const { schema, opened } = useSchemaEditor();
  const all = computed(() => cardRows(schema.value, getHead(), opened));
  const head = computed(() => all.value[0]);
  const rows = computed(() => all.value.slice(1));
  // Empty cards cannot be expanded, so they keep their "Add field" button.
  const showFoot = computed(() => !head.value.expandable || head.value.open);
  return { head, rows, showFoot };
}
