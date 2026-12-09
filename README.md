# Tadzkira

![Platform](https://img.shields.io/badge/Phase%201-Chrome%20%26%20Edge%20(MV3)-0f5132?style=flat-square)
![Phase 1 Status](https://img.shields.io/badge/Phase%201%20Checks-41%2F41%20Tests%20Passed-198754?style=flat-square)
![Manual QA](https://img.shields.io/badge/Extension%20QA-Pending%20Manual%20Verification-b45309?style=flat-square)
![Phase 2 Plan](https://img.shields.io/badge/Phase%202-Fullstack%20Web%20PWA%20%2B%20APK%20Planned-1e3a8a?style=flat-square)

---

## Table of Contents

- [Overview](#overview)
- [Key Capabilities & Business Rules](#key-capabilities--business-rules)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Getting Started & Quality Gates](#getting-started--quality-gates)
- [Monorepo Structure](#monorepo-structure)
- [Documentation Index](#documentation-index)
- [Product Roadmap & Content Governance](#product-roadmap--content-governance)
- [Privacy & Security Guarantees](#privacy--security-guarantees)

---

## Overview

**Tadzkira** is a personal worship reminder ecosystem built in two complementary phases:

1. **Phase 1 — Chrome & Edge Browser Extension (`apps/browser-extension/`):** A local-first Manifest V3 extension delivering online-first MyQuran (Bimas Islam Kemenag RI data) 5-time prayer schedules with offline `adhan` fallback, deterministic Sholawat Tarhiim pre-adzan cues, dedicated Subuh and Regular Adzan playback, automatic *Doa Setelah Adzan* playback, and a distraction-free popup + options interface.
2. **Phase 2 — Browser-Based Fullstack Web PWA + Capacitor Android `.apk` (`apps/web/`, `apps/api/`, `deploy/`):** Planned on a 7-layer stack (React + Vite + Tailwind v4 PWA, Rust Axum, PostgreSQL + SQLx, `utoipa` OpenAPI, TanStack Query + `IndexedDB`, Vitest/`cargo test`/`agent-browser`/`k6`/security audit, Linux Homeserver Docker Compose + GitHub Actions Android `.apk`). Delivers all 6 worship modules together—Prayer/Adzan/Hadith, Digital Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., and Sholat Sunnah (*Abah Anom*)—with zero public user accounts and a single-admin verification CMS.

---

## Key Capabilities & Business Rules

### 1. Online-First Kemenag RI Prayer Schedule Engine
- **Online Source (MyQuran):** Syncs the daily 5-time schedule online through **MyQuran API v2** (`https://api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{YYYY-MM-DD}`), where `kemenagCityId` is resolved offline from device geolocation against the bundled `514` Indonesian regency/city dataset.
- **Offline Kemenag RI Fallback:** Computes local prayer times using `adhan` (**Kemenag RI** parameters) only when the online request fails/times out without a valid same-day online cache, or when the device is more than `150 km` from any Indonesian city.
- **Per-Prayer Mute:** Supports 1-tap per-prayer mute toggles without deleting scheduled alarms.

### 2. Deterministic Tarhiim, Adzan & Doa Sequence

Every prayer enforces strict domain rules implemented in `apps/browser-extension/src/core/tarhiimRules.ts`:

| Prayer | Sholawat Tarhiim Timing | Adzan Track Slot | Post-Adzan Automation |
| :--- | :--- | :--- | :--- |
| **Subuh** | **Locked ON** at `10` min before Adzan | `adzan_subuh` (*Assholatu Khoirum Minannaum*) | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Dzuhur** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Ashar** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Maghrib** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |
| **Isya** | **Locked OFF** (`0` min, disabled) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends naturally |

### 3. Hybrid Audio Engine (4 Track Slots) & Mushaf Assets
- Supports **Bundled Offline Audio (`bundled`)**, **User Uploads (`custom_idb`, `.mp3`/`.ogg`/`.wav`/`.webm` `<= 15 MB`)**, and **HTTPS Streaming (`stream_https`)** with automatic offline fallback.
- Includes the offline bundled Kemenag RI **LPMQ Isep Misbah** mushaf typeface (`LPMQ-Isep-Misbah.woff2`) and an offline `10,000`-narration **Shahih Hadith** dataset across 6 Imams.

---

## System Architecture

- **Phase 1 (`apps/browser-extension/`):** Stateless MV3 Service Worker (`chrome.alarms`) + single `chrome.offscreen` document (`AUDIO_PLAYBACK` + `GEOLOCATION`), `chrome.storage.local`, and `IndexedDB` (`tadzkira-audio-db`). Minimal manifest permissions: `["alarms", "storage", "offscreen", "geolocation"]` and single host permission `["https://api.myquran.com/*"]`.
- **Phase 2 (Planned):**
  - `apps/web/`: Vite + React 19 + Tailwind CSS v4 + `vite-plugin-pwa` + TanStack Query + `IndexedDB` (`tadzkira-web-db`) + Capacitor Android wrapper with native exact-alarm & background audio bridge.
  - `apps/api/`: Rust + Axum + Tokio + SQLx (`PostgreSQL 17`) + `utoipa` OpenAPI 3.1 + Argon2id single-admin session auth.
  - `deploy/`: Linux homeserver Docker Compose behind the owner's custom HTTPS domain + `.github/workflows/android-apk.yml`.

---

## Tech Stack

### Phase 1 (`apps/browser-extension/package.json`)
| Layer | Technology | Version | Role |
| :--- | :--- | :--- | :--- |
| **Extension Standard** | Chromium Manifest V3 | `v3` | Cross-browser single codebase for Chrome & Edge |
| **UI Framework** | React + React DOM | `^19.0.0` | Popup & Options views |
| **Language & Styling** | TypeScript + Tailwind CSS | `^5.7.3` / `^4.0.0` | Strict typing & token-driven light/dark theme |
| **Build & Test** | Vite + Vitest + ESLint | `^6` / `^3.0.5` / `^10.16.0` | Multi-entry bundle & `41/41` passing unit tests |
| **Prayer Math** | `adhan` | `^4.4.3` | Offline Kemenag RI fallback calculation |

### Phase 2 Planned Stack
- **Frontend & APK:** Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + Capacitor Android
- **Backend & DB:** Rust + Axum + Tokio + PostgreSQL 17 + SQLx + `utoipa` OpenAPI 3.1
- **Integration & QA:** TanStack Query + `openapi-typescript` + `IndexedDB` + Vitest + `cargo test` + `agent-browser` + `k6` + Admin Security Audit
- **Deploy:** Self-hosted Linux Homeserver Docker Compose + GitHub Actions Android `.apk`

---

## Getting Started & Quality Gates

Run Phase 1 extension verification commands inside `apps/browser-extension/`:

```bash
cd apps/browser-extension
npm install

npm run typecheck    # TypeScript check (tsc --noEmit)
npm run lint         # ESLint across all modules
npm test             # Vitest unit suites (5 files, 41 tests)
npm run build        # Production MV3 bundle -> dist/
```

### Load Unpacked in Chrome or Edge
1. Run `npm run build` inside `apps/browser-extension/` to generate `dist/`.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge), enable **Developer mode**, click **Load unpacked**, and select `apps/browser-extension/dist/`.

---

## Monorepo Structure

```text
Tadzkira/
├── apps/
│   ├── browser-extension/      # Phase 1: Chrome & Edge MV3 extension
│   ├── web/                    # Phase 2 (Planned): React PWA + Capacitor Android wrapper
│   ├── api/                    # Phase 2 (Planned): Rust Axum + SQLx + OpenAPI backend
│   └── mobile/                 # Phase 2 Android .apk architecture & governance brief
├── deploy/                     # Phase 2 (Planned): Linux homeserver Docker Compose
├── docs/                       # Product, Architecture, ERD, Feature Map, & Playbook
├── .studio/                    # Fullstack Studio PRD, Wiki, Summaries, & Kanban Board
├── .agents/skills/             # Project-local agent skill guides
├── .kanban/                    # Legacy Phase 1 extension Kanban board
├── GEMINI.md                   # Sole root AI engineering contract
└── README.md                   # Repository overview (this file)
```

---

## Documentation Index

| Document | Scope |
| :--- | :--- |
| [docs/README.md](./docs/README.md) | Master documentation registry, reading order, and governance rules |
| [.studio/PRD.md](./.studio/PRD.md) | Phase 2 Fullstack Studio comprehensive PRD |
| [.studio/BOARD.md](./.studio/BOARD.md) | Phase 2 atomic Kanban board (`27` tasks across 6 stages) |
| [docs/PRD.md](./docs/PRD.md) | Product vision, Phase 1 acceptance criteria, Phase 2 summary, Non-Goals |
| [docs/architecture.md](./docs/architecture.md) | Phase 1 MV3 & Phase 2 Fullstack PWA / Rust / Capacitor `.apk` architecture |
| [docs/ERD.md](./docs/ERD.md) | Phase 1 local schemas & Phase 2 PostgreSQL + `IndexedDB` schemas |
| [docs/feature-map.md](./docs/feature-map.md) | 3-element traceability across Modules, Data Entities, and Integrations |
| [docs/prompt-guide.md](./docs/prompt-guide.md) | Phase 1 reference playbook & Phase 2 Fullstack Studio stage prompts |
| [apps/browser-extension/README.md](./apps/browser-extension/README.md) | Extension internals, scripts, and Chrome/Edge loading steps |
| [apps/mobile/README.md](./apps/mobile/README.md) | Phase 2 Capacitor Android `.apk` wrapper scope & PP Suryalaya mandate |
| [GEMINI.md](./GEMINI.md) | Root AI agent contract & strict guardrails |

---

## Product Roadmap & Content Governance

- **Phase 1:** Chrome & Edge MV3 Extension — core complete (`41/41` automated tests passing); live browser manual QA (`M6b`) pending.
- **Phase 2:** Browser-Based Fullstack Web PWA + Rust API + Capacitor Android `.apk` — Stage 1 Planning complete in `.studio/`.
- **Phase 3:** Future worship companion enhancements — backlog.

> **Non-Negotiable Content Governance Rule (Phase 2 — TQN PP Suryalaya):**
> All texts, liturgies, sequences, and teachings related to **Amaliah TQN PP Suryalaya** (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and the *Sholat Sunnah* guidance of **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)** **MUST** be sourced exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`).

---

## Privacy & Security Guarantees

- **Zero Public User Accounts (Phase 1 & 2):** Prayer preferences, custom audio blobs, Al-Qur'an bookmarks, Tasbih counts, and daily worship logs stay strictly local on device.
- **Single-Admin Protection (Phase 2):** Only `/admin` uses authentication—provisioned from homeserver env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`), hashed with Argon2id, backed by PostgreSQL `admin_sessions` (`HttpOnly`, `SameSite=Lax`, `Secure` cookies), and protected by Origin/CSRF checks and rate limits.
- **Zero Hardcoded Secrets:** All runtime credentials live exclusively in homeserver environment variables excluded by `.gitignore`.
