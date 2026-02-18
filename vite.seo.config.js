import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: '.',
  publicDir: 'public',
  server: {
    port: 3001,
    open: '/seo-automation.html'
  },
  build: {
    outDir: 'dist-seo',
    sourcemap: true,
    rollupOptions: {
      input: {
        main: './seo-automation.html'
      }
    }
  }
});