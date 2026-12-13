<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { typeColour, typeTextColour } from '../lib/rows.js';
import { MAX_FIELD_NAME } from '../lib/schema.js';
import AppIcon from './AppIcon.vue';
import InlineInput from './InlineInput.vue';
import ToggleSwitch from './ToggleSwitch.vue';
import TreeRow from './TreeRow.vue';
import TypeButton from './TypeButton.vue';

const props = defineProps({
  row: { type: Object, required: true },
});
defineEmits(['drag-start']);

const {
  schema, select, isSelected, toggle, rename, toggleRequired, toggleList, addChild, remove, jump,
} = useSchemaEditor();

const node = computed(() => props.row.node);
const label = computed(() => node.value.name || 'field');
const selected = computed(() => isSelected(node.value.id, props.row.key, props.row.locked));
const textColour = computed(() => typeTextColour(schema.value, node.value));
const selectSelf = () => select(node.value.id, props.row.key);

function onNameFocus(e) {
  e.target.select();
  selectSelf();
}
</script>

<template>
  <TreeRow :row="row" :indent-level="row.depth - 1" :selected="selected" @click="selectSelf">
    <template #lead>
      <span v-if="row.locked" aria-hidden="true" class="grip-space"></span>
      <button
        v-else
        class="ib drag-handle"
        type="button"
        tabindex="-1"
        :aria-label="`Reorder ${label}`"
        title="Drag to reorder"
        @pointerdown="$emit('drag-start', $event)"
      ><AppIcon name="grip" class="grip-dots" :size="12" :height="16" /></button>
      <button
        v-if="row.expandable"
        class="ib chevron"
        type="button"
        :aria-label="(row.open ? 'Collapse ' : 'Expand ') + label"
        @click="toggle(row.key, row.open)"
      ><AppIcon name="chevron" :class="{ open: row.open }" :size="13" /></button>
      <span v-else aria-hidden="true" class="chev-space"></span>
      <span v-if="row.locked" class="locked-name">{{ node.name }}</span>
      <InlineInput
        v-else
        label="Field name"
        :problem="row.nameProblem"
        :maxlength="MAX_FIELD_NAME"
        :data-node="node.id"
        :model-value="node.name"
        @update:model-value="rename(node.id, $event)"
        @focus="onNameFocus"
      />
    </template>

    <span class="col col-type">
      <span v-if="node.children.length" class="type-text">Object</span>
      <span v-else-if="row.locked" class="type-text" :style="{ color: textColour }">{{ row.typeLabel }}</span>
      <TypeButton
        v-else
        :node-id="node.id"
        :row-key="row.key"
        :node-name="label"
        :type-label="row.typeLabel"
        :style="{ color: textColour }"
      />
    </span>
    <span class="col col-req"><ToggleSwitch :on="node.required" :label="`${label} is required`" :disabled="row.locked" @click="toggleRequired(node.id)" /></span>
    <span class="col col-list"><ToggleSwitch :on="node.isList" :label="`${label} is a list`" :disabled="row.locked" @click="toggleList(node.id)" /></span>
    <span class="col col-acts">
      <button
        v-if="row.locked"
        class="jump"
        type="button"
        :title="`Defined in ${row.source.name}. Edit it there.`"
        :style="{ color: typeColour(schema, row.source.id)[0] }"
        @click.stop="jump(row.source.id, node.id)"
      ><AppIcon name="lock" class="lock" :size="11" />{{ row.source.name }}</button>
      <template v-else>
        <button class="ib act" type="button" :aria-label="`Add a field to ${label}`" title="Add a field inside" @click="addChild(node.id, row.key)"><AppIcon name="plus" /></button>
        <button class="ib act del" type="button" :aria-label="`Delete ${label}`" title="Delete this field" @click.stop="remove(node.id)"><AppIcon name="trash" /></button>
      </template>
    </span>
  </TreeRow>
</template>
