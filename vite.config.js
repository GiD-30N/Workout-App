import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // two pages: the app (/) and the owner dashboard (/admin)
  build: { rollupOptions: { input: { main: 'index.html', admin: 'admin/index.html' } } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Athlete 12 — 12-Week Programme',
        short_name: 'Athlete 12',
        description: "A progressive 12-week bodyweight programme that adapts to you",
        theme_color: '#0e1116',
        background_color: '#0e1116',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2}'],
        importScripts: ['push-sw.js'],
        // never answer /api/... addresses with the cached app
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
