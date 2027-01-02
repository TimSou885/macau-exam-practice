import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.VITE_BASE_URL || '/'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: '澳門統考練習',
        short_name: '統考練習',
        description:
          '澳門 430、260 統考綜合能力評估線上練習：法律、數學、圖表、邏輯、閱讀。錯題本、挑戰模式、間隔複習。（非官方）',
        lang: 'zh-TW',
        start_url: base,
        scope: base,
        display: 'standalone',
        theme_color: '#216e5d',
        background_color: '#fafaf9',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        navigateFallback: `${base}index.html`.replace(/\/+/g, '/'),
        navigateFallbackDenylist: [/^\/api\//, /^\/about/, /^\/430-vs-260/, /\.[a-z0-9]+$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname === '/api/questions/catalog',
            handler: 'NetworkFirst',
            options: { cacheName: 'catalog', networkTimeoutSeconds: 5, expiration: { maxEntries: 1 } },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  base,
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
})
