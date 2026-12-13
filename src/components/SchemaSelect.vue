<script setup>
import { computed, ref } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AppIcon from './AppIcon.vue';
import SchemaMenu from './SchemaMenu.vue';

const { schemas, currentId, openSchema, newSchema, deleteSchema } = useSchemaEditor();
const open = ref(false);
const button = ref(null);
const currentName = computed(() => schemas.value.find((s) => s.id === currentId.value).name);

function close() {
  open.value = false;
  button.value.focus();
}

function pick(id) {
  close();
  openSchema(id);
}

function create() {
  close();
  newSchema(); // moves the focus on to the new schema's name
}
</script>

<template>
  <div class="schema-select">
    <button
      ref="button"
      class="schema-btn"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="`Schema: ${currentName}`"
      :title="currentName"
      @click="open = !open"
    ><span class="opt-label">{{ currentName }}</span><AppIcon name="caret" class="bold" :size="12" /></button>
    <SchemaMenu v-if="open" :schemas="schemas" :current-id="currentId" @pick="pick" @create="create" @delete="deleteSchema" @close="close" />
  </div>
</template>
