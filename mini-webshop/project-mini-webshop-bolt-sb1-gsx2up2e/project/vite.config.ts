import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'index.html'),
        bestellen: resolve(__dirname, 'bestellen.html'),
        overzicht: resolve(__dirname, 'overzicht.html'),
      },
    },
  },
});
