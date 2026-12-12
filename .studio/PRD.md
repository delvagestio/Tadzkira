# Comprehensive PRD — Tadzkira (Phase 2 Fullstack Web PWA & Android APK)

> **Status:** Implemented & Verified (`2026-12-12`) — 12 Roadmap features (`31/31` core + mobile tasks complete, plus active Stage 5 documentation & QA revision) across Web PWA (`apps/web/`), Rust Axum API (`apps/api/`), Homeserver Docker (`deploy/`), and Capacitor 9 Android (`apps/web/android/`).
> Structured for token-efficient reading via `node $STUDIO prd --outline` and `node $STUDIO prd --section <number|slug>`.

## 1. Executive Summary & Business Goals

- **Core Problem:** Tadzkira Phase 1 serves desktop Chrome and Edge users as a local-first prayer schedule and Adzan extension, while Muslims seeking daily worship guidance on mobile and web need one distraction-free, source-verified fullstack application uniting Kemenag RI prayer reminders, Digital Al-Qur'an with Tajweed, Doa Harian, **Amaliah TQN Pondok Pesantren Suryalaya**, *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* (*Abah Anom*).
- **Solution Built:** A browser-based fullstack Web PWA (`apps/web/`) powered by a lightweight Rust + PostgreSQL API (`apps/api/`), self-hosted on the owner's Linux homeserver with a custom HTTPS domain (`deploy/`), and wrapped into an installable Android `.apk` using **Capacitor** via **GitHub Actions**.
- **Business Goals & Measurable Success KPIs:**
  - All 6 worship modules and the single-admin governance CMS operate cleanly in desktop/mobile browsers and inside the Capacitor Android `.apk`.
  - Zero public account friction: worshipers access all content immediately with 100% local-first privacy (`IndexedDB`) and offline reading support.
  - 100% textual source integrity: every TQN Amaliah and Sholat Sunnah (*Abah Anom*) record is enforced by a verified `PP_SURYALAYA` foreign-key constraint in PostgreSQL.
  - Sub-50 ms p95 read API latency on homeserver hardware under `k6` load testing (`44.59 ms` measured across `5,940` requests), with 0 critical or high findings in the pre-release admin security audit.

## 2. Target Users, Personas & Roles

