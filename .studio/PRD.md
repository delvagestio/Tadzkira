# Comprehensive PRD — Tadzkira (Phase 2 Fullstack Web PWA & Android APK)

> Structured for token-efficient reading via `node $STUDIO prd --outline` and `node $STUDIO prd --section <number|slug>`.

## 1. Product Summary & Goals
- **Core Problem:** Tadzkira Phase 1 serves desktop Chrome and Edge users as a local-first prayer schedule and Adzan extension, but Muslims seeking daily guidance on mobile and web still lack a single distraction-free, source-verified fullstack application uniting Kemenag RI prayer reminders, Digital Al-Qur'an with Tajweed, Doa Harian, **Amaliah TQN Pondok Pesantren Suryalaya**, *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* (*Abah Anom*).
- **Solution Built:** A browser-based fullstack Web PWA (`apps/web/`) powered by a lightweight Rust + PostgreSQL API (`apps/api/`), self-hosted on the owner's Linux homeserver with a custom HTTPS domain (`deploy/`), and wrapped into an installable Android `.apk` using **Capacitor** via **GitHub Actions**.
- **Success Indicators:**
  - All 6 worship modules and the single-admin governance CMS run smoothly in desktop/mobile browsers and inside the Capacitor Android `.apk`.
  - Zero public account friction: worshipers access all content immediately with 100% local-first privacy (`IndexedDB`) and offline reading support.
  - 100% source integrity: every TQN Amaliah and Sholat Sunnah (Abah Anom) record is backed by a verified `PP_SURYALAYA` reference foreign key in PostgreSQL.
  - Sub-50 ms p95 API latency on homeserver hardware under `k6` load testing, plus 0 critical/high findings in the pre-release admin security audit.

## 2. Target Users & Roles
- **Anonymous Worshiper (Public User):** Zero registration and zero login. Reads prayer schedules, Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid, and Sholat Sunnah; stores location, Tarhiim/mute preferences, custom audio blobs (`<= 15 MB`), Al-Qur'an bookmarks, tasbih progress, and daily worship logs strictly on their own device (`IndexedDB`).
- **Content Governance Admin (Single Owner Role):** One fixed administrator provisioned via homeserver environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`). Authenticates at `/admin` via Argon2id + `HttpOnly` cookie session to verify, author, edit, and publish official PP Suryalaya and Maulid content with audit trail logging.
- **Access Rules:** Public endpoints (`GET /api/v1/...`) are read-only and expose only `published` records. Admin mutations (`POST`/`PUT`/`DELETE /api/v1/admin/...`) require an active `admin_sessions` cookie and Origin/CSRF validation. Public sign-up endpoints do not exist.

## 3. Locked 7-Layer Tech Stack
- **1. Frontend (`apps/web/`):** Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` (Workbox offline shell) + Capacitor Android (`capacitor.config.ts`) + bundled Kemenag RI `LPMQ-Isep-Misbah.woff2` font.
- **2. Backend (`apps/api/`):** Rust + Axum + Tokio (`rustc`/`cargo` toolchain installed cleanly in Stage 3).
- **3. Database & Query Layer:** PostgreSQL 17 + SQLx (compile-time checked SQL queries & versioned SQL migrations).
- **4. Backend API Layer:** REST JSON (`/api/v1/...`) + automatic OpenAPI 3.1 schema generation via `utoipa`.
- **5. Frontend-Backend Integration:** TanStack Query + `openapi-typescript` generated client types + `IndexedDB` (`tadzkira-web-db`) offline cache + Zod client input validation.
- **6. Testing & Verification:** Vitest (frontend domain & UI tests) + `cargo test` (Rust unit & PostgreSQL integration tests) + `agent-browser` (E2E browser QA with explicit user permission) + `k6` (HTTP load testing) + basic admin security audit (auth, CSRF, headers, rate limit, SQLi/XSS checks).
- **7. Deploy & Hosting (`deploy/`):** Docker Compose on the user's Linux homeserver behind their custom domain TLS reverse proxy, plus GitHub Actions workflow building signed/debug Capacitor Android `.apk` artifacts.

