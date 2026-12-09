# Tadzkira Web PWA & Capacitor Android (`apps/web/`)

> Responsive Web PWA and Capacitor Android wrapper delivering all 6 worship modules paired with the Rust Axum API (`apps/api/`) and local `IndexedDB` storage (`tadzkira-web-db`).

## Stack & Integrations
- **UI & Build:** React 19, Vite 6, TypeScript, Tailwind CSS v4, `vite-plugin-pwa`, Lucide Icons.
- **API & Cache:** Generated OpenAPI types (`src/api/schema.d.ts` via `openapi-typescript`), `src/api/client.ts` (`credentials: "include"` + IndexedDB fallback snapshots), and TanStack Query (`src/api/queries.ts`).
- **Offline Assets:** Kemenag RI LPMQ Isep Misbah font (`public/fonts/LPMQ-Isep-Misbah.woff2`), 10,000 Shahih Hadith shards (`public/data/`), and bundled Tarhiim/Adzan/Doa audio (`public/audio/`).
- **Android Wrapper:** `capacitor.config.ts`, `android/`, and `src/core/nativeBridge.ts` (`@capacitor/local-notifications`).

## Verification Commands
```bash
npm ci
npm run generate:api   # Regenerate src/api/schema.d.ts from ../api/openapi.json
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm test               # Vitest unit suites (8 files, 18 tests)
npm run build          # Production PWA bundle -> dist/
npm run cap:sync       # Build dist/ and sync Capacitor Android project
```
