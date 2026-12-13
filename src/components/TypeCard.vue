<script setup>
import { computed } from 'vue';
import { useCard } from '../composables/useCard.js';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { typeColour, typeTextColour } from '../lib/rows.js';
import { MAX_FIELD_NAME } from '../lib/schema.js';
import AppIcon from './AppIcon.vue';
import CardRows from './CardRows.vue';
import InlineInput from './InlineInput.vue';
import TypeButton from './TypeButton.vue';

const props = defineProps({
  type: { type: Object, required: true },
});

const { schema, flashId, select, isSelected, rename, remove, toggle, addChild } = useSchemaEditor();
const { head, rows, showFoot } = useCard(() => props.type);

const colour = computed(() => {
  const [text, tint, border] = typeColour(schema.value, props.type.id);
  return { text, tint, border };
});
const selected = computed(() => isSelected(props.type.id, head.value.key, false));
const selectSelf = () => select(props.type.id, head.value.key);

function onNameFocus(e) {
  e.target.select();
  selectSelf();
}
</script>

<template>
  <section
    role="tree"
    :aria-label="type.name || 'Type'"
    class="card"
    :class="{ flash: flashId === type.id }"
    :data-type="type.id"
    :style="{ borderColor: colour.border }"
  >
    <div
      role="treeitem"
      aria-level="1"
      :aria-expanded="head.expandable ? head.open : undefined"
      :aria-selected="selected"
      class="head"
      :class="{ selected }"
      :style="{ background: colour.tint }"
      @click="selectSelf"
    >
      <span class="lead">
        <span aria-hidden="true" class="badge" :style="{ color: 'var(--color-on-accent)', background: colour.text }">{{ (type.name.trim()[0] || '?').toUpperCase() }}</span>
        <InlineInput
          variant="type-name"
          label="Type name"
          :problem="head.nameProblem"
          :maxlength="MAX_FIELD_NAME"
          :data-node="type.id"
          :model-value="type.name"
          @update:model-value="rename(type.id, $event)"
          @focus="onNameFocus"
        />
        <span class="muted">{{ type.children.length ? 'Object' : '' }}</span>
        <TypeButton
          v-if="!type.children.length"
          :node-id="type.id"
          :row-key="head.key"
          :node-name="type.name"
          :type-label="head.typeLabel"
          :style="{ color: typeTextColour(schema, type) }"
        />
      </span>
      <span class="col col-req"><span class="col-label">Required</span></span>
      <span class="col col-list"><span class="col-label">List</span></span>
      <span class="col col-acts">
        <button class="ib act del" type="button" :aria-label="`Delete ${type.name}`" title="Delete this type" @click.stop="remove(type.id)"><AppIcon name="trash" :size="15" /></button>
        <button
          v-if="head.expandable"
          class="ib"
          type="button"
          :aria-label="(head.open ? 'Collapse ' : 'Expand ') + type.name"
          @click="toggle(head.key, head.open)"
        ><AppIcon name="chevron" class="chev" :class="{ open: head.open }" :size="15" /></button>
      </span>
    </div>
    <CardRows v-if="rows.length" :card-key="type.id" :rows="rows" />
    <div v-if="showFoot" class="card-foot">
      <button class="add-field" type="button" :aria-label="`Add a field to ${type.name}`" @click="addChild(type.id, head.key)"><AppIcon name="plus" />Add field</button>
    </div>
  </section>
</template>
