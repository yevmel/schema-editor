<script>
export const MENU_WIDTH = 220;
</script>

<script setup>
import { computed, ref, watch } from 'vue';
import { useMenuKeys } from '../composables/useMenuKeys.js';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { PRIMITIVE_TYPES, typeColour } from '../lib/rows.js';
import { findNode } from '../lib/schema.js';
import AppIcon from './AppIcon.vue';

const { schema, menu, closeMenu, pickType } = useSchemaEditor();
const el = ref(null);

const current = computed(() => (findNode(schema.value, menu.value.id) || {}).type);
const refOptions = computed(() => schema.value.types.filter((t) => t.children.length).map((t) => {
  const [fg, bg] = typeColour(schema.value, t.id);
  const label = t.name || 'Untitled';
  return { type: 'ref:' + t.id, label, initial: (label.trim()[0] || '?').toUpperCase(), fg, bg };
}));

const { focusCurrent } = useMenuKeys(el, closeMenu);
watch(menu, () => { if (el.value) focusCurrent(); }, { flush: 'post' });
</script>

<template>
  <div aria-hidden="true" class="menu-backdrop" @click="closeMenu"></div>
  <div ref="el" role="menu" aria-label="Type" class="menu" :style="{ left: menu.x + 'px', top: menu.y + 'px', width: MENU_WIDTH + 'px' }">
    <div class="menu-label">Basic types</div>
    <button
      v-for="o in PRIMITIVE_TYPES"
      :key="o.type"
      class="opt"
      type="button"
      role="menuitemradio"
      :aria-checked="current === o.type"
      @click="pickType(o.type)"
    >
      <span class="opt-label">{{ o.label }}</span>
      <AppIcon v-if="current === o.type" name="check" class="check" />
    </button>
    <div class="menu-sep"></div>
    <div class="menu-label">Your types</div>
    <button
      v-for="o in refOptions"
      :key="o.type"
      class="opt"
      type="button"
      role="menuitemradio"
      :aria-checked="current === o.type"
      @click="pickType(o.type)"
    >
      <span aria-hidden="true" class="opt-badge" :style="{ color: o.fg, background: o.bg }">{{ o.initial }}</span>
      <span class="opt-label">{{ o.label }}</span>
      <AppIcon v-if="current === o.type" name="check" class="check" />
    </button>
    <p v-if="!refOptions.length" class="menu-empty">Add fields to a type to use it here.</p>
  </div>
</template>
