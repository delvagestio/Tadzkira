# Project Roadmap — Tadzkira

> Auto-synced with `.studio/tasks.json` | Interactive visual: `.studio/board.html` | Updated: 2026-12-12T14:56:48.589Z

**Progress:** `[######################] 100% (33/33)`

## Roadmap Flow Map

```mermaid
flowchart LR
    ROOT["Tadzkira"]
    F_design_system["Design System & Stitch Prototypes (Phase 1 · 2/2)"]
    ROOT --> F_design_system
    T_design_system_author_design_md["Draft DESIGN.md visual system for apps/web [DONE]"]
    F_design_system --> T_design_system_author_design_md
    T_design_system_stitch_worship_prototypes["Generate Stitch prototypes for worship & admin screens [DONE]"]
    F_design_system --> T_design_system_stitch_worship_prototypes
    F_web_foundation["Web PWA Foundation & Offline Storage (Phase 1 · 2/2)"]
    ROOT --> F_web_foundation
    T_web_foundation_scaffold_pwa_and_indexeddb["Scaffold apps/web Vite React PWA, LPMQ font & IndexedDB [DONE]"]
    F_web_foundation --> T_web_foundation_scaffold_pwa_and_indexeddb
    T_web_foundation_wire_openapi_tanstack_and_offline_cache["Generate OpenAPI TS client & wire TanStack Query + IndexedDB [DONE]"]
    F_web_foundation --> T_web_foundation_wire_openapi_tanstack_and_offline_cache
    F_prayer_schedule["Prayer Schedule, Tarhiim/Adzan & 10k Hadith (Phase 1 · 1/1)"]
    ROOT --> F_prayer_schedule
    T_prayer_schedule_port_schedule_audio_hadith_ui["Build Prayer Dashboard, Tarhiim/Adzan audio & 10k Hadith UI [DONE]"]
    F_prayer_schedule --> T_prayer_schedule_port_schedule_audio_hadith_ui
    F_quran_tajweed["Digital Al-Qur'an Tajweed (Phase 1 · 3/3)"]
    ROOT --> F_quran_tajweed
    T_quran_tajweed_build_quran_reader_mock["Build Digital Al-Qur'an Tajweed reader & bookmarks UI (mock) [DONE]"]
    F_quran_tajweed --> T_quran_tajweed_build_quran_reader_mock
    T_quran_tajweed_seed_and_expose_quran_api["Seed verified Al-Qur'an Tajweed & expose /api/v1/quran endpoints [DONE]"]
    F_quran_tajweed --> T_quran_tajweed_seed_and_expose_quran_api
    T_quran_tajweed_integrate_quran_live_api["Connect Al-Qur'an Tajweed UI to live Rust API & remove mock [DONE]"]
    F_quran_tajweed --> T_quran_tajweed_integrate_quran_live_api
    F_daily_dua["Daily Supplications (Doa Harian) (Phase 1 · 3/3)"]
    ROOT --> F_daily_dua
    T_daily_dua_build_dua_reader_mock["Build Doa Harian categorized reader UI (mock) [DONE]"]
    F_daily_dua --> T_daily_dua_build_dua_reader_mock
    T_daily_dua_seed_and_expose_dua_api["Seed verified Doa Harian & expose /api/v1/duas endpoints [DONE]"]
    F_daily_dua --> T_daily_dua_seed_and_expose_dua_api
    T_daily_dua_integrate_dua_live_api["Connect Doa Harian UI to live Rust API & remove mock [DONE]"]
    F_daily_dua --> T_daily_dua_integrate_dua_live_api
    F_tqn_amaliah["Amaliah TQN PP Suryalaya (Phase 1 · 3/3)"]
    ROOT --> F_tqn_amaliah
    T_tqn_amaliah_build_tqn_hub_and_tasbih_mock["Build Amaliah TQN PP Suryalaya hub & Tasbih UI (mock) [DONE]"]
    F_tqn_amaliah --> T_tqn_amaliah_build_tqn_hub_and_tasbih_mock
    T_tqn_amaliah_expose_tqn_public_api["Expose /api/v1/tqn endpoints with PP_SURYALAYA filter [DONE]"]
    F_tqn_amaliah --> T_tqn_amaliah_expose_tqn_public_api
    T_tqn_amaliah_integrate_tqn_live_api["Connect Amaliah TQN PP Suryalaya UI to live API & remove mock [DONE]"]
    F_tqn_amaliah --> T_tqn_amaliah_integrate_tqn_live_api
    F_maulid_sunnah["Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log (Phase 1 · 3/3)"]
    ROOT --> F_maulid_sunnah
    T_maulid_sunnah_build_maulid_sunnah_log_ui_mock["Build Maulid, Sholat Sunnah Abah Anom & Worship Log UI (mock) [DONE]"]
    F_maulid_sunnah --> T_maulid_sunnah_build_maulid_sunnah_log_ui_mock
    T_maulid_sunnah_expose_maulid_sunnah_public_api["Expose /api/v1/maulid and /api/v1/sunnah-prayers endpoints [DONE]"]
    F_maulid_sunnah --> T_maulid_sunnah_expose_maulid_sunnah_public_api
    T_maulid_sunnah_integrate_maulid_sunnah_live_api["Connect Maulid & Sholat Sunnah UI to live API & remove mock [DONE]"]
    F_maulid_sunnah --> T_maulid_sunnah_integrate_maulid_sunnah_live_api
    F_admin_governance["Single-Admin Content Verification CMS (Phase 1 · 3/3)"]
    ROOT --> F_admin_governance
    T_admin_governance_build_admin_cms_ui_mock["Build /admin login & PP Suryalaya content CMS UI (mock) [DONE]"]
    F_admin_governance --> T_admin_governance_build_admin_cms_ui_mock
    T_admin_governance_implement_admin_auth_and_cms_api["Implement Argon2id single-admin auth & /api/v1/admin CMS routes [DONE]"]
    F_admin_governance --> T_admin_governance_implement_admin_auth_and_cms_api
    T_admin_governance_integrate_admin_cms_live_api["Connect /admin CMS UI to live cookie-auth Rust endpoints [DONE]"]
    F_admin_governance --> T_admin_governance_integrate_admin_cms_live_api
    F_api_foundation["Rust Axum Backend, PostgreSQL & OpenAPI (Phase 1 · 2/2)"]
    ROOT --> F_api_foundation
    T_api_foundation_install_rust_and_postgres_dev["Install Rust toolchain & start local PostgreSQL dev container [DONE]"]
    F_api_foundation --> T_api_foundation_install_rust_and_postgres_dev
    T_api_foundation_scaffold_axum_sqlx_openapi["Scaffold apps/api Rust Axum, SQLx migrations & utoipa OpenAPI [DONE]"]
    F_api_foundation --> T_api_foundation_scaffold_axum_sqlx_openapi
    F_quality_assurance["Automated Tests, Browser QA, k6 & Security Audit (Phase 1 · 5/5)"]
    ROOT --> F_quality_assurance
    T_quality_assurance_run_vitest_and_cargo_tests["Run full Vitest & cargo test automated verification [DONE]"]
    F_quality_assurance --> T_quality_assurance_run_vitest_and_cargo_tests
    T_quality_assurance_browser_e2e_qa_with_permission["Run agent-browser E2E & responsive UI audit (with permission) [DONE]"]
    F_quality_assurance --> T_quality_assurance_browser_e2e_qa_with_permission
    T_quality_assurance_k6_load_and_admin_security_audit["Run k6 load test & pre-release admin security audit [DONE]"]
    F_quality_assurance --> T_quality_assurance_k6_load_and_admin_security_audit
    T_quality_assurance_align_7_chapter_prd_design_audit_and_qa["Align 7-chapter PRD, 8-section DESIGN.md, live QA & Git release [DONE]"]
    F_quality_assurance --> T_quality_assurance_align_7_chapter_prd_design_audit_and_qa
    T_quality_assurance_enable_dynamic_monorepo_techstack_autodetect["Switch Tadzkira board to auto-detected dynamic monorepo Tech Stack [DONE]"]
    F_quality_assurance --> T_quality_assurance_enable_dynamic_monorepo_techstack_autodetect
    F_homeserver_apk_release["Homeserver Docker Deploy & Capacitor Android APK (Phase 1 · 2/2)"]
    ROOT --> F_homeserver_apk_release
    T_homeserver_apk_release_capacitor_android_and_alarm_bridge["Configure Capacitor Android wrapper, native alarm bridge & GH Actions APK [DONE]"]
    F_homeserver_apk_release --> T_homeserver_apk_release_capacitor_android_and_alarm_bridge
    T_homeserver_apk_release_homeserver_docker_compose_and_docs["Prepare homeserver Docker Compose stack & final release sync [DONE]"]
    F_homeserver_apk_release --> T_homeserver_apk_release_homeserver_docker_compose_and_docs
    F_mobile_foundation_a11y["Mobile Foundation, Native Android Ergonomics & Antislop-Human (Phase 2 · 4/4)"]
    ROOT --> F_mobile_foundation_a11y
    T_mobile_foundation_a11y_native_alarm_channels_and_7day_scheduler["Add Android alarm audio channels, 7-day scheduler & permission diagnostics [DONE]"]
    F_mobile_foundation_a11y --> T_mobile_foundation_a11y_native_alarm_channels_and_7day_scheduler
    T_mobile_foundation_a11y_native_back_haptics_share_gps_and_last_read["Integrate Capacitor Back button, haptics, share, GPS, API status & Last Read [DONE]"]
    F_mobile_foundation_a11y --> T_mobile_foundation_a11y_native_back_haptics_share_gps_and_last_read
    T_mobile_foundation_a11y_antislop_human_contrast_zoom_labels_and_motion["Apply antislop-human contrast, rem zoom, labels, empty states & motion pause [DONE]"]
    F_mobile_foundation_a11y --> T_mobile_foundation_a11y_antislop_human_contrast_zoom_labels_and_motion
    T_mobile_foundation_a11y_verify_capacitor_sync_stitch_and_release["Run tests, Capacitor sync, Stitch MCP sync, docs & git push [DONE]"]
    F_mobile_foundation_a11y --> T_mobile_foundation_a11y_verify_capacitor_sync_stitch_and_release
```

