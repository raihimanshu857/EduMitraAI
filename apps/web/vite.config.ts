import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/vite';
export default defineConfig({
  plugins: [tailwind()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src/', import.meta.url)),
      '@edumitra/ui': fileURLToPath(new URL('../../packages/ui/src/', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/socket.io': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:4000', ws: true },
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:4000',
    },
  },
});
