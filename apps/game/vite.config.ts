import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

import { fakeApi } from './dev/fake-api'

export default defineConfig({
  base: '/day28/play/',
  build: {
    outDir: 'dist/day28/play',
  },
  server: {
    proxy: {
      '/day28/play/api': 'http://localhost:8787',
    },
  },
  plugins: [vue(), fakeApi()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