## Feature x Phase Matrix

| Feature | Phase 1 | Phase 2 |
| --- | --- | --- |
| Design System & Stitch Prototypes | 2/2 | — |
| Web PWA Foundation & Offline Storage | 2/2 | — |
| Prayer Schedule, Tarhiim/Adzan & 10k Hadith | 1/1 | — |
| Digital Al-Qur'an Tajweed | 3/3 | — |
| Daily Supplications (Doa Harian) | 3/3 | — |
| Amaliah TQN PP Suryalaya | 3/3 | — |
| Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log | 3/3 | — |
| Single-Admin Content Verification CMS | 3/3 | — |
| Rust Axum Backend, PostgreSQL & OpenAPI | 2/2 | — |
| Automated Tests, Browser QA, k6 & Security Audit | 5/5 [Rev] | — |
| Homeserver Docker Deploy & Capacitor Android APK | 2/2 | — |
| Mobile Foundation, Native Android Ergonomics & Antislop-Human | — | 4/4 |

## Feature Details, Sub-Features, and Tasks

### Design System & Stitch Prototypes — Phase 1 (DONE, 2/2 tasks)
- **Description:** Stage 2A visual tokens (DESIGN.md) and Stitch MCP interactive prototypes for all core worship and admin screens.
- **Sub-Features:**
  - DESIGN.md Tokens & LPMQ Typography
  - 7 Stitch Mobile & Desktop Prototypes
  - shadcn/ui + Radix Component System
  - Tadzkira PWA & Android Launcher Icons