## 4. Visual Design & Stitch Prototype Plan (Stage 2A)
- **Design System (`DESIGN.md`):** Calm, serene, manuscript-inspired Islamic aesthetic preserving Phase 1's warm parchment/emerald harmony, `tabular-nums` prayer timers, official **LPMQ Isep Misbah** Arabic calligraphy, zero visual clutter, and `prefers-reduced-motion` safe icons.
- **Core Screens to Prototype in Stitch MCP:**
  1. Home / Prayer Dashboard (live countdown, cycle progress rail, 5 prayer rows + Tarhiim indicators, summary-first 10k Shahih Hadith card & modal, quick audio controls).
  2. Digital Al-Qur'an Reader (Surah index, search bar, Tajweed color legend, Ayah cards with LPMQ Arabic, translation, and local bookmark action).
  3. Amaliah TQN PP Suryalaya Hub & Guided Reader (*Dzikir Harian*, *Khataman*, *Manaqib* with PP Suryalaya attribution badge and interactive Tasbih counter).
  4. Doa Harian, Maulid Nabi S.A.W. & Sholat Sunnah (*Abah Anom*) Reader + Daily Worship Log view.
  5. Settings & Audio Manager (auto-geolocation status, Tarhiim 5–10m rules, 4-slot audio config, local JSON backup/restore).
  6. Single-Admin CMS (`/admin` login, PP Suryalaya reference registry, rich Arabic/Latin/Indonesian editor, revision audit log).

## 5. Features & Complete Scenarios

### Feature 1: Web & Capacitor Foundation + Shared Phase 1 Domain Core (`web-foundation`)
- **Purpose:** Scaffold `apps/web/` with PWA offline support, LPMQ font, IndexedDB wrapper (`tadzkira-web-db`), and reuse verified Phase 1 core logic (`location.ts`, `tarhiimRules.ts`, `prayerSchedule.ts`, `hadithShahih.ts`, `doaAdzan.ts`).
- **Acceptance Criteria:**
  - [ ] `apps/web/` compiles cleanly with Vite, React 19, TypeScript strict mode, Tailwind v4, and `vite-plugin-pwa`.
  - [ ] `tadzkira-web-db` IndexedDB stores preferences, schedules, audio blobs, Quran bookmarks, worship logs, and offline content snapshots.
  - [ ] Offline manifest & LPMQ-Isep-Misbah font load cleanly without external CDN dependencies.

### Feature 2: Prayer Schedule, Deterministic Tarhiim/Adzan & 10k Shahih Hadith (`prayer-schedule`)
- **Purpose:** Deliver 100% functional parity with Phase 1 prayer reminders in the browser PWA and support native background alarms on Android `.apk`.
- **User Flow:**
  1. App reads device location (`navigator.geolocation` / Capacitor Geolocation), matches nearest of 514 Indonesian cities offline, and syncs daily schedule from MyQuran (`api.myquran.com`) with automatic `adhan` Kemenag RI offline fallback.
  2. Subuh enforces `10` min locked Tarhiim -> `Adzan Subuh`; Dzuhur/Ashar/Maghrib allow `5–10` min Tarhiim -> `Adzan Reguler`; Isya disables Tarhiim -> `Adzan Reguler`; all Adzans auto-chain `Doa Setelah Adzan`.
  3. Hadith card rotates every 5 minutes across 10,000 Shahih Hadiths showing only a concise summary plus one **Tampilkan semua** modal.
- **Edge Cases:** Geolocation denial falls back to last saved coordinates or Jakarta with warning + **Coba lagi**; browser tab sleep disclaimer shown cleanly when not running inside the Android `.apk`.
- **Acceptance Criteria:**
  - [ ] Identical Tarhiim, schedule fallback, and Hadith summary/modal unit test assertions pass under Vitest.
  - [ ] Custom audio upload (`<= 15 MB`), HTTPS stream validation, and bundled `.wav` fallback operate cleanly in browser `IndexedDB`.

### Feature 3: Digital Al-Qur'an with Tajweed (`quran-tajweed`)
- **Purpose:** Provide fast, offline-capable 114-Surah Qur'an reading with color-coded Tajweed markers and Indonesian translation.
- **User Flow:** User browses Surahs or searches Ayahs via PostgreSQL full-text search -> opens Surah -> reads LPMQ Arabic with Tajweed spans (`tajweed_spans`), Indonesian translation, and saves local bookmarks.
- **API Contracts:** `GET /api/v1/quran/surahs`, `GET /api/v1/quran/surahs/{id}`, `GET /api/v1/quran/search?q=...`.
- **Acceptance Criteria:**
  - [ ] All 114 Surahs and 6,236 Ayahs seeded from verified Kemenag RI / Tanzil datasets with valid `tajweed_spans`.
  - [ ] Previously opened Surahs (and optional "Simpan Offline" download) render cleanly with zero network connection.

### Feature 4: Curated Daily Supplications / Doa Harian (`daily-dua`)
- **Purpose:** Offer searchable, categorized daily supplications seeded from verified sources and cached offline.
- **API Contracts:** `GET /api/v1/duas?category=...&q=...`.
- **Acceptance Criteria:**
  - [ ] Categorized Doa list loads from Rust API, caches into `IndexedDB`, and displays LPMQ Arabic, Latin, and Indonesian translation with font-size controls.

