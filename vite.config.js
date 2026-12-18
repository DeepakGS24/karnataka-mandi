import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Karnataka Mandi — Live APMC Prices',
        short_name: 'KA Mandi',
        description:
          'Daily Karnataka APMC wholesale market prices for Coconut, Copra, Arecanut, Banana, and vegetables, plus farm schemes and guides in English and Kannada.',
        lang: 'en-IN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#42145f',
        background_color: '#42145f',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/maskable-icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/\.well-known\//,
          /^\/api\//,
          /^\/manifest\.webmanifest$/,
          /^\/sw\.js$/,
          /^\/registerSW\.js$/,
          /^\/robots\.txt$/,
          /^\/sitemap\.xml$/,
          /^\/ads\.txt$/,
        ],
      },
    }),
  ],
});