- **Tasks:**
  - [x] `design-system/author-design-md` — Draft DESIGN.md visual system for apps/web *(prototype)*
  - [x] `design-system/stitch-worship-prototypes` — Generate Stitch prototypes for worship & admin screens *(prototype)*

### Web PWA Foundation & Offline Storage — Phase 1 (DONE, 2/2 tasks)
- **Description:** Vite, React 19, TypeScript, Tailwind CSS v4, vite-plugin-pwa, LPMQ Isep Misbah typography, and device IndexedDB (tadzkira-web-db).
- **Sub-Features:**
  - Vite 6 + React 19 + Tailwind v4 PWA
  - IndexedDB (tadzkira-web-db) Offline Store
  - Bundled LPMQ & Plus Jakarta Sans Fonts
  - Responsive Shell & Android SystemBars Insets
- **Tasks:**
  - [x] `web-foundation/scaffold-pwa-and-indexeddb` — Scaffold apps/web Vite React PWA, LPMQ font & IndexedDB *(frontend)*
  - [x] `web-foundation/wire-openapi-tanstack-and-offline-cache` — Generate OpenAPI TS client & wire TanStack Query + IndexedDB *(integration)*

### Prayer Schedule, Tarhiim/Adzan & 10k Hadith — Phase 1 (DONE, 1/1 tasks)
- **Description:** Phase 1 parity prayer schedule engine (MyQuran online + adhan offline), Tarhiim/Adzan/Doa audio rules, and 10,000 Shahih Hadith modal.
- **Sub-Features:**
  - 514-City Haversine & MyQuran/Adhan Sync
  - WIB/WITA/WIT Timezone & Deterministic Tarhiim
  - 4-Slot Audio Engine & Auto Doa Adzan
  - 10,000 Shahih Hadith Rotator & Modal
