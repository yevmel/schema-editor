<script setup>
import { nextTick, ref } from 'vue';
import AppIcon from './AppIcon.vue';

const TABS = [
  { id: 'json', file: 'schema.json', icon: 'braces' },
  { id: 'ts', file: 'schema.d.ts', icon: 'typescript' },
];

const tab = defineModel({ type: String, required: true });
const list = ref(null);

function onKeyDown(e) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  tab.value = TABS.find((t) => t.id !== tab.value).id;
  nextTick(() => list.value.querySelector('[aria-selected="true"]').focus());
}
</script>

<template>
  <div ref="list" class="tabs" role="tablist" aria-label="Files">
    <button
      v-for="t in TABS"
      :key="t.id"
      class="tab"
      :class="{ on: tab === t.id }"
      type="button"
      role="tab"
      :aria-selected="tab === t.id"
      :tabindex="tab === t.id ? 0 : -1"
      @click="tab = t.id"
      @keydown="onKeyDown"
    ><AppIcon :name="t.icon" :size="13" />{{ t.file }}</button>
  </div>
</template>
