import { defineConfig, mergeConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import shared from '../../vite.config.ts'

export default defineConfig(
  mergeConfig(shared, {
    plugins: [
      VitePWA({
        strategies: 'injectManifest',
        srcDir: '.',
        filename: 'sw.ts',
        injectRegister: false,
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'EXPOSIA ZISWAF Offline',
          short_name: 'ZISWAF',
          description: 'Edisi Offline EXPOSIA ZISWAF untuk masjid dan panitia amil.',
          lang: 'id',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: '#07483e',
          background_color: '#f6f8f5',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        injectManifest: {
          globPatterns: ['index.html', 'assets/**/*.{js,css,svg,woff2,webp,png}'],
        },
      }),
    ],
  }),
)
