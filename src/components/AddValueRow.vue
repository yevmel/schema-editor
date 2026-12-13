<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AppIcon from './AppIcon.vue';
import TreeRow from './TreeRow.vue';

const props = defineProps({
  row: { type: Object, required: true },
});

const { select, addValue } = useSchemaEditor();
const node = computed(() => props.row.node);
</script>

<template>
  <TreeRow class="value-row" :row="row" :indent-level="row.depth - 2" guide="var(--enum-guide)" @click="select(node.id, row.ownerKey)">
    <template #lead>
      <span aria-hidden="true" class="value-mark add"></span>
      <button class="add-value" type="button" :aria-label="`Add a value to ${node.name || 'enum'}`" @click="addValue(node.id)"><AppIcon name="plus" :size="13" />Add value</button>
      <span v-if="!node.values.length" class="no-values">No values yet</span>
    </template>
  </TreeRow>
</template>
