import { defineConfig } from 'vite';

export default defineConfig({
  optimizeDeps: {
    exclude: ['clipper2-wasm'],
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
});
