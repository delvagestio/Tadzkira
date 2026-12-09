# Product Requirements Document (PRD) — Tadzkira

**Document Control**
- **Version:** 2.0
- **Product Owner:** Delva Gestio
- **Current Phase:** Phase 1 Complete (Manual Browser QA Pending) -> Phase 2 Planning Complete (Browser-Based Fullstack Web PWA + Capacitor Android `.apk`)
- **Status:** Phase 1 v1.2 Automated Gates Passed (`41/41` tests) | Phase 2 Stage 1 Planning Complete (`.studio/PRD.md`)
- **Last Updated:** 2026-12-09

---

## 1. Executive Summary

### Problem Statement
While working on a laptop or desktop browser, daily prayer times are easily missed without a calm, structured pre-prayer cue (*Sholawat Tarhiim*) and accurate Adzan audio (notably the dedicated *Subuh* phrasing, *Assholatu khoirum minannaum*). Across daily web and Android mobile usage, worship routines and **Amaliah TQN PP Suryalaya** practices also require a single, trusted personal application whose textual sources remain strictly verified.

### Product Vision
**Tadzkira** is a phased personal worship reminder ecosystem built around reliability, zero clutter, and strict source integrity:
- **Phase 1 (`apps/browser-extension/`):** A 100% local-first **Google Chrome & Microsoft Edge** Manifest V3 extension delivering online-first MyQuran (Bimas Islam Kemenag RI data) device-geolocation 5-time prayer schedules (with an offline `adhan` Kemenag RI fallback), deterministic Sholawat Tarhiim and Adzan scheduling, automatic *Doa Setelah Adzan* playback, summary-first Shahih Hadith reading with a full-text modal, and a calm popup experience.
- **Phase 2 (`apps/web/`, `apps/api/`, `deploy/`, & Capacitor Android `.apk`):** A browser-based fullstack **Web PWA** backed by a **Rust Axum + PostgreSQL** API deployed on the owner's Linux homeserver, and wrapped into an Android `.apk` via **Capacitor** and **GitHub Actions**. Delivers all 6 worship modules in the initial release—Prayer & Adzan Engine, Digital Al-Qur'an with Tajweed, daily *Doa Harian*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**—plus a local-only Daily Worship Log and a single-admin verification CMS.

### Target Personas
- **Primary End User (Phase 1 & Phase 2):** Individual Muslim user accessing Tadzkira on desktop Chrome/Edge, mobile web browsers, or the Capacitor Android `.apk` with **zero public accounts**, zero tracking, local-first personal state (`IndexedDB`), and dependable offline reading.
- **Content Governance Admin (Phase 2):** Single project owner managing and verifying official *Pondok Pesantren Suryalaya* and *Maulid* texts through a protected `/admin` panel configured via homeserver environment variables.

---

## 2. Strategic 3-Phase Roadmap

| Phase | Product Scope | Entry Gate / Governance | Current Status |
| :--- | :--- | :--- | :--- |
| **Phase 1 (MVP)** | Chrome & Edge MV3 extension: online-first MyQuran (Bimas Islam Kemenag RI data) device-geolocation 5-time schedule (offline `adhan` fallback), Tarhiim/Adzan rules, 4-slot hybrid audio engine, minimalist popup with summary-first Hadith card + full-text modal + Options UI | Strict adherence to Phase 1 Non-Goals below | v1.2 built; automated checks pass (41/41); manual browser QA pending |
| **Phase 2 (Fullstack Web PWA + Android `.apk`)** | Browser-based fullstack PWA (`apps/web/`) + Rust Axum/PostgreSQL API (`apps/api/`) + Capacitor Android `.apk` via GitHub Actions (`deploy/`): all 6 modules (Prayer/Adzan/Hadith, Digital Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah Abah Anom), local Worship Log, and single-admin CMS | **Absolute Rule:** All TQN PP Suryalaya and Abah Anom materials **MUST** originate strictly from official Pondok Pesantren Suryalaya references (`authority_code = 'PP_SURYALAYA'`). Zero public user registration; single homeserver admin only. Note: Phase 1 manual browser QA (`M6b`) remains tracked independently. | Stage 1 Planning Complete (`.studio/PRD.md`, `.studio/board.html`) |
| **Phase 3** | Advanced worship companion enhancements & optional telemetry-free sync improvements | Unlocked only after Phase 2 production stability on homeserver & Android `.apk` | Backlog (unscheduled) |

