import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import postcss from 'postcss';

// Astryx ships its CSS inside cascade layers. Tailwind v3 output is unlayered and would
// always win, so the layers are unwrapped here and normal source order applies instead.
function unlayerAstryx() {
  return {
    name: 'unlayer-astryx-css',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (!/@astryxdesign[\/].*.css/.test(id)) return null;
      const root = postcss.parse(code);
      root.walkAtRules('layer', (rule) => {
        if (rule.nodes && rule.nodes.length) rule.replaceWith(rule.nodes);
        else rule.remove();
      });
      return { code: root.toString(), map: null };
    },
  };
}

// The React app lives in web/ and is built into dist/, which Express serves.
export default defineConfig({
  root: 'web',
  plugins: [unlayerAstryx(), react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'web/src') },
  },
  worker: { format: 'es' },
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