- **Anonymous Worshiper (Public User):** Requires zero registration and zero login. Reads prayer schedules, Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid, and Sholat Sunnah; stores location, Tarhiim/mute preferences, custom audio blobs (`<= 15 MB`), Al-Qur'an bookmarks, last-read position, tasbih progress, and daily worship logs strictly on their own device (`IndexedDB`).
- **Content Governance Admin (Single Owner Role):** One fixed administrator provisioned via homeserver environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`). Authenticates at `/admin` via Argon2id + `HttpOnly` cookie session to verify, author, edit, and publish official PP Suryalaya and Maulid content with immutable revision audit logging.
- **Role & Access Rules:** Public endpoints (`GET /api/v1/*`) are read-only and expose only `published` records. Admin mutations (`POST`/`PUT`/`DELETE /api/v1/admin/*`) require an active `admin_sessions` cookie and Origin/CSRF validation. Public sign-up endpoints do not exist.

## 3. Scope, Business Rules & Non-Goals

- **In-Scope Deliverables:** Fullstack Web PWA (`apps/web/`), Rust Axum + PostgreSQL 17 backend (`apps/api/`), Linux homeserver Docker Compose deployment (`deploy/`), and Capacitor Android `.apk` build pipeline (`.github/workflows/android-apk.yml`).
- **Mandatory Business Rules:**
  - **Absolute PP Suryalaya Authority:** All *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Khataman*, *Manaqib*) and *Sholat Sunnah* (*Abah Anom*) content must originate exclusively from official Pondok Pesantren Suryalaya references (`authority_code = 'PP_SURYALAYA'`).
  - **Deterministic Tarhiim & Adzan Parity:** Subuh enforces `10` min locked Tarhiim -> `Adzan Subuh`; Dzuhur, Ashar, and Maghrib allow `5-10` min Tarhiim -> `Adzan Reguler`; Isya locks Tarhiim OFF -> `Adzan Reguler`; every Adzan chains `Doa Setelah Adzan` automatically.
  - **Local-First Privacy:** Personal worship habits, preferences, bookmarks, and custom audio files remain strictly on the user's device without cloud tracking.
- **Non-Goals (Out of Scope):**
  - **No Public User Accounts or Cloud User Sync:** End users never register or sign in; personal logs and bookmarks stay local with manual JSON export/import backup.
  - **No Social or Community Features:** No public comments, forums, leaderboards, or user-generated content uploads.
  - **No Payment or Subscription System:** Tadzkira remains 100% free and ad-free.
  - **No Modification to Phase 1 Extension:** `apps/browser-extension/` remains independent and untouched during Phase 2 work unless explicitly requested.

## 4. Functional Requirements & User Flows

### Design System & Stitch Prototypes (`design-system`)
- **Flow:** Author business-aligned anti-slop tokens in `apps/web/DESIGN.md`, verify WCAG AA/1.4.11 contrast and motion rules, and synchronize all 7 screens in Google Stitch MCP project `5610926580528398291`.
- [x] `apps/web/DESIGN.md` passes anti-slop, contrast, and 8-section completeness gates and syncs cleanly with Stitch project `5610926580528398291`.

### Web PWA Foundation & Offline Storage (`web-foundation`)
- **Flow:** Boot Vite + React 19 + TypeScript PWA with Workbox offline asset precaching, bundled LPMQ Isep Misbah and Plus Jakarta Sans fonts, OpenAPI-generated TanStack Query hooks, and `tadzkira-web-db` IndexedDB caching.
- [x] `apps/web/` compiles cleanly with Vite, React 19, TypeScript strict mode, Tailwind v4, and `vite-plugin-pwa`.
- [x] `tadzkira-web-db` IndexedDB stores preferences, daily schedules, custom audio blobs, Quran bookmarks, last-read markers, worship logs, and offline content snapshots.

### Prayer Schedule, Tarhiim/Adzan & 10k Hadith (`prayer-schedule`)
- **Flow:** Read device coordinates (`navigator.geolocation` or Capacitor Geolocation) -> match nearest of 514 Indonesian cities offline -> sync daily schedule from MyQuran (`api.myquran.com`) with automatic `adhan` Kemenag RI fallback -> trigger deterministic Tarhiim, Adzan, and `Doa Setelah Adzan` audio -> rotate 10,000 Shahih Hadiths every 5 minutes with summary-first view and full-text modal.
- [x] Identical Tarhiim, schedule fallback, and Hadith summary/modal unit test assertions pass under Vitest.
- [x] Custom audio upload (`<= 15 MB`), HTTPS stream validation, and bundled `.wav` fallback operate cleanly in browser `IndexedDB`.

### Digital Al-Qur'an Tajweed (`quran-tajweed`)
- **Flow:** Browse 114 Surahs or query Ayahs via `GET /api/v1/quran/surahs`, `GET /api/v1/quran/surahs/{id}`, and `GET /api/v1/quran/search?q=<query>` -> read color-coded `tajweed_spans` in LPMQ Arabic with Indonesian translation -> save bookmarks, jump by Ayah, and resume via persistent **Terakhir Dibaca**.
- [x] All 114 Surahs and 6,236 Ayahs seeded from verified Kemenag RI / Tanzil datasets with valid `tajweed_spans` and offline snapshot support.

### Daily Supplications / Doa Harian (`daily-dua`)
- **Flow:** Filter or search categorized daily supplications via `GET /api/v1/duas?category=<slug>&q=<query>` -> read LPMQ Arabic, Latin, and Indonesian translation with `rem`-scaled typography and offline caching.
- [x] Categorized 108 Doa Harian records load from Rust API, cache into `IndexedDB`, and copy/scale cleanly offline.

### Amaliah TQN PP Suryalaya (`tqn-amaliah`)
- **Flow:** Switch single-line tabs between *Dzikir Harian* (`DAILY`), *Dzikir Khataman* (`WEEKLY`), and *Manaqib Tuan Syekh Abdul Qadir Jailani* (`MONTHLY`) via `GET /api/v1/tqn/categories` and `GET /api/v1/tqn/contents?category=<id>` -> read ordered litany steps with `PP_SURYALAYA` citation badge -> count repetitions using interactive Tasbih (`33`/`99`/`165` presets, `-1` undo, optional haptics).
- [x] PostgreSQL constraints and API validation block publishing any TQN item without a verified `PP_SURYALAYA` `reference_sources` link.
- [x] Tasbih counter persists state locally across reloads and operates offline after initial sync.

### Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log (`maulid-sunnah`)
- **Flow:** Read structured *Maulid Nabi S.A.W.* sections (`GET /api/v1/maulid/sections`) and *Sholat Sunnah* guides mandated by *Abah Anom* (`GET /api/v1/sunnah-prayers`), then record private daily worship check-ins in **Ibadahku** with local JSON export/import backup.
- [x] Every *Sholat Sunnah* guide enforces `authority_code = 'PP_SURYALAYA'` in PostgreSQL, and Daily Worship Log exports/imports valid JSON backups locally.

### Single-Admin Content Verification CMS (`admin-governance`)
- **Flow:** Owner signs in at `/admin` via `POST /api/v1/admin/login` (`HttpOnly` cookie session checked via `GET /api/v1/admin/me`) -> manages `reference_sources`, TQN, Maulid, Sholat Sunnah, and Doa records via `/api/v1/admin/*` -> audits immutable change snapshots via `GET /api/v1/admin/revisions`.
- [x] Login enforces Argon2id verification (`ADMIN_PASSWORD_HASH`), per-IP rate limiting, `HttpOnly; SameSite=Lax; Secure` cookies, Origin/CSRF checks, and immutable `content_revisions` logs.

### Rust Axum Backend, PostgreSQL & OpenAPI (`api-foundation`)
- **Flow:** Run SQLx 0.8 migrations on PostgreSQL 17, enforce `PP_SURYALAYA` database rules, serve `/api/v1/*` JSON endpoints via Rust Axum 0.8 + Tokio, and publish `utoipa` OpenAPI 3.1 contracts (`apps/api/openapi.json`) for TypeScript client generation.
- [x] `apps/api/` passes `cargo clippy --all-targets -- -D warnings`, offline security tests, and schema/migration checks cleanly.

### Automated Tests, Browser QA, k6 & Security Audit (`quality-assurance`)
- **Flow:** Execute Vitest (`apps/web` + `apps/browser-extension`) and `cargo test` (`apps/api`) -> run desktop (`1280x800`) and mobile (`390x844`) `agent-browser` E2E verification -> execute `k6` load benchmark and admin security audit -> maintain aligned Fullstack Studio PRD & DESIGN artifacts.
- [x] Automated unit/lint/typecheck suites, `agent-browser` responsive QA, `k6` latency target (`p95 < 50 ms`), and pre-release security checklist all pass.

### Homeserver Docker Deploy & Capacitor Android APK (`homeserver-apk-release`)
- **Flow:** Package `apps/api/Dockerfile` and `apps/web/Dockerfile` (Nginx reverse proxy) under `deploy/docker-compose.yml` for Linux homeserver TLS deployment, and compile installable Android `.apk` artifacts in `.github/workflows/android-apk.yml`.
- [x] `deploy/docker-compose.yml`, homeserver `.env.example`, and GitHub Actions Android `.apk` workflow build cleanly without leaked secrets.

### Mobile Foundation, Native Android Ergonomics & Antislop-Human (`mobile-foundation-a11y`)
- **Flow:** Bundle 3 native `res/raw` alarm WAV channels -> schedule rolling 7-day Capacitor `LocalNotifications` with 1-tap notification/exact-alarm permission checks -> integrate Android hardware Back navigation, Tasbih haptics, native JSON share sheet, Capacitor Geolocation, WCAG 1.4.11 `>= 3:1` borders, fluid `rem` zoom up to 200%, and **Kurangi Animasi** pause toggle.
- [x] `cap sync android`, native Android bridge unit tests (`22/22`), WCAG contrast verification, and Stitch/docs sync pass cleanly.

## 5. UX Direction & Visual Design (DESIGN.md -> Stitch)

- **Visual System (`apps/web/DESIGN.md`):** Serene, manuscript-inspired Islamic sanctuary aesthetic pairing Soft Mint Mist (`#f4f7f5`) and Crisp Ivory White (`#ffffff`) with Sanctuary Emerald (`#12633d`), Heritage Ochre Gold (`#8c5f0d`), tabular prayer timers, and official Kemenag RI **LPMQ Isep Misbah** Arabic typography alongside **Plus Jakarta Sans**.
- **Accessibility & Calm Motion:** Enforces WCAG AA text contrast (`>= 4.5:1`), WCAG 1.4.11 boundary contrast (`>= 3:1`), `44px` minimum tap targets, fluid `rem` Mushaf scaling, deterministic Indonesian Hijri formatting, and a persistent **Kurangi Animasi** toggle alongside `prefers-reduced-motion`.
- **7 Synchronized Screens in Stitch Project `5610926580528398291`:**
  1. Home & Prayer Schedule Dashboard (`MOBILE`)
  2. Digital Al-Qur'an Tajweed Reader (`MOBILE`)
  3. Amaliah TQN PP Suryalaya Hub & Tasbih Reader (`MOBILE`)
  4. Doa Harian & Maulid Nabi S.A.W. Reader (`MOBILE`)
  5. Sholat Sunnah (*Abah Anom*) & Ibadahku Log (`MOBILE`)
  6. Settings, Android Alarm Diagnostics & Audio Manager (`MOBILE`)
  7. Single-Admin Content Verification CMS (`DESKTOP`)

## 6. Technical Architecture, Data Model & Security

- **Locked 7-Layer Tech Stack:**
  1. **Frontend:** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + `shadcn/ui` (Radix UI + Sonner) + `vite-plugin-pwa` (Workbox) + Capacitor 9 Android (`apps/web/android/`).
  2. **Backend:** Rust + Axum 0.8 + Tokio (`apps/api/`).
  3. **Database & Query Layer:** PostgreSQL 17 + SQLx 0.8 versioned migrations.
  4. **Backend API Layer:** REST JSON (`/api/v1/*`) + `utoipa` OpenAPI 3.1 schema generation.
  5. **Frontend-Backend Integration:** TanStack Query v5 + `openapi-typescript` generated types + Zod + `IndexedDB` (`tadzkira-web-db`).
  6. **Testing & Verification:** Vitest (`22` web tests + `41` extension tests) + `cargo test` (`7` offline + `1` live DB integration) + `agent-browser` E2E + `k6` load testing + security audit.
  7. **Deploy & Hosting:** Multi-stage Docker Compose (`deploy/`) behind homeserver HTTPS reverse proxy + GitHub Actions CI & Android `.apk` workflows.
- **Data Stores:**
  - **PostgreSQL (11 Tables):** `admin_accounts`, `admin_sessions`, `reference_sources`, `quran_surahs`, `quran_ayahs`, `daily_duas`, `tqn_amaliah_categories`, `tqn_amaliah_contents`, `maulid_guides`, `sunnah_prayer_guides`, `content_revisions`.
  - **Device `IndexedDB` (`tadzkira-web-db`, 6 Stores):** `user_preferences`, `daily_prayer_schedule_cache`, `custom_audio_files`, `quran_bookmarks`, `daily_worship_logs`, `offline_content_snapshots`.
- **Security Architecture:** Zero hardcoded secrets; CORS restricted to the owner's custom domain and localhost dev; Origin/CSRF check on all cookie-authenticated admin endpoints; Argon2id hashing (`ADMIN_PASSWORD_HASH`); `HttpOnly; SameSite=Lax; Secure` cookies; brute-force login rate limiter; `utoipa` OpenAPI docs disabled in production by default.

## 7. Release Milestones, Testing & Risks

- **Milestones Completed:**
  - **Phase 1 Core Fullstack (`27/27`):** Planning, Stitch prototypes, Web PWA, Rust Axum API, live integration, E2E + `k6` + security QA, Docker Compose, and Capacitor Android wrapper.
  - **Phase 2 Mobile Foundation & Accessibility (`4/4`):** Native `res/raw` alarm channels, 7-day scheduler, permission diagnostics, smart Back button, haptics, native backup share, Capacitor GPS, Last Read, WCAG 1.4.11 contrast, `rem` zoom, and `Kurangi Animasi`.
- **Release & Testing Cadence:**
  - Automated CI gates verify `typecheck`, `lint`, `vitest`, production Vite build, `cargo clippy`, and `cargo test` on every change; interactive `agent-browser` QA verifies `1280x800` desktop and `390x844` mobile layouts; `android-apk.yml` builds signed/debug `.apk` artifacts.
- **Operational Risks & Mitigations:**
  - **Browser Background Tab Sleep:** Web browsers throttle background timers; mitigated by displaying a clear web disclaimer while routing exact lock-screen alarms through native Capacitor channels in the Android `.apk`.
  - **Geolocation Denial or Offline State:** Mitigated via graceful fallback to last saved coordinates or Jakarta with an explicit **Coba lagi** prompt, plus offline `adhan` Kemenag RI calculation and `IndexedDB` content snapshots.
  - **Unverified Religious Content Drift:** Mitigated at the database and API layers by requiring `authority_code = 'PP_SURYALAYA'` foreign keys on every TQN and *Abah Anom* record and logging all edits to `content_revisions`.