---

## 3. Success Criteria & Quality Metrics (Phase 1 & Phase 2)

| Metric | Target | Verification Method |
| :--- | :--- | :--- |
| **Phase 1 Cross-Browser Parity** | Single MV3 bundle loads cleanly in both Chrome & Edge | Manual `Load unpacked` QA (`M6b`) |
| **Online MyQuran Schedule & Location Continuity** | Daily schedule synced online from MyQuran (Bimas Islam Kemenag RI data) via `api.myquran.com`; automatic offline `adhan` Kemenag RI fallback on sync failure or outside Indonesia; graceful fallback to last saved coordinates or Jakarta | Vitest (`prayerSchedule.test.ts`, `location.test.ts`) + offline QA |
| **Tarhiim Rule Accuracy** | Subuh locked at 10m; Dzuhur/Ashar/Maghrib 5–10m; Isya locked OFF; auto-`doa_adzan` | Vitest (`tarhiimRules.test.ts`) |
| **Phase 1 Static & Unit Gate** | Zero TypeScript errors, zero ESLint errors, 100% test pass rate | `npm run typecheck`, `lint`, `test` (`41/41`), `build` |
| **Phase 2 Fullstack & APK Readiness** | All 6 modules offline-capable via `IndexedDB` + PWA; Rust Axum + PostgreSQL p95 latency `< 50 ms`; 0 critical/high issues in admin security audit; Capacitor Android `.apk` built cleanly via GitHub Actions with native alarm audio bridge | `Vitest`, `cargo test`, `agent-browser` (with user approval), `k6`, admin security checklist, GitHub Actions APK artifact |

---

## 4. Functional Requirements & Acceptance Criteria (Phase 1)

### Feature 1: Automatic Device-Geolocation 5-Time Prayer Schedule (Online-First MyQuran)
- **User Flow:** Extension automatically reads device coordinates (`navigator.geolocation`) on popup open, browser startup, midnight refresh (`tadzkira_daily_refresh`), and every `60` minutes via a single Offscreen Document (`AUDIO_PLAYBACK` + `GEOLOCATION`) -> resolves the nearest of the `514` Indonesian regencies/cities offline (Haversine) together with its MyQuran city ID (`kemenagCityId`) -> always syncs all 5 daily prayers online from MyQuran (`KEMENAG_ONLINE`) -> falls back to offline `adhan` Kemenag RI (`OFFLINE_ADHAN`) only on failure without a valid same-day cache or `> 150 km` outside Indonesia -> recalculates `chrome.alarms` whenever the schedule changes.
- **Acceptance Criteria:**
  - [x] Displays all 5 daily prayers (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) with Gregorian and Hijri dates.
  - [x] Online-first MyQuran sync (`KEMENAG_ONLINE`) with offline `adhan` fallback (`OFFLINE_ADHAN`), never downgrading valid same-day online cache.
  - [x] Declares `"geolocation"` permission and single `host_permissions` entry `https://api.myquran.com/*` in `manifest.json`.
  - [x] Single Offscreen Document (`AUDIO_PLAYBACK` + `GEOLOCATION`) polls location every 60 minutes without interrupting active audio.
  - [x] Offline Haversine matching across `514` Indonesian regencies/cities (`<= 150 km`) + fallback to last saved coordinates or Jakarta with warning and **Coba lagi** button.