- **Tasks:**
  - [x] `prayer-schedule/port-schedule-audio-hadith-ui` — Build Prayer Dashboard, Tarhiim/Adzan audio & 10k Hadith UI *(frontend)*

### Digital Al-Qur'an Tajweed — Phase 1 (DONE, 3/3 tasks)
- **Description:** 114 Surahs and 6,236 Ayahs with Tajweed visual markers, Indonesian translation, PostgreSQL full-text search, and local bookmarks.
- **Sub-Features:**
  - 114-Surah Index & Full-Text Ayah Search
  - Color-Coded Tajweed Span Renderer
  - Local IndexedDB Bookmarks & Last Read
  - Offline Surah Snapshot Caching
- **Tasks:**
  - [x] `quran-tajweed/build-quran-reader-mock` — Build Digital Al-Qur'an Tajweed reader & bookmarks UI (mock) *(frontend)*
  - [x] `quran-tajweed/seed-and-expose-quran-api` — Seed verified Al-Qur'an Tajweed & expose /api/v1/quran endpoints *(backend)*
  - [x] `quran-tajweed/integrate-quran-live-api` — Connect Al-Qur'an Tajweed UI to live Rust API & remove mock *(integration)*

### Daily Supplications (Doa Harian) — Phase 1 (DONE, 3/3 tasks)
- **Description:** Categorized verified Doa Harian reader with LPMQ Arabic, Latin transliteration, Indonesian translation, and offline IndexedDB caching.
- **Sub-Features:**
  - Categorized Verified Doa Harian Index
  - Keyword Filter & Offline Cache
  - Mushaf Reader with Font Scale & Copy
- **Tasks:**
  - [x] `daily-dua/build-dua-reader-mock` — Build Doa Harian categorized reader UI (mock) *(frontend)*
  - [x] `daily-dua/seed-and-expose-dua-api` — Seed verified Doa Harian & expose /api/v1/duas endpoints *(backend)*
  - [x] `daily-dua/integrate-dua-live-api` — Connect Doa Harian UI to live Rust API & remove mock *(integration)*

