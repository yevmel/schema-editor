<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AddValueRow from './AddValueRow.vue';
import EnumValueRow from './EnumValueRow.vue';
import FieldRow from './FieldRow.vue';

const props = defineProps({
  cardKey: { type: String, required: true },
  rows: { type: Array, required: true },
});

const { drag } = useSchemaEditor();
const shifts = computed(() => drag.shiftsFor(props.cardKey));

/** Class and style of a row while one of this card's rows is dragged. */
function motion(row) {
  if (!shifts.value) return null;
  const dy = shifts.value.get(row.key) || 0;
  return {
    class: { dragging: drag.isDragged(row.key) },
    style: { transform: dy ? `translateY(${dy}px)` : 'none', transition: 'transform 0.15s ease' },
  };
}
</script>

<template>
  <div role="group" class="body">
    <template v-for="(row, i) in rows" :key="row.key">
      <FieldRow v-if="row.kind === 'field'" :row="row" v-bind="motion(row)" @drag-start="drag.start(cardKey, rows, i, $event)" />
      <EnumValueRow v-else-if="row.kind === 'value'" :row="row" v-bind="motion(row)" />
      <AddValueRow v-else :row="row" v-bind="motion(row)" />
    </template>
  </div>
</template>
