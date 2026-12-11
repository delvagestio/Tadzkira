import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "fonts/LPMQ-Isep-Misbah.woff2",
        "fonts/plus-jakarta-sans-latin.woff2",
        "fonts/plus-jakarta-sans-latin-ext.woff2",
        "fonts/plus-jakarta-sans-italic-latin.woff2",
        "fonts/plus-jakarta-sans-italic-latin-ext.woff2",
        "icons/icon-16.svg",
        "icons/icon-16.png",
        "icons/icon-48.png",
        "icons/icon-128.png",
        "icons/icon-192.png",
        "icons/icon-512.png",
        "icons/icon-maskable-512.png",
        "icons/apple-touch-icon.png",
        "audio/tarhiim.wav",
        "audio/adzan-regular.wav",
        "audio/adzan-subuh.wav",
        "audio/doa-setelah-adzan.wav",
      ],
      manifest: {
        name: "Tadzkira — Pengingat Sholat & Amaliah",
        short_name: "Tadzkira",
        description:
          "Pengingat jadwal sholat Kemenag RI, Al-Qur'an Tajwid, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi, dan Sholat Sunnah.",
        theme_color: "#115736",
        background_color: "#f4f7f5",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "icons/icon-48.png",
            sizes: "48x48",
            type: "image/png",
          },
          {
            src: "icons/icon-128.png",
            sizes: "128x128",
            type: "image/png",
          },
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "icons/icon-16.svg",
            sizes: "any",
            type: "image/svg+xml",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg,wav}"],
        runtimeCaching: [
          {
            urlPattern: /\/data\/hadith-.*\.json$/,
            handler: "CacheFirst",
            options: {
              cacheName: "tadzkira-hadith-data",
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8080",
        changeOrigin: true,
      },
    },
  },
});
