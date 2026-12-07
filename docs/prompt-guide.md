# Phased Build & Transition Playbook — Tadzkira

**Document Control**
- **Version:** 1.1
- **Owner:** Delva Gestio
- **Purpose:** Reproducible AI Engineering Prompts & Phase Gate Transition Guide
- **Last Updated:** 2026-12-08

---

## How to Use This Playbook

Prompts in **Part A** capture the exact sequential build plan used to construct **Phase 1 (`apps/browser-extension/`)**. **Part B** defines the locked kickoff prompt for **Phase 2 (`apps/mobile/`)**, gated behind live Chrome and Edge manual verification (`M6b`).

---

## Part A — Phase 1 Reference Playbook (Core Implemented)

### Step 1 — MV3 Extension Scaffolding (`M1`) — *Completed*
> "Read `GEMINI.md`, `docs/PRD.md`, and `docs/architecture.md`. Initialize the Chrome and Edge Manifest V3 extension inside `apps/browser-extension/` using TypeScript, React, Tailwind CSS v4, and Vite. Configure `public/manifest.json` with minimal permissions (`alarms`, `storage`, `offscreen`), generate `16/48/128` px icons, and ensure `npm run build` outputs a clean `dist/` folder ready for Load unpacked."

### Step 2 — Minimalist Popup & Options UI (`M5`) — *Completed*
> "Read `docs/PRD.md` Feature 4 and Non-Goals. Build `src/popup/` (5-time schedule, live countdown + prayer cycle rail, quick audio stop/volume/test controls, 1-tap mute, and Doa Setelah Adzan) and `src/options/` (city presets + search, coordinates, `-15..+15` minute offsets, Subuh 10m / Dzuhur-Ashar-Maghrib 5–10m / Isya off Tarhiim rules, and 4-slot bundled/stream/upload audio settings)."

### Step 3 — Hybrid Prayer Engine & Local Persistence (`M2`) — *Completed*
> "Read `docs/ERD.md` Part A and `docs/feature-map.md`. Implement `src/core/` to fetch schedules from MyQuran API v2, cache daily schedules in `chrome.storage.local`, fall back automatically to local `adhan` Kemenag RI calculation offline, and store custom audio uploads in `IndexedDB`. Cover Tarhiim rules, schedule fallback, and Doa data with Vitest unit tests."

### Step 4 — Stateless Service Worker & Offscreen Audio (`M3 & M4`) — *Completed*
> "Read `docs/architecture.md` and the `chrome-extensions` skill. Implement `src/background/index.ts` (stateless Service Worker using `chrome.alarms`) and `src/offscreen/offscreen.ts` (background audio player supporting bundled `.wav`, HTTPS streaming with offline fallback, `IndexedDB` uploads, single-playback lock, and auto-chained `doa_adzan`), then wire them cleanly to Popup and Options via `async/await` runtime messaging."

### Step 5 — Automated Verification & Chrome/Edge Manual QA (`M6`) — *Automated Pass / Manual QA Pending*
> "Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` in `apps/browser-extension/`. Once all automated checks pass cleanly, load `apps/browser-extension/dist/` in Google Chrome (`chrome://extensions`) and Microsoft Edge (`edge://extensions`) via Developer mode to manually verify Tarhiim lead times, Adzan Subuh, Adzan Reguler, automatic Doa Setelah Adzan playback, and quick stop controls."

---

## Part B — Phase 2 Kickoff Prompt (Gated Until M6b Sign-Off)

### Step 6 — Transition to Phase 2 Mobile `.apk` (`apps/mobile/`) — *Upcoming*
> "Phase 1 Chrome and Edge extension manual QA (`M6b`) is signed off and stable. Read `docs/PRD.md`, `docs/ERD.md` Part B, and `apps/mobile/README.md` to review product goals, relational entity modeling, and target mobile tech stack options for `apps/mobile/` (Android `.apk`). Enforce the absolute content governance rule: all Amaliah TQN PP Suryalaya content (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and *Sholat Sunnah* instructions guided by *Abah Anom* MUST originate exclusively from official Pondok Pesantren Suryalaya references, and obtain explicit user approval before creating any user auth or database migration."
