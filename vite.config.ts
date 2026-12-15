import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

function spaFallbackPlugin(): Plugin {
  const distDir = path.resolve(__dirname, 'dist');
  return {
    name: 'phys103-spa-fallback',
    closeBundle() {
      const indexFile = path.resolve(distDir, 'index.html');
      const notFoundFile = path.resolve(distDir, '404.html');
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, notFoundFile);
      }
    }
  };
}

export default defineConfig(({ command, isPreview }) => {
  const usePagesBase = command === 'build' || Boolean(isPreview);
  return {
    root: __dirname,
    base: usePagesBase ? '/phys103/' : '/',
    plugins: [react(), spaFallbackPlugin()],
    build: {
      outDir: path.resolve(__dirname, 'dist'),
      emptyOutDir: true
    },
    server: {
      port: 3000,
      open: false
    }
  };
});
