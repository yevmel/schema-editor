<script setup>
import { nextTick, ref } from 'vue';
import { useMenuKeys } from '../composables/useMenuKeys.js';
import AppIcon from './AppIcon.vue';

defineProps({
  schemas: { type: Array, required: true }, // [{ id, name }]
  currentId: { type: String, required: true },
});
const emit = defineEmits(['pick', 'create', 'delete', 'close']);

const el = ref(null);
const confirming = ref(null); // id of the schema whose deletion waits for a yes
const { focusCurrent } = useMenuKeys(el, () => emit('close'));

function ask(id) {
  confirming.value = id;
  nextTick(() => el.value.querySelector('.confirm-cancel').focus());
}

function cancel() {
  confirming.value = null;
  nextTick(focusCurrent);
}

function confirm(id) {
  confirming.value = null;
  emit('delete', id);
  nextTick(focusCurrent); // the menu stays open, to delete more or pick another
}
</script>

<template>
  <div aria-hidden="true" class="menu-backdrop" @click="$emit('close')"></div>
  <div ref="el" role="menu" aria-label="Schemas" class="menu">
    <div class="menu-label">Your schemas</div>
    <div role="group" aria-label="Your schemas" class="schema-list">
      <template v-for="s in schemas" :key="s.id">
        <div v-if="confirming === s.id" role="group" :aria-label="`Delete ${s.name}?`" class="opt-confirm">
          <span class="opt-label" :title="s.name">Delete “{{ s.name }}”?</span>
          <button class="mini-btn confirm-cancel" type="button" @click="cancel">Cancel</button>
          <button class="mini-btn danger" type="button" title="This can't be undone" @click="confirm(s.id)">Delete</button>
        </div>
        <div v-else role="none" class="opt-row">
          <button
            class="opt"
            type="button"
            role="menuitemradio"
            :aria-checked="s.id === currentId"
            :title="s.name"
            @click="$emit('pick', s.id)"
          >
            <span class="opt-label">{{ s.name }}</span>
            <AppIcon v-if="s.id === currentId" name="check" class="check" />
          </button>
          <button class="ib act del" type="button" :aria-label="`Delete ${s.name}`" title="Delete this schema" @click="ask(s.id)"><AppIcon name="trash" /></button>
        </div>
      </template>
    </div>
    <div class="menu-sep"></div>
    <button class="opt accent" type="button" role="menuitem" @click="$emit('create')"><AppIcon name="plus" />New schema</button>
  </div>
</template>