### Feature 2: Deterministic Tarhiim, Adzan & Doa Scheduling
- **Acceptance Criteria:**
  - [x] **Subuh:** Sholawat Tarhiim locked ON at `10` minutes before Adzan -> `adzan_subuh`.
  - [x] **Dzuhur, Ashar, Maghrib:** Sholawat Tarhiim toggleable `5–10` minutes (default `7`) -> `adzan_regular`.
  - [x] **Isya:** Sholawat Tarhiim permanently OFF (`0` min, `locked: true`) -> `adzan_regular`.
  - [x] Single playback lock stops Tarhiim before Adzan and auto-chains `doa_adzan` when Adzan finishes naturally.
  - [x] 1-tap per-prayer mute (`muteMap`) in popup without clearing alarm definitions.
  - [ ] Live end-to-end background alarm trigger verification across Chrome and Microsoft Edge while popup is closed (`M6b`).

### Feature 3: Hybrid 4-Slot Audio Engine & Quick Controls
- **Acceptance Criteria:**
  - [x] Bundled offline `.wav` placeholders in `public/audio/` + `IndexedDB` uploads (`<= 15 MB`) + strict `https:` streaming with automatic `bundled` fallback + global volume + instant **Stop**.

### Feature 4: Minimalist Popup, 5-Minute Shahih Hadith Banner & Mushaf Doa Setelah Adzan
- **Acceptance Criteria:**
  - [x] `400px` popup with animated non-clickable emblem/icons, live countdown + Prayer Cycle Progress Rail, 5-minute rotating Shahih Hadith summary card (`10,000` narrations) + **Tampilkan semua** modal, and **Doa Setelah Adzan** in bundled Kemenag RI `LPMQ-Isep-Misbah.woff2`.
  - [ ] Live visual & keyboard-accessibility inspection in Chrome and Edge `Load unpacked` window (`M6b`).

---

## 5. Phase 2 Fullstack Web PWA & Android `.apk` Scope Summary

Full granular scenarios, edge cases, REST/OpenAPI endpoints, and atomic Kanban acceptance criteria live in [`.studio/PRD.md`](../.studio/PRD.md) and [`.studio/tasks.json`](../.studio/tasks.json):

