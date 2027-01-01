import { defineConfig } from 'vite';
// Browsers refuse module scripts from a double-clicked file, so the build is one plain script instead.
const opensFromAFolder = { name: 'opens-from-a-folder', enforce: 'post', transformIndexHtml: { order: 'post', handler: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer') } };
export default defineConfig({ cacheDir: './.vite', base: './', plugins: [opensFromAFolder], server: { host: '127.0.0.1', port: 5203, strictPort: true }, build: { chunkSizeWarningLimit: 1200, modulePreload: false, rollupOptions: { output: { format: 'iife' } } } });
