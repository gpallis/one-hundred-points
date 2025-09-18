import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'path';  // Node.js path for alias resolution

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      $lib: path.resolve('./src/lib')  // FIXED: $lib = src/lib/ (absolute, resolves from project root)
    }
  }
});