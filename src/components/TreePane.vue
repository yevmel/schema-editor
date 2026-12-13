<script setup>
import { computed } from 'vue';
import { useSchemaEditor } from '../composables/useSchemaEditor.js';
import { findNode } from '../lib/schema.js';
import AppIcon from './AppIcon.vue';
import RootCard from './RootCard.vue';
import TypeCard from './TypeCard.vue';
import TypeMenu from './TypeMenu.vue';

const { schema, jsonError, menu, newType } = useSchemaEditor();
const menuOpen = computed(() => !!menu.value && !!findNode(schema.value, menu.value.id));
</script>

<template>
  <section class="left" :class="{ stale: jsonError }" aria-label="Schema tree">
    <div v-if="jsonError" class="stale-note" role="alert">
      <AppIcon name="alert" />
      <span>{{ jsonError }} The tree shows the last version that worked. Fix the JSON to keep editing here.</span>
    </div>
    <div class="editor">
      <div class="content">
        <RootCard />
        <div class="types-head">
          <h4>Types</h4>
          <span class="muted">Reusable definitions</span>
          <span class="spacer"></span>
          <button class="text-btn accent" type="button" @click="newType"><AppIcon name="plus" />New type</button>
        </div>
        <TypeCard v-for="t in schema.types" :key="t.id" :type="t" />
      </div>
      <TypeMenu v-if="menuOpen" />
    </div>
  </section>
</template>
