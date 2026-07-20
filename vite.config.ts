import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// https://vite.dev/config/
export default defineConfig({
  server: { port: 5206 },
  preview: { port: 5206 },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Halali — Kodi ya Wafanyabiashara wa Mtandaoni',
        short_name: 'Halali',
        description:
          'Halali husaidia wauzaji wa Instagram, TikTok, WhatsApp Business, Facebook, na Airbnb ' +
          'kutimiza wajibu wao wa kodi TRA — rekodi isiyoweza kubadilishwa, makadirio ya wazi, na msaidizi wa AI wa nje ya mtandao.',
        theme_color: '#7C5CA8',
        background_color: '#FBF7F2',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'halali-pages' },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
});