### Feature 5: Amaliah TQN Pondok Pesantren Suryalaya (`tqn-amaliah`)
- **Purpose:** Provide structured guided readings for *Dzikir Harian* (daily), *Dzikir Khataman* (weekly), and *Manaqib Tuan Syekh Abdul Qadir Jailani* (monthly) strictly from official **PP Suryalaya** sources.
- **User Flow:** User picks daily/weekly/monthly Amaliah -> reads ordered steps with PP Suryalaya source attribution -> uses built-in Tasbih repeat counter saved locally -> optionally marks completion in Daily Worship Log.
- **API Contracts:** `GET /api/v1/tqn/categories`, `GET /api/v1/tqn/contents?category=...`.
- **Acceptance Criteria:**
  - [ ] Database constraint / API validation prevents publishing any TQN item without a verified `PP_SURYALAYA` `reference_sources` link.
  - [ ] Tasbih counter persists state locally across page reloads and works offline after initial sync.

### Feature 6: Maulid Nabi S.A.W., Sholat Sunnah (Abah Anom) & Local Worship Log (`maulid-sunnah`)
- **Purpose:** Deliver structured *Maulid Nabi Muhammad S.A.W.* sections, *Sholat Sunnah* guides mandated by **Abah Anom** (PP Suryalaya), and a private device-local worship habit tracker.
- **API Contracts:** `GET /api/v1/maulid/sections`, `GET /api/v1/sunnah-prayers`.
- **Acceptance Criteria:**
  - [ ] Every *Sholat Sunnah* guide enforces `authority_code = 'PP_SURYALAYA'` in PostgreSQL.
  - [ ] Daily Worship Log saves daily check-ins locally in `IndexedDB` and supports local JSON export/import backup.

### Feature 7: Single-Admin Content Verification CMS (`admin-governance`)
- **Purpose:** Empower the project owner to securely enter, edit, audit, and publish official PP Suryalaya and Maulid materials without exposing public user accounts.
- **API Contracts:** `POST /api/v1/admin/login`, `POST /api/v1/admin/logout`, `GET /api/v1/admin/me`, CRUD endpoints under `/api/v1/admin/sources`, `/api/v1/admin/tqn`, `/api/v1/admin/maulid`, `/api/v1/admin/sunnah-prayers`, and `GET /api/v1/admin/revisions`.
- **Acceptance Criteria:**
  - [ ] Login uses Argon2id hash verification (`ADMIN_PASSWORD_HASH`), rate limiting, and `HttpOnly; SameSite=Lax; Secure` session cookies stored in `admin_sessions`.
  - [ ] Every mutation writes an immutable diff/snapshot row to `content_revisions` and rejects TQN/Sunnah entries lacking a `PP_SURYALAYA` reference source.

## 6. Data Model & Security Architecture
- **PostgreSQL (`apps/api/`):** `admin_accounts`, `admin_sessions`, `reference_sources`, `quran_surahs`, `quran_ayahs`, `daily_duas`, `tqn_amaliah_categories`, `tqn_amaliah_contents`, `maulid_guides`, `sunnah_prayer_guides`, `content_revisions`.
- **Browser/Device `IndexedDB` (`tadzkira-web-db`):** `user_preferences`, `daily_prayer_schedule_cache`, `custom_audio_files`, `quran_bookmarks`, `daily_worship_logs`, `offline_content_snapshots`.
- **Security Controls:** Zero hardcoded secrets; CORS restricted to the owner's custom domain and localhost dev; Origin/CSRF check on all cookie-authenticated admin endpoints; `utoipa` OpenAPI docs gated behind dev/admin flag in production; automated pre-release security checklist covering headers, auth brute-force protection, and input sanitization.

## 7. Capacitor Android APK & Homeserver Deployment
- **Capacitor Android (`apps/web/android/` + `.github/workflows/android-apk.yml`):** Wraps the Vite PWA production bundle (`apps/web/dist/`) into an Android `.apk` via GitHub Actions, adding a native Android exact-alarm & foreground/notification audio bridge so Tarhiim, Adzan Subuh, Adzan Reguler, and Doa Setelah Adzan fire reliably when the phone screen is locked.
- **Homeserver Docker Compose (`deploy/`):** Multi-stage Rust builder (`apps/api`), Nginx static PWA server (`apps/web`), and PostgreSQL 17 with persistent named volumes, healthchecks, and reverse-proxy readiness for the user's custom HTTPS domain.

## 8. Non-Goals (Current Phase 2 Release)
- **No Public User Accounts or Cloud User Sync:** End users do not register or log in; personal logs and bookmarks remain local to their device (with local JSON export/import).
- **No Social/Community Features:** No public comments, forums, leaderboards, or user-generated content uploads.
- **No Payment or Subscription System:** Tadzkira remains 100% free and ad-free.
- **No Modification to Phase 1 Extension:** `apps/browser-extension/` remains untouched while building Phase 2.
