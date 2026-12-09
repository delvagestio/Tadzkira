# Tadzkira

![Platform](https://img.shields.io/badge/Phase%201-Chrome%20%26%20Edge%20(MV3)-0f5132?style=flat-square)
![Phase 1 Checks](https://img.shields.io/badge/Phase%201%20Checks-41%2F41%20Tests%20Passed-198754?style=flat-square)
![Phase 2 Checks](https://img.shields.io/badge/Phase%202%20Web%20%2B%20API-Verified%20(27%2F27%20Tasks)-198754?style=flat-square)
![Manual QA](https://img.shields.io/badge/Extension%20Manual%20QA-Pending%20M6b-b45309?style=flat-square)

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

1. **Phase 1 — Chrome & Edge Browser Extension (`apps/browser-extension/`):** Local-first Manifest V3 extension delivering online-first MyQuran (Bimas Islam Kemenag RI data) 5-time prayer schedules with offline `adhan` fallback, deterministic Sholawat Tarhiim pre-adzan cues, dedicated Subuh and Regular Adzan playback, automatic *Doa Setelah Adzan* playback, and a distraction-free popup + options interface.
2. **Phase 2 — Browser-Based Fullstack Web PWA + Capacitor Android `.apk` (`apps/web/`, `apps/api/`, `deploy/`):** Fullstack PWA built with React 19 + Vite + Tailwind CSS v4 + TanStack Query + `IndexedDB` (`tadzkira-web-db`), Rust + Axum + SQLx (`PostgreSQL 17`) + `utoipa` OpenAPI 3.1, Capacitor Android wrapper (`.github/workflows/android-apk.yml`), and Docker Compose deployment for the Linux homeserver. Delivers all 6 modules together—Prayer/Adzan/10k Hadith, Digital Al-Qur'an Tajweed (114 Surahs / 6,236 Ayahs), Doa Harian (108 verified entries), Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., and Sholat Sunnah (*Abah Anom*)—with zero public accounts and a single-admin verification CMS.

---

## Key Capabilities & Business Rules

### 1. Online-First Kemenag RI Prayer Schedule Engine
- **Online Source (MyQuran):** Syncs the daily 5-time schedule online through **MyQuran API v2** (`https://api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{YYYY-MM-DD}`), resolved offline against the bundled `514` Indonesian regency/city dataset.
- **Offline Kemenag RI Fallback:** Computes local prayer times using `adhan` (**Kemenag RI** parameters) only when the online request fails without a valid same-day cache, or when the device is more than `150 km` from any Indonesian city.
- **Per-Prayer Mute:** Supports 1-tap per-prayer mute toggles without deleting scheduled alarms.

### 2. Deterministic Tarhiim, Adzan & Doa Sequence

Shared identically across Phase 1 (`apps/browser-extension/`) and Phase 2 (`apps/web/` + Capacitor Android bridge):

| Prayer | Sholawat Tarhiim Timing | Adzan Track Slot | Post-Adzan Automation |
| :--- | :--- | :--- | :--- |
| **Subuh** | **Locked ON** at `10` min before Adzan | `adzan_subuh` (*Assholatu Khoirum Minannaum*) | Automatically plays `doa_adzan` when Adzan ends |
| **Dzuhur** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends |
| **Ashar** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends |
| **Maghrib** | Toggleable ON/OFF, `5–10` min (default `7`) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends |
| **Isya** | **Locked OFF** (`0` min, disabled) | `adzan_regular` | Automatically plays `doa_adzan` when Adzan ends |

### 3. Hybrid Audio Engine & Mushaf Assets
- Supports **Bundled Offline Audio (`bundled`)**, **User Uploads (`custom_idb`, `.mp3`/`.ogg`/`.wav`/`.webm` `<= 15 MB`)**, and **HTTPS Streaming (`stream_https`)** with automatic offline fallback.
- Bundles the Kemenag RI **LPMQ Isep Misbah** mushaf typeface (`LPMQ-Isep-Misbah.woff2`) and an offline `10,000`-narration **Shahih Hadith** dataset across 6 Imams.

---

## System Architecture

- **Phase 1 (`apps/browser-extension/`):** Stateless MV3 Service Worker (`chrome.alarms`) + single `chrome.offscreen` worker (`AUDIO_PLAYBACK` + `GEOLOCATION`), `chrome.storage.local`, and `IndexedDB` (`tadzkira-audio-db`). Minimal manifest permissions: `["alarms", "storage", "offscreen", "geolocation"]` and `["https://api.myquran.com/*"]`.
- **Phase 2 (`apps/web/` + `apps/api/` + `deploy/`):**
  - `apps/web/`: Vite 6 + React 19 + Tailwind CSS v4 + `vite-plugin-pwa` + TanStack Query + `openapi-typescript` + `IndexedDB` (`tadzkira-web-db`) + Capacitor Android (`apps/web/android/` & `nativeBridge.ts`).
  - `apps/api/`: Rust + Axum 0.8 + Tokio + SQLx 0.8 (`PostgreSQL 17`) + `utoipa` 5 OpenAPI 3.1 + Argon2id single-admin cookie sessions.
  - `deploy/`: Multi-stage Dockerfiles (`apps/api/Dockerfile`, `apps/web/Dockerfile`), Nginx SPA/API proxy, `deploy/docker-compose.yml`, and automated verification (`deploy/tests/`).

---

## Getting Started & Quality Gates

### Phase 1 (`apps/browser-extension/`)
```bash
cd apps/browser-extension
npm ci && npm run typecheck && npm run lint && npm test && npm run build
```
Verified automated checks: `41/41` Vitest tests passing (manual Chrome/Edge `M6b` QA still pending).

### Phase 2 Web PWA & Capacitor Android (`apps/web/`)
```bash
cd apps/web
npm ci && npm run typecheck && npm run lint && npm test && npm run build
```
Verified automated checks: `18/18` Vitest tests passing (`8` test files) and `vite-plugin-pwa` production build with zero mock fixtures.

### Phase 2 Rust API (`apps/api/`)
```bash
cd apps/api
cp .env.example .env
cargo clippy --all-targets -- -D warnings
cargo test
cargo run --bin migrate_and_seed
cargo test --test live_api_integration -- --ignored
```
Verified checks: `0` Clippy warnings, `7/7` offline unit/security tests, `1/1` live PostgreSQL integration test, and `k6` load benchmark (`5,940` requests, `0%` errors, `p95 = 44.59 ms`).

---

## Monorepo Structure

```text
Tadzkira/
├── .github/workflows/          # CI verification & Android APK build workflows
├── apps/
│   ├── browser-extension/      # Phase 1: Chrome & Edge MV3 extension
│   ├── web/                    # Phase 2: React PWA + Capacitor Android project
│   ├── api/                    # Phase 2: Rust Axum + SQLx + OpenAPI backend
│   └── mobile/                 # Phase 2 Android .apk architecture brief
├── deploy/                     # Homeserver Docker Compose, k6 load & security audit scripts
├── docs/                       # Product, Architecture, ERD, Feature Map, & Playbook
├── .studio/                    # Fullstack Studio PRD, Flow, ERD, Lessons, Roadmap, & Kanban
├── .kanban/                    # Legacy Phase 1 extension Kanban board
├── GEMINI.md                   # Sole root AI engineering contract
└── README.md                   # Repository overview
```

---

## Documentation Index

| Document | Scope |
| :--- | :--- |
| [docs/README.md](./docs/README.md) | Master documentation registry, reading order, and governance rules |
| [.studio/PRD.md](./.studio/PRD.md) | Phase 2 Fullstack Studio comprehensive PRD |
| [.studio/FLOW.md](./.studio/FLOW.md) | System, daily worship, and admin curation left-to-right diagrams |
| [.studio/ERD.md](./.studio/ERD.md) | Annotated 11-table PostgreSQL 17 relational schema |
| [.studio/BOARD.md](./.studio/BOARD.md) | Phase 2 atomic Kanban board (`27/27` tasks complete) |
| [docs/architecture.md](./docs/architecture.md) | Phase 1 MV3 & Phase 2 Fullstack PWA / Rust / Capacitor `.apk` architecture |
| [docs/ERD.md](./docs/ERD.md) | Phase 1 local schemas & Phase 2 PostgreSQL + `IndexedDB` schemas |
| [apps/browser-extension/README.md](./apps/browser-extension/README.md) | Extension internals and Chrome/Edge loading steps |
| [apps/web/README.md](./apps/web/README.md) | Web PWA + TanStack Query + Capacitor Android wrapper guide |
| [apps/api/README.md](./apps/api/README.md) | Rust Axum API, migrations, seeder, and security model |
| [apps/mobile/README.md](./apps/mobile/README.md) | Android `.apk` wrapper architecture & PP Suryalaya mandate |
| [deploy/README.md](./deploy/README.md) | Linux homeserver Docker Compose & reverse proxy setup |

---

## Product Roadmap & Content Governance

- **Phase 1:** Chrome & Edge MV3 Extension — core complete (`41/41` Vitest tests passing); live browser manual QA (`M6b`) pending.
- **Phase 2:** Web PWA + Rust API + Capacitor Android `.apk` — engineering complete (`27/27` Fullstack Studio tasks verified); homeserver container start & GitHub Actions APK download ready for owner execution.

> **Non-Negotiable Content Governance Rule (Phase 2 — TQN PP Suryalaya):**
> All texts, liturgies, sequences, and teachings related to **Amaliah TQN PP Suryalaya** (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and the *Sholat Sunnah* guidance of **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)** **MUST** originate exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`).

---

## Privacy & Security Guarantees

- **Zero Public User Accounts (Phase 1 & 2):** Prayer preferences, custom audio blobs, Al-Qur'an bookmarks, Tasbih counts, and daily worship logs stay strictly local on device.
- **Single-Admin Protection (Phase 2):** Only `/admin` uses authentication—env-provisioned (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`), hashed with Argon2id, backed by PostgreSQL `admin_sessions` (`HttpOnly`, `SameSite=Lax`, `Secure` cookies), protected by Origin/CSRF guards, rate limits, and immutable `content_revisions` logs.
- **Zero Hardcoded Secrets:** All runtime credentials reside exclusively in `.env` files ignored by Git.
