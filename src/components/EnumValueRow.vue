<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AppIcon from './AppIcon.vue';
import InlineInput from './InlineInput.vue';
import TreeRow from './TreeRow.vue';

const props = defineProps({
  row: { type: Object, required: true },
});

const { select, setValue, addValue, removeValue, focusValue } = useSchemaEditor();

const id = computed(() => props.row.node.id);
const index = computed(() => props.row.valueIndex);
const owner = computed(() => props.row.node.name || 'enum');
const removeLabel = computed(() => {
  const what = props.row.value ? `"${props.row.value}"` : index.value + 1;
  return `Remove value ${what} from ${owner.value}`;
});
const selectOwner = () => select(id.value, props.row.ownerKey);

/** Enter adds the next value; Backspace in an empty value removes it. */
function onKeyDown(e) {
  const i = index.value;
  if (e.key === 'Enter') { e.preventDefault(); addValue(id.value, i + 1); return; }
  if (e.key === 'Backspace' && e.target.value === '') {
    e.preventDefault();
    removeValue(id.value, i);
    if (i > 0) focusValue(id.value, i - 1);
  }
}
</script>

<template>
  <!-- Two levels less than its depth, so values line up with the enum field's name. -->
  <TreeRow class="value-row" :row="row" :indent-level="row.depth - 2" guide="var(--enum-guide)" @click="selectOwner">
    <template #lead>
      <span aria-hidden="true" class="value-mark"></span>
      <span v-if="row.locked" class="locked-name value-text">{{ row.value }}</span>
      <InlineInput
        v-else
        variant="value"
        :label="`Value ${index + 1} of ${owner}`"
        :problem="row.valueProblem"
        placeholder="value"
        maxlength="200"
        :data-value="`${id}:${index}`"
        :model-value="row.value"
        @update:model-value="setValue(id, index, $event)"
        @keydown="onKeyDown"
        @focus="selectOwner"
      />
    </template>

    <span class="col col-type"></span><span class="col col-req"></span><span class="col col-list"></span>
    <span class="col col-acts">
      <button v-if="!row.locked" class="ib act del" type="button" :aria-label="removeLabel" title="Remove this value" @click="removeValue(id, index)"><AppIcon name="close" /></button>
    </span>
  </TreeRow>
</template>
