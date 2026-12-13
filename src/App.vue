<script setup>
import { ref } from 'vue';
import CodePane from './components/CodePane.vue';
import PaneSplitter from './components/PaneSplitter.vue';
import TreePane from './components/TreePane.vue';
import TopBar from './components/TopBar.vue';
import { provideSchemaEditor } from './composables/useSchemaEditor.js';
import { loadCodeWidth } from './lib/storage.js';

const root = ref(null);
const codeWidth = ref(loadCodeWidth()); // px, or null for the default split

provideSchemaEditor(root);
</script>

<template>
  <div ref="root" class="app">
    <TopBar />
    <main class="workspace">
      <TreePane />
      <PaneSplitter v-model="codeWidth" />
      <CodePane
        :class="{ sized: codeWidth }"
        :style="codeWidth ? { '--code-width': codeWidth + 'px' } : null"
      />
    </main>
  </div>
</template>
