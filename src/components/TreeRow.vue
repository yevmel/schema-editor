<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { typeColour } from '../lib/rows.js';

/** The frame every row shares: its place in the tree, the indent and the guide line. */
const props = defineProps({
  row: { type: Object, required: true },
  indentLevel: { type: Number, required: true },
  guide: { type: String, default: 'transparent' },
  selected: Boolean,
});

const { schema } = useSchemaEditor();
// Rows shown inside a reference carry the colour of the type they come from.
const guideColour = computed(() => (props.row.source ? typeColour(schema.value, props.row.source.id)[2] : props.guide));
</script>

<template>
  <div
    role="treeitem"
    :aria-level="row.depth + 1"
    :aria-expanded="row.expandable ? row.open : undefined"
    :aria-selected="selected"
    class="row"
    :class="{ locked: row.locked, selected }"
  >
    <span class="lead">
      <span aria-hidden="true" class="indent" :style="{ width: Math.max(0, indentLevel) * 24 + 'px', boxShadow: `inset -2px 0 0 ${guideColour}` }"></span>
      <slot name="lead" />
    </span>
    <slot />
  </div>
</template>