| Module | Scope Summary | Persistence |
| :--- | :--- | :--- |
| **1. Prayer Schedule, Adzan & Hadith** | Reuses Phase 1 MyQuran/offline `adhan` engine, 514 cities, Tarhiim rules, 10k Hadith modal, and adds Capacitor native Android exact-alarm audio bridge for locked-screen Adzan playback. | `IndexedDB` (`tadzkira-web-db`) + Android Native Alarms |
| **2. Digital Al-Qur'an Tajweed** | 114 Surahs, 6,236 Ayahs with color-coded `tajweed_spans`, LPMQ typography, Indonesian translation, PostgreSQL full-text search, and local bookmarks/offline Surah cache. | PostgreSQL (`quran_surahs`, `quran_ayahs`) + `IndexedDB` cache |
| **3. Daily Supplications (*Doa Harian*)** | Verified dataset seeded into PostgreSQL, categorized browsing, search, LPMQ Arabic + Latin + Indonesian translation, cached offline. | PostgreSQL (`daily_duas`) + `IndexedDB` cache |
| **4. Amaliah TQN PP Suryalaya** | *Dzikir Harian* (daily), *Dzikir Khataman* (weekly), *Manaqib Tuan Syekh Abdul Qadir Jailani* (monthly) with explicit **PP Suryalaya** source badge and local Tasbih counter. | PostgreSQL (`tqn_amaliah_*`, `reference_sources`) + `IndexedDB` |
| **5. Maulid & Sholat Sunnah (*Abah Anom*)** | Structured *Maulid Nabi S.A.W.* sections + *Sholat Sunnah* guided by *Abah Anom* (`authority_code = 'PP_SURYALAYA'`) + local Daily Worship Log with JSON backup/restore. | PostgreSQL (`maulid_guides`, `sunnah_prayer_guides`) + `IndexedDB` |
| **6. Single-Admin Content CMS (`/admin`)** | Env-provisioned single admin (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`), Argon2id + `HttpOnly` cookie session in `admin_sessions`, CSRF/Origin guards, rate limiting, and `content_revisions` audit log. | PostgreSQL (`admin_accounts`, `admin_sessions`, `content_revisions`) |

---

## 6. Primary Runtime Flow (Phase 1 & Phase 2)

```mermaid
flowchart TD
    U["End User (Desktop/Mobile Browser or Android APK)"] --> WEB["Web PWA (apps/web React + Vite + Tailwind v4)"]
    ADM["Owner Admin (/admin)"] --> WEB
    WEB -->|"Local prefs, bookmarks, worship logs, offline cache"| IDB["Device IndexedDB (tadzkira-web-db)"]
    WEB -->|"Prayer times (cityId + date)"| MQ["MyQuran API v2 (or offline adhan fallback)"]
    WEB -->|"Capacitor native bridge (APK only)"| AND["Android Exact Alarm & Background Audio"]
    WEB -->|"REST JSON + OpenAPI types"| API["Rust Axum API (apps/api)"]
    API -->|"SQLx verified queries"| PG["PostgreSQL 17 (Homeserver Docker)"]
```

---

## 7. Non-Goals (Explicit Guardrails)

- **Phase 1 Non-Goals (Preserved):** Zero `chrome.notifications`, zero toolbar badges, zero public accounts, zero web page `content_scripts`, and zero manual city picker/minute offsets inside `apps/browser-extension/`.
- **Phase 2 Non-Goals:**
  - **No Public User Registration or Cloud User Profiles:** End users never create accounts; personal logs and bookmarks remain private on-device (`IndexedDB`).
  - **No Community UGC, Social Feeds, or Payments:** Strictly focused, ad-free personal worship companion.
  - **No Unverified TQN / Abah Anom Sources:** Database and API validation block publishing any TQN or Sholat Sunnah content without `authority_code = 'PP_SURYALAYA'`.

---

## 8. Risks, Assumptions & Mitigations

| Risk / Assumption | Impact | Mitigation |
| :--- | :--- | :--- |
| **Browser PWA tab suspension blocks background audio when screen is locked** | Missed Adzan in mobile browsers | Clear UI notice in web PWA + Capacitor native Android exact-alarm/foreground audio bridge in the `.apk` build |
| **Rust toolchain (`rustc`/`cargo`) absent on current Windows workstation** | Blocks Stage 3 compilation until installed | Tracked explicitly as the first Stage 3 Backend prerequisite task in `.studio/tasks.json` |
| **Single-admin endpoint exposed to public internet via homeserver domain** | Unauthorized content tampering | Argon2id password verification, `HttpOnly`/`SameSite=Lax`/`Secure` cookie sessions, IP/login rate limits, Origin/CSRF check, pre-release security audit |
| **Phase 1 extension regression risk during Phase 2 work** | Breaks working Chrome/Edge extension | Keep `apps/browser-extension/` isolated; copy/extract shared utilities cleanly into `apps/web/` |

---

## 9. Milestone & Release Readiness Tracker

| Milestone | Deliverable | Status | Notes |
| :--- | :--- | :--- | :--- |
| **M1–M5 & M7 (Phase 1)** | Chrome/Edge MV3 extension with online-first MyQuran sync, Tarhiim/Adzan/Doa audio engine, 10k Hadith modal, LPMQ font | Completed | Automated checks passed (`41/41` tests) |
| **M6b (Phase 1)** | Live Chrome & Edge `Load unpacked` manual QA | Pending | Independent sign-off check |
| **P2-Stage 1 (Planning)** | `.studio/PRD.md`, wiki, summaries, 7-layer stack lock, synced docs, `.studio/board.html` | Completed | Verified via `studio.mjs validate` |
| **P2-Stage 2 (Prototype & Frontend)** | `DESIGN.md`, Stitch MCP prototypes, `apps/web/` PWA UI with mock/local data | Planned | Tracked in `.studio/tasks.json` |
| **P2-Stage 3 (Backend)** | Rust toolchain setup, PostgreSQL + SQLx migrations, `apps/api/` Axum + `utoipa` OpenAPI + seeders | Planned | Tracked in `.studio/tasks.json` |
| **P2-Stage 4–6 (Integration, QA, Deploy)** | TanStack Query + IndexedDB sync, Vitest + `cargo test` + `agent-browser` + `k6` + security audit, Homeserver Docker + GitHub Actions Android `.apk` | Planned | Tracked in `.studio/tasks.json` |
