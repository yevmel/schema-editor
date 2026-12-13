<script setup>
import { computed, onMounted, ref } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import AppIcon from './AppIcon.vue';
import CodeTabs from './CodeTabs.vue';

const { jsonError, code } = useSchemaEditor();
const { status, tab, tsStale, copied, setTab, copyText, format } = code;
const host = ref(null);

// Only problems get a chip; the normal states stay quiet.
const problem = computed(() => {
  if (status.value === 'failed') return 'Editor unavailable';
  if (tab.value === 'ts') return tsStale.value ? 'Out of date' : '';
  return jsonError.value ? 'Not applied' : '';
});
const copyLabel = computed(() => {
  if (copied.value) return 'Copied';
  return tab.value === 'ts' ? 'Copy type definitions' : 'Copy JSON';
});

onMounted(() => code.mount(host.value));
</script>

<template>
  <section class="right" aria-label="Schema code">
    <div class="code-bar">
      <CodeTabs :model-value="tab" @update:model-value="setTab" />
      <span v-if="problem" class="sync" :class="{ bad: jsonError }"><i aria-hidden="true"></i>{{ problem }}</span>
      <div class="code-tools">
        <button v-if="tab === 'json'" class="text-btn" type="button" title="Tidy the indentation" @click="format">Format</button>
        <button class="ib copy" :class="{ copied }" type="button" :aria-label="copyLabel" :title="copyLabel" @click="copyText">
          <AppIcon :name="copied ? 'copied' : 'copy'" :size="15" />
        </button>
      </div>
    </div>
    <div class="monaco-wrap">
      <p v-if="status === 'loading'" class="monaco-note">Loading the code editor…</p>
      <p v-else-if="status === 'failed'" class="monaco-note">The code editor could not load. The tree on the left still works.</p>
      <div ref="host" class="monaco-host"></div>
    </div>
  </section>
</template>
