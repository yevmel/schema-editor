import { ref } from 'vue';
import { persistTheme } from '../lib/storage.js';

const root = document.documentElement;

/** 'light' or 'dark'. index.html has already picked the starting one: the saved theme, or the system's. */
export const theme = ref(root.dataset.theme === 'dark' ? 'dark' : 'light');

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme.value;
  persistTheme(theme.value);
}
