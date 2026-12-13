<script setup>
import { PRIMITIVE_TYPES } from '../lib/rows.js';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AppIcon from './AppIcon.vue';
import { MENU_WIDTH } from './TypeMenu.vue';

const props = defineProps({
  nodeId: { type: String, required: true },
  rowKey: { type: String, required: true },
  nodeName: { type: String, required: true },
  typeLabel: { type: String, required: true },
});
const { schema, openMenu } = useSchemaEditor();

/** Places the menu below the button, or above it when there is no room below. */
function open(e) {
  const anchor = e.currentTarget;
  const editor = anchor.closest('.editor');
  const box = editor.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  const pane = editor.closest('.left').getBoundingClientRect();
  const refs = schema.value.types.filter((t) => t.children.length);
  const height = 12 + 28 + PRIMITIVE_TYPES.length * 32 + 13 + 28 + Math.max(refs.length, 1) * 34;
  let y = a.bottom - box.top + 4;
  if (a.bottom + 4 + height > pane.bottom - 8 && a.top - 4 - height >= pane.top + 8) {
    y = a.top - box.top - height - 4;
  }
  const x = Math.min(a.left - box.left, box.width - MENU_WIDTH - 8);
  openMenu(props.nodeId, props.rowKey, { x: Math.max(0, Math.round(x)), y: Math.round(y) });
}
</script>

<template>
  <button class="type-btn" type="button" aria-haspopup="menu" :aria-label="`Type of ${nodeName}: ${typeLabel}`" @click="open">
    <span class="pill-text">{{ typeLabel }}</span><AppIcon name="caret" class="bold" :size="10" />
  </button>
</template>
