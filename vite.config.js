import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Standard: Root — passt für Netlify & Co. Für GitHub Pages überschreibt
  // der "deploy"-Skript-Aufruf das per --base=/Fruchtfolgefestival-App/.
  base: '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        lang: 'de',
        name: 'Fruchtfolgefestival',
        short_name: 'FFF',
        description: 'Line-up, Zeitplan und Infos zum Fruchtfolgefestival',
        theme_color: '#010101',
        background_color: '#010101',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Alles vorab cachen, auch Band-/Merch-Fotos und Schriften (zusammen
        // knapp 4 MB) — damit die App nach dem ersten Öffnen komplett offline geht.
        // Neue Bandfotos deshalb vor dem Einchecken verkleinern (max. ~150 KB).
        globPatterns: ['**/*.{js,css,html,svg,png,ico,jpg,jpeg,webp,woff2}'],
      },
    }),
  ],
})


