import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// The React app lives in web/ and is built into dist/, which Express serves.
export default defineConfig({
  root: 'web',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'web/src') },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
