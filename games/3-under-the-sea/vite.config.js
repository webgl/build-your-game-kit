import { defineConfig } from 'vite';
export default defineConfig({ cacheDir: './.vite', base: './', server: { host: '127.0.0.1', port: 5203, strictPort: true }, build: { chunkSizeWarningLimit: 1200 } });
