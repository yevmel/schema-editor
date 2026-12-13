<script setup>
import { useCard } from '../composables/useCard.js';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { MAX_FIELD_NAME, ROOT_ID } from '../lib/schema.js';
import AppIcon from './AppIcon.vue';
import CardRows from './CardRows.vue';
import InlineInput from './InlineInput.vue';
import ToggleSwitch from './ToggleSwitch.vue';

const { schema, rename, toggle, toggleList, addChild } = useSchemaEditor();
const { head, rows, showFoot } = useCard(() => schema.value.root);
</script>

<template>
  <section role="tree" aria-label="Root" class="card root-card">
    <div role="treeitem" aria-level="1" :aria-expanded="head.expandable ? head.open : undefined" class="head">
      <span class="lead">
        <span aria-hidden="true" class="badge root-badge"><AppIcon name="document" :size="15" /></span>
        <InlineInput
          variant="type-name"
          label="Schema name, used as its title"
          hint="Used as the schema title and the TypeScript interface name"
          placeholder="Root"
          sizer-fallback="Root"
          :maxlength="MAX_FIELD_NAME"
          :data-node="ROOT_ID"
          :model-value="schema.root.name"
          @update:model-value="rename(ROOT_ID, $event)"
          @focus="$event.target.select()"
        />
        <span class="muted">{{ schema.root.isList ? 'List' : 'Object' }}</span>
        <ToggleSwitch
          :on="schema.root.isList"
          label="Root is a list"
          title="Make the document an array of these objects"
          @click="toggleList(ROOT_ID)"
        >List</ToggleSwitch>
      </span>
      <span class="col col-req"><span class="col-label">Required</span></span>
      <span class="col col-list"><span class="col-label">List</span></span>
      <span class="col col-acts">
        <button
          v-if="head.expandable"
          class="ib"
          type="button"
          :aria-label="head.open ? 'Collapse Root' : 'Expand Root'"
          @click="toggle(head.key, head.open)"
        ><AppIcon name="chevron" class="chev" :class="{ open: head.open }" :size="15" /></button>
      </span>
    </div>
    <CardRows v-if="rows.length" :card-key="ROOT_ID" :rows="rows" />
    <p v-if="!schema.root.children.length" class="empty">No fields yet. Add a field to describe the document.</p>
    <div v-if="showFoot" class="card-foot">
      <button class="add-field" type="button" @click="addChild(ROOT_ID, head.key)"><AppIcon name="plus" />Add field</button>
    </div>
  </section>
</template>