### Amaliah TQN PP Suryalaya — Phase 1 (DONE, 3/3 tasks)
- **Description:** Dzikir Harian, Dzikir Khataman, and Manaqib Tuan Syekh Abdul Qadir Jailani sourced strictly from PP Suryalaya with local Tasbih counter.
- **Sub-Features:**
  - Dzikir Harian, Khataman & Manaqib Hub
  - PP Suryalaya Official Attribution Badge
  - Interactive Tasbih Counter with Undo & Step Selector
- **Tasks:**
  - [x] `tqn-amaliah/build-tqn-hub-and-tasbih-mock` — Build Amaliah TQN PP Suryalaya hub & Tasbih UI (mock) *(frontend)*
  - [x] `tqn-amaliah/expose-tqn-public-api` — Expose /api/v1/tqn endpoints with PP_SURYALAYA filter *(backend)*
  - [x] `tqn-amaliah/integrate-tqn-live-api` — Connect Amaliah TQN PP Suryalaya UI to live API & remove mock *(integration)*

### Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log — Phase 1 (DONE, 3/3 tasks)
- **Description:** Maulid Nabi S.A.W. sections, Sholat Sunnah guided by Abah Anom (PP Suryalaya), and local Daily Worship Log with JSON backup.
- **Sub-Features:**
  - Maulid Nabi S.A.W. Ordered Reader
  - Sholat Sunnah (Abah Anom) Verified Guides
  - Local Daily Worship Log & JSON Backup/Restore
- **Tasks:**
  - [x] `maulid-sunnah/build-maulid-sunnah-log-ui-mock` — Build Maulid, Sholat Sunnah Abah Anom & Worship Log UI (mock) *(frontend)*
  - [x] `maulid-sunnah/expose-maulid-sunnah-public-api` — Expose /api/v1/maulid and /api/v1/sunnah-prayers endpoints *(backend)*
  - [x] `maulid-sunnah/integrate-maulid-sunnah-live-api` — Connect Maulid & Sholat Sunnah UI to live API & remove mock *(integration)*

### Single-Admin Content Verification CMS — Phase 1 (DONE, 3/3 tasks)
- **Description:** Env-provisioned single admin auth (Argon2id + HttpOnly cookie) and CMS for PP Suryalaya and Maulid content with audit revisions.
- **Sub-Features:**
  - Env-Provisioned Single-Admin Argon2id Login
  - HttpOnly Session Cookie & CSRF/Origin Guard
  - PP_SURYALAYA Source Registry & Content CRUD
  - Immutable Revision Audit History
- **Tasks:**
  - [x] `admin-governance/build-admin-cms-ui-mock` — Build /admin login & PP Suryalaya content CMS UI (mock) *(frontend)*
  - [x] `admin-governance/implement-admin-auth-and-cms-api` — Implement Argon2id single-admin auth & /api/v1/admin CMS routes *(backend)*
  - [x] `admin-governance/integrate-admin-cms-live-api` — Connect /admin CMS UI to live cookie-auth Rust endpoints *(integration)*

### Rust Axum Backend, PostgreSQL & OpenAPI — Phase 1 (DONE, 2/2 tasks)
- **Description:** Rust toolchain installation, PostgreSQL Docker dev runtime, Axum + SQLx migrations, utoipa OpenAPI 3.1, and Quran/Doa seeders.
- **Sub-Features:**
  - Rust + Axum 0.8 + Tokio Server
  - PostgreSQL 17 + SQLx Migrations & Triggers
  - utoipa OpenAPI 3.1 Schema Generation
  - Quran (6,236 Ayahs) & Doa (108) Seeders
