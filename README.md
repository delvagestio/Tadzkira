# Tadzkira

![Platform](https://img.shields.io/badge/Platform-Chrome%20%26%20Edge%20(MV3)-0f5132?style=flat-square)
![Phase 1 Status](https://img.shields.io/badge/Phase%201-Core%20Implemented%20%E2%80%A2%20Automated%20Checks%20Passed-198754?style=flat-square)
![Manual QA](https://img.shields.io/badge/Browser%20QA-Pending%20Manual%20Verification-b45309?style=flat-square)
![Architecture](https://img.shields.io/badge/Architecture-Local--First%20%E2%80%A2%20Zero%20Backend-1e3a8a?style=flat-square)

---

## Table of Contents

- [Overview](#overview)
- [Key Capabilities & Business Rules](#key-capabilities--business-rules)
- [System Architecture (Manifest V3)](#system-architecture-manifest-v3)
- [Tech Stack](#tech-stack)
- [Getting Started & Quality Gates](#getting-started--quality-gates)
- [Monorepo Structure](#monorepo-structure)
- [Documentation Index](#documentation-index)
- [Product Roadmap & Content Governance](#product-roadmap--content-governance)
- [Privacy & Security Guarantees](#privacy--security-guarantees)

---

## Overview

**Tadzkira** is built in deliberate, phased milestones so every component stays reliable and free from scope creep:

1. **Phase 1 — Chrome & Edge Browser Extension (`apps/browser-extension/`):** A local-first Manifest V3 extension delivering hybrid 5-time prayer schedules, deterministic Sholawat Tarhiim pre-adzan reminders, dedicated Subuh and Regular Adzan playback, automatic post-adzan Doa playback, and a distraction-free popup + options interface.
2. **Phase 2 — Android Fullstack Mobile App (`apps/mobile/`):** Planned after Phase 1 browser QA stability, expanding into Digital Al-Qur'an with Tajweed, daily supplications (*Doa*), Amaliah TQN PP Suryalaya (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*), *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* guided by the mandate of Syekh Ahmad Shohibul Wa'fa Tajul Arifin (*Abah Anom*).
3. **Phase 3 — Future Mobile Enhancements:** Extended worship and companion features once Phase 2 is stable in production.

---

## Key Capabilities & Business Rules

### 1. Online-First Kemenag RI Prayer Schedule Engine
- **Online Source (MyQuran):** Always syncs the daily 5-time schedule online through the public **MyQuran API v2**, a third-party service that republishes Bimas Islam Kemenag RI data and can differ from the current official SIHAT figures by a few minutes in some regions (`https://api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{YYYY-MM-DD}`). The `kemenagCityId` is resolved offline from device geolocation against the bundled 514 Indonesian regency/city dataset. Sync runs on popup open, browser startup, install, the midnight refresh, and every 60-minute alarm.
- **Offline Kemenag RI Fallback:** Computes local prayer times with the `adhan` library using **Kemenag RI** parameters only when the online request fails or times out without a valid same-day online cache, or when the device is more than `150 km` from any Indonesian city. A valid same-day online schedule is never downgraded to the offline result.
- **Per-Prayer Mute:** Supports per-prayer 1-tap mute toggles without deleting scheduled alarms.

### 2. Deterministic Tarhiim, Adzan & Doa Sequence

Every prayer enforces strict domain rules implemented in `src/core/tarhiimRules.ts`:

| Prayer | Sholawat Tarhiim Timing | Adzan Track Slot | Post-Adzan Automation |
| :--- | :--- | :--- | :--- |
| **Subuh** | **Locked ON** at exactly `10` min before Adzan | `adzan_subuh` (*Assholatu Khoirum Minannaum*) | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Dzuhur** | Toggleable ON/OFF, configurable `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Ashar** | Toggleable ON/OFF, configurable `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Maghrib** | Toggleable ON/OFF, configurable `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Isya** | **Locked OFF** (`0` min, disabled) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |

### 3. Hybrid Offscreen Audio Engine (4 Track Slots)
Each audio slot (`tarhiim`, `adzan_regular`, `adzan_subuh`, `doa_adzan`) supports three source modes:
- **Bundled Offline Audio (`bundled`):** Lightweight `.wav` reminder chimes pre-packaged in `public/audio/` for immediate 100% offline operation.
- **User Audio Uploads (`custom_idb`):** Accepts local `.mp3`, `.ogg`, `.wav`, and `.webm` files (max `15 MB` per slot) persisted inside browser `IndexedDB` (`tadzkira-audio-db`).
- **HTTPS Streaming (`stream_https`):** Strict `https:` URL validation with automatic local fallback to `bundled` audio if the network stream fails or drops.

### 4. Distraction-Free Popup & Options UX
- **Popup (`400px` wide):** Displays an animated non-clickable **Tadzkira** emblem, Gregorian and Hijri dates, next-prayer countdown + clean **Prayer Cycle Progress Rail**, a rotating 5-minute **Shahih Hadith** card drawn from an offline `10,000`-hadith corpus (`HR. Imam Bukhari`, `HR. Imam Muslim`, `HR. Imam At-Tirmidzi`, `HR. Imam Abu Dawud`, `HR. Imam An-Nasa'i`, `HR. Imam Ibnu Majah`) that shows only a concise summary with a single **Tampilkan semua** button opening a reader modal with the original Arabic script, Latin text, and the full Indonesian **Terjemahan**, streamlined 5-prayer rows with animated non-clickable phase icons and 1-tap mute toggles, quick audio controls (global volume slider, 1-click stop, test Tarhiim/Adzan/Doa playback), and a streamlined, theme-harmonized **Doa Setelah Adzan** reader set in the official Kemenag RI **LPMQ Isep Misbah** mushaf typeface.
- **Minimal-Intrusion Guarantee:** Intentionally omits desktop push notifications (`chrome.notifications`) and toolbar badge counters (`chrome.action.setBadgeText`).

---

## System Architecture (Manifest V3)

Tadzkira strictly adheres to Chromium **Manifest V3** constraints for both Google Chrome and Microsoft Edge:

- **Stateless Service Worker (`src/background/index.ts`):** Holds zero long-lived in-memory mutable state across idle termination. All settings, cached schedules, alarm metadata, and playback states live in `chrome.storage.local`. Uses `chrome.alarms` (including `tadzkira_daily_refresh`) instead of `setTimeout`/`setInterval`, and re-syncs cleanly on `chrome.runtime.onInstalled` and `chrome.runtime.onStartup`.
- **Offscreen Document Audio Engine (`src/offscreen/offscreen.ts`):** Because MV3 Service Workers have no DOM `Audio` API, playback runs inside an isolated `chrome.offscreen` document managed via `async/await` `chrome.runtime.sendMessage` contracts. Enforces a **Single Playback Lock** (stopping Tarhiim or preview audio cleanly before Adzan starts) and emits `OFFSCREEN_AUDIO_ENDED` to chain `doa_adzan` automatically after Adzan completes naturally.
- **Storage Partitioning:**
  - `chrome.storage.local` — light JSON configuration and state (`tadzkira_user_settings`, `tadzkira_daily_schedule`, `tadzkira_scheduled_alarms`, `tadzkira_audio_playback`).
  - `IndexedDB` (`tadzkira-audio-db` v1, store `custom_audio_files`, keyPath `slot`) — binary user-uploaded audio blobs up to `15 MB`.
- **Least-Privilege Manifest (`public/manifest.json`):**
  - Permissions: `["alarms", "storage", "offscreen"]`
  - Host Permissions: `["https://api.myquran.com/*"]`
  - Excluded by Design: zero `notifications`, zero `tabs`, zero `content_scripts`, and zero `<all_urls>`.

---

## Tech Stack

Verified against `apps/browser-extension/package.json`:

| Layer | Technology | Version | Role |
| :--- | :--- | :--- | :--- |
| **Extension Standard** | Chromium Manifest V3 | `v3` | Cross-browser single codebase for Chrome & Edge |
| **UI Framework** | React + React DOM | `^19.0.0` | Popup & Options views |
| **Language** | TypeScript | `^5.7.3` | Strict type safety across core, worker, offscreen, and UI |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.0.0` | Token-driven light/dark theme & responsive layout |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^4.3.4` | Multi-entry bundle (`popup`, `options`, `offscreen`, `background`) |
| **Prayer Math** | `adhan` | `^4.4.3` | Offline Kemenag RI prayer time calculation (fallback only) |
| **Test Runner** | Vitest | `^3.0.5` | Deterministic unit tests (4 suites, 32 passing tests) |
| **Linter** | ESLint + `typescript-eslint` | `^10.16.0` / `^8.74.0` | Static code quality and React Hooks enforcement |

---

## Getting Started & Quality Gates

### Prerequisites
- **Node.js** `18+` or `20+` and `npm`
- **Google Chrome** or **Microsoft Edge** (for local `Load unpacked` installation and manual QA)

### Local Setup & Verification

Run all commands inside `apps/browser-extension/`:

```bash
cd apps/browser-extension
npm install

# Quality verification gates
npm run typecheck    # TypeScript check (tsc --noEmit)
npm run lint         # ESLint across all modules
npm test             # Vitest unit suites (4 suites, 32 tests)
npm run build        # Production MV3 bundle -> dist/
```

Additional development scripts in `apps/browser-extension/package.json`:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `vite build --watch` | Continuous watch build outputting to `dist/` during local development |
| `npm run generate:assets` | `node scripts/generate-assets.mjs` | Regenerates extension icons (`16`, `48`, `128` px) and offline placeholder `.wav` files |
| `npm run build:hadith` | `node scripts/build-hadith-dataset.mjs` | Rebuilds the offline 10,000 verified Shahih Hadith index and Arabic/Indonesian shards (`public/data/`) |

### Load Unpacked in Chrome or Edge

1. Run `npm run build` in `apps/browser-extension/` to generate `apps/browser-extension/dist/`.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select `apps/browser-extension/dist/`.

> **Note on Bundled Audio:** The four `.wav` files in `apps/browser-extension/public/audio/` (`tarhiim.wav`, `adzan-regular.wav`, `adzan-subuh.wav`, `doa-setelah-adzan.wav`) are lightweight synthetic chime placeholders so the extension works cleanly 100% offline out of the box. Replace them anytime by uploading your own `.mp3`/`.ogg`/`.wav`/`.webm` recordings in **Options**, configuring a verified `https://` audio stream, or overwriting files in `public/audio/`.

---

## Monorepo Structure

```text
Tadzkira/
├── apps/
│   ├── browser-extension/            # Phase 1: Chrome & Edge Manifest V3 extension
│   │   ├── public/
│   │   │   ├── manifest.json         # Minimal-permission MV3 manifest
│   │   │   ├── data/                 # Offline 10k Shahih Hadith index & 10 Arabic/ID shards
│   │   │   ├── fonts/                # Official Kemenag RI LPMQ Isep Misbah WOFF2 mushaf font
│   │   │   ├── icons/                # icon-16.svg & rasterized PNGs (16, 48, 128)
│   │   │   └── audio/                # Bundled offline .wav placeholders (4 slots)
│   │   ├── scripts/
│   │   │   ├── generate-assets.mjs   # Icon & audio placeholder asset generator
│   │   │   └── build-hadith-dataset.mjs # Verified 10,000 Shahih Hadith dataset builder
│   │   ├── src/
│   │   │   ├── background/           # Stateless MV3 Service Worker (chrome.alarms)
│   │   │   ├── offscreen/            # Offscreen Document background audio player
│   │   │   ├── popup/                # Minimalist toolbar popup UI
│   │   │   ├── options/              # Settings page (city, offsets, Tarhiim, audio)
│   │   │   ├── core/                 # Schedule, Tarhiim, 10k Hadith loader, storage, IDB + __tests__/
│   │   │   └── shared/               # Contracts, animated logo/icons, Doa Adzan, CSS tokens
│   │   └── package.json
│   └── mobile/                       # Phase 2: Android .apk specification (pending Phase 1 QA)
├── docs/                             # Product & Technical Blueprint Documentation Hub
│   ├── README.md                     # Documentation registry, reading order & governance
│   ├── PRD.md                        # Product Requirements, Acceptance Criteria & Non-Goals
│   ├── architecture.md               # MV3 technical architecture & runtime sequences
│   ├── ERD.md                        # Phase 1 local storage & Phase 2 conceptual ERD
│   ├── feature-map.md                # 3-element module/entity/integration traceability map
│   └── prompt-guide.md               # Phased AI build & Phase 2 handoff prompts
├── .agents/skills/                   # On-demand agent skill references
├── .kanban/                          # Local Phase 1 PRD-to-Kanban board (9/9 tasks complete)
├── GEMINI.md                         # Root AI agent engineering contract & guardrails
└── README.md                         # Project engineering overview (this file)
```

---

## Documentation Index

Start with [docs/README.md](./docs/README.md) for the full documentation hub, or jump directly to the specification you need:

| Document | Audience | Scope |
| :--- | :--- | :--- |
| [docs/README.md](./docs/README.md) | All Contributors | Master documentation registry, reading order, and governance rules |
| [docs/PRD.md](./docs/PRD.md) | Product & Engineering | Vision, 3-phase roadmap, acceptance criteria, Non-Goals, and milestones |
| [docs/architecture.md](./docs/architecture.md) | Engineers & Reviewers | MV3 component model, Service Worker/Offscreen sequences, and permissions |
| [docs/ERD.md](./docs/ERD.md) | Engineers & Architects | Phase 1 browser storage schemas and Phase 2 conceptual relational ERD |
| [docs/feature-map.md](./docs/feature-map.md) | Product & QA | End-to-end mapping of Feature Modules, Data Entities, and Integrations |
| [docs/prompt-guide.md](./docs/prompt-guide.md) | AI-Assisted Builders | Phase 1 reproducible build playbook and Phase 2 kickoff prompt |
| [apps/browser-extension/README.md](./apps/browser-extension/README.md) | Extension Developers | Package internals, build verification, and Chrome/Edge loading steps |
| [apps/mobile/README.md](./apps/mobile/README.md) | Mobile Product & Dev | Phase 2 Android `.apk` scope and TQN PP Suryalaya source mandate |
| [GEMINI.md](./GEMINI.md) | AI Coding Agents | Repository contract, verification commands, and strict guardrails |

---

## Product Roadmap & Content Governance

| Phase | Deliverable | Current Status |
| :--- | :--- | :--- |
| **Phase 1** | Chrome & Edge MV3 Extension (`apps/browser-extension/`) | Core complete; `typecheck`, `lint`, `test` (28/28), and `build` pass; live browser QA pending |
| **Phase 2** | Android Fullstack Mobile `.apk` (`apps/mobile/`) | Planned; gated behind Phase 1 Chrome/Edge manual verification & stability |
| **Phase 3** | Advanced Mobile Companion Features | Backlog; unscheduled pending Phase 2 stabilization |

> **Non-Negotiable Content Governance Rule (Phase 2 — TQN PP Suryalaya):**
> All texts, liturgies, sequences, and teachings related to **Amaliah TQN PP Suryalaya** (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and the *Sholat Sunnah* guidance of **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)** **MUST** be sourced exclusively from official **Pondok Pesantren Suryalaya** references. Cross-mixing unofficial or unverified third-party sources is strictly prohibited.

---

## Privacy & Security Guarantees

- **Zero Server Storage & Zero Accounts (Phase 1):** All user preferences, prayer caches, alarm metadata, and custom audio blobs reside exclusively on the user's device.
- **Zero Secrets in Repository:** Uses the public MyQuran v2 schedule endpoint with no embedded API keys or credentials.
- **Strict Network & URL Boundaries:** Extension host access is locked solely to `https://api.myquran.com/*`, and custom streaming slots reject non-`https:` URLs with automatic offline fallback.
- **Zero Host-Page Injection:** No `content_scripts`, no `<all_urls>`, and no telemetry or analytics scripts.
