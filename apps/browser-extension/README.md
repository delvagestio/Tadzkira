# Tadzkira — Chrome & Edge Browser Extension (Phase 1)

A single-codebase **Manifest V3** browser extension engineered for **Google Chrome** and **Microsoft Edge**, delivering hybrid 5-time prayer schedules, deterministic Sholawat Tarhiim cues, Adzan playback, and automatic post-Adzan Doa playback with 100% local privacy.

---

## Package Structure

```text
apps/browser-extension/
├── public/
│   ├── manifest.json                 # Minimal MV3 permissions (alarms, storage, offscreen)
│   ├── icons/                        # Master icon-16.svg & rasterized PNGs (16, 48, 128 px)
│   └── audio/                        # 4 bundled offline .wav placeholders
├── scripts/
│   └── generate-assets.mjs           # Generates raster icons & offline placeholder .wav files
├── src/
│   ├── background/index.ts           # Stateless Service Worker (chrome.alarms & sync)
│   ├── offscreen/                    # chrome.offscreen audio engine & auto-Doa chaining
│   ├── popup/                        # Toolbar popup UI (400px, live cycle rail, quick controls)
│   ├── options/                      # Extension settings UI (city, offsets, Tarhiim, audio)
│   ├── core/                         # Schedule engine, Tarhiim rules, storage, IDB + unit tests
│   └── shared/                       # Types, constants, Doa Setelah Adzan, tokens, RPC client
├── eslint.config.js
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

> **Note on Bundled Audio (`public/audio/`):** The four packaged `.wav` tracks (`tarhiim.wav`, `adzan-regular.wav`, `adzan-subuh.wav`, `doa-setelah-adzan.wav`) are lightweight synthetic reminder chimes so the extension operates cleanly 100% offline out of the box. You can upload custom `.mp3`, `.ogg`, `.wav`, or `.webm` files (`<= 15 MB`) in **Options**, provide a verified `https://` audio stream URL, or overwrite the files inside `public/audio/`.

---

## Development & Quality Gate Scripts

Run all commands inside `apps/browser-extension/`:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm install` | `npm install` | Install package dependencies |
| `npm run dev` | `vite build --watch` | Continuous MV3 build into `dist/` during development |
| `npm run typecheck` | `tsc --noEmit` | Run strict TypeScript validation |
| `npm run lint` | `eslint .` | Check code quality and React Hooks rules |
| `npm test` | `vitest run` | Execute unit test suites (28 tests across 3 files) |
| `npm run build` | `vite build` | Build production Manifest V3 bundle into `dist/` |
| `npm run generate:assets` | `node scripts/generate-assets.mjs` | Regenerate icons (`16`, `48`, `128` px) and bundled `.wav` chimes |

---

## Loading Locally in Chrome or Edge (`Load unpacked`)

1. Run `npm run build` inside `apps/browser-extension/` to generate `dist/`.
2. Navigate to `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Toggle **Developer mode** on.
4. Click **Load unpacked** and select `apps/browser-extension/dist/`.

---

## Related Documentation

- [Root Repository README](../../README.md)
- [Documentation Hub](../../docs/README.md)
- [Technical Architecture](../../docs/architecture.md)
- [Data & Storage Schema](../../docs/ERD.md)