- **Tasks:**
  - [x] `api-foundation/install-rust-and-postgres-dev` — Install Rust toolchain & start local PostgreSQL dev container *(backend)*
  - [x] `api-foundation/scaffold-axum-sqlx-openapi` — Scaffold apps/api Rust Axum, SQLx migrations & utoipa OpenAPI *(backend)*

### Automated Tests, Browser QA, k6 & Security Audit — Phase 1 (DONE, 5/5 tasks)
- **Description:** Vitest, cargo test, agent-browser E2E QA, k6 load testing, and pre-release admin security audit.
- **Sub-Features:**
  - Vitest Frontend & Phase 1 Unit Suites
  - Cargo Clippy & Integration Test Suite
  - agent-browser E2E UI & Impeccable Audit
  - k6 Load Test & Admin Security Audit
- **Tasks:**
  - [x] `quality-assurance/run-vitest-and-cargo-tests` — Run full Vitest & cargo test automated verification *(testing)*
  - [x] `quality-assurance/browser-e2e-qa-with-permission` — Run agent-browser E2E & responsive UI audit (with permission) *(testing)*
  - [x] `quality-assurance/k6-load-and-admin-security-audit` — Run k6 load test & pre-release admin security audit *(testing)*
  - [x] `quality-assurance/align-7-chapter-prd-design-audit-and-qa` — Align 7-chapter PRD, 8-section DESIGN.md, live QA & Git release *(testing)*
  - [x] `quality-assurance/enable-dynamic-monorepo-techstack-autodetect` — Switch Tadzkira board to auto-detected dynamic monorepo Tech Stack *(testing)*

### Homeserver Docker Deploy & Capacitor Android APK — Phase 1 (DONE, 2/2 tasks)
- **Description:** Homeserver Docker Compose stack behind custom HTTPS domain plus Capacitor Android wrapper with native alarm bridge via GitHub Actions.
- **Sub-Features:**
  - Homeserver Docker Compose & Loopback Stack
  - Capacitor 9 Android Wrapper & Native Notifications
  - GitHub Actions CI & Android APK Workflow
  - English Repo Docs & Fullstack Studio Sync
- **Tasks:**
  - [x] `homeserver-apk-release/capacitor-android-and-alarm-bridge` — Configure Capacitor Android wrapper, native alarm bridge & GH Actions APK *(deploy)*
  - [x] `homeserver-apk-release/homeserver-docker-compose-and-docs` — Prepare homeserver Docker Compose stack & final release sync *(deploy)*

### Mobile Foundation, Native Android Ergonomics & Antislop-Human — Phase 2 (DONE, 4/4 tasks)
- **Description:** Dedicated Android alarm audio channels with 7-day rolling scheduler, 1-tap permission diagnostics, foreground audio loop, smart Back/haptics/share/GPS, API offline guidance, Al-Qur'an Last Read, and antislop-human WCAG 1.4.11/200% zoom/R-39 polish.
- **Sub-Features:**
  - 3 Native Android Notification Channels & 7-Day Rolling Scheduler
  - Smart Back Button, Tasbih Haptics, Native Share & Capacitor GPS
  - Al-Qur'an Last Read & Offline/Unconfigured API Guidance
  - antislop-human Contrast (3:1+), rem Zoom, Motion Pause & R-02 Cleanup
- **Tasks:**
  - [x] `mobile-foundation-a11y/native-alarm-channels-and-7day-scheduler` — Add Android alarm audio channels, 7-day scheduler & permission diagnostics *(frontend)*
  - [x] `mobile-foundation-a11y/native-back-haptics-share-gps-and-last-read` — Integrate Capacitor Back button, haptics, share, GPS, API status & Last Read *(frontend)*
  - [x] `mobile-foundation-a11y/antislop-human-contrast-zoom-labels-and-motion` — Apply antislop-human contrast, rem zoom, labels, empty states & motion pause *(frontend)*
  - [x] `mobile-foundation-a11y/verify-capacitor-sync-stitch-and-release` — Run tests, Capacitor sync, Stitch MCP sync, docs & git push *(testing)*
