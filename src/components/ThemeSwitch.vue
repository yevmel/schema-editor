<script setup>
import { computed } from 'vue';
import { theme, toggleTheme } from '../composables/useTheme.js';
import AppIcon from './AppIcon.vue';

const dark = computed(() => theme.value === 'dark');
</script>

<template>
  <button
    class="theme-switch"
    type="button"
    role="switch"
    :aria-checked="dark"
    aria-label="Dark mode"
    :title="dark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggleTheme"
  >
    <span aria-hidden="true" class="thumb"></span>
    <span class="side" :class="{ on: !dark }"><AppIcon name="sun" :size="15" /></span>
    <span class="side" :class="{ on: dark }"><AppIcon name="crescent" :size="14" /></span>
  </button>
</template>
