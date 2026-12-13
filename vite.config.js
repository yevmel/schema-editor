import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  base: './', // GitHub Pages serves the app from a subfolder
  plugins: [vue()],
});
