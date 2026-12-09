# Roadmap Proyek — Tadzkira

> Tersinkron otomatis dengan `.studio/tasks.json` | Visual interaktif: `.studio/board.html` | Updated: 2026-12-09T18:16:50.277Z

**Progress:** `[#############.........] 59% (16/27)`

## Peta Alur Roadmap

```mermaid
flowchart LR
    ROOT["Tadzkira"]
    F_design_system["Design System & Stitch Prototypes (Fase 1 · 2/2)"]
    ROOT --> F_design_system
    T_design_system_author_design_md["Draft DESIGN.md visual system for apps/web [DONE]"]
    F_design_system --> T_design_system_author_design_md
    T_design_system_stitch_worship_prototypes["Generate Stitch prototypes for worship & admin screens [DONE]"]
    F_design_system --> T_design_system_stitch_worship_prototypes
    F_web_foundation["Web PWA Foundation & Offline Storage (Fase 1 · 1/2)"]
    ROOT --> F_web_foundation
    T_web_foundation_scaffold_pwa_and_indexeddb["Scaffold apps/web Vite React PWA, LPMQ font & IndexedDB [DONE]"]
    F_web_foundation --> T_web_foundation_scaffold_pwa_and_indexeddb
    T_web_foundation_wire_openapi_tanstack_and_offline_cache["Generate OpenAPI TS client & wire TanStack Query + IndexedDB [TODO]"]
    F_web_foundation --> T_web_foundation_wire_openapi_tanstack_and_offline_cache
    F_prayer_schedule["Prayer Schedule, Tarhiim/Adzan & 10k Hadith (Fase 1 · 1/1)"]
    ROOT --> F_prayer_schedule
    T_prayer_schedule_port_schedule_audio_hadith_ui["Build Prayer Dashboard, Tarhiim/Adzan audio & 10k Hadith UI [DONE]"]
    F_prayer_schedule --> T_prayer_schedule_port_schedule_audio_hadith_ui
    F_quran_tajweed["Digital Al-Qur'an Tajweed (Fase 1 · 2/3)"]
    ROOT --> F_quran_tajweed
    T_quran_tajweed_build_quran_reader_mock["Build Digital Al-Qur'an Tajweed reader & bookmarks UI (mock) [DONE]"]
    F_quran_tajweed --> T_quran_tajweed_build_quran_reader_mock
    T_quran_tajweed_seed_and_expose_quran_api["Seed verified Al-Qur'an Tajweed & expose /api/v1/quran endpoints [DONE]"]
    F_quran_tajweed --> T_quran_tajweed_seed_and_expose_quran_api
    T_quran_tajweed_integrate_quran_live_api["Connect Al-Qur'an Tajweed UI to live Rust API & remove mock [TODO]"]
    F_quran_tajweed --> T_quran_tajweed_integrate_quran_live_api
    F_daily_dua["Daily Supplications (Doa Harian) (Fase 1 · 2/3)"]
    ROOT --> F_daily_dua
    T_daily_dua_build_dua_reader_mock["Build Doa Harian categorized reader UI (mock) [DONE]"]
    F_daily_dua --> T_daily_dua_build_dua_reader_mock
    T_daily_dua_seed_and_expose_dua_api["Seed verified Doa Harian & expose /api/v1/duas endpoints [DONE]"]
    F_daily_dua --> T_daily_dua_seed_and_expose_dua_api
    T_daily_dua_integrate_dua_live_api["Connect Doa Harian UI to live Rust API & remove mock [TODO]"]
    F_daily_dua --> T_daily_dua_integrate_dua_live_api
    F_tqn_amaliah["Amaliah TQN PP Suryalaya (Fase 1 · 2/3)"]
    ROOT --> F_tqn_amaliah
    T_tqn_amaliah_build_tqn_hub_and_tasbih_mock["Build Amaliah TQN PP Suryalaya hub & Tasbih UI (mock) [DONE]"]
    F_tqn_amaliah --> T_tqn_amaliah_build_tqn_hub_and_tasbih_mock
    T_tqn_amaliah_expose_tqn_public_api["Expose /api/v1/tqn endpoints with PP_SURYALAYA filter [DONE]"]
    F_tqn_amaliah --> T_tqn_amaliah_expose_tqn_public_api
    T_tqn_amaliah_integrate_tqn_live_api["Connect Amaliah TQN PP Suryalaya UI to live API & remove mock [TODO]"]
    F_tqn_amaliah --> T_tqn_amaliah_integrate_tqn_live_api
    F_maulid_sunnah["Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log (Fase 1 · 2/3)"]
    ROOT --> F_maulid_sunnah
    T_maulid_sunnah_build_maulid_sunnah_log_ui_mock["Build Maulid, Sholat Sunnah Abah Anom & Worship Log UI (mock) [DONE]"]
    F_maulid_sunnah --> T_maulid_sunnah_build_maulid_sunnah_log_ui_mock
    T_maulid_sunnah_expose_maulid_sunnah_public_api["Expose /api/v1/maulid and /api/v1/sunnah-prayers endpoints [DONE]"]
    F_maulid_sunnah --> T_maulid_sunnah_expose_maulid_sunnah_public_api
    T_maulid_sunnah_integrate_maulid_sunnah_live_api["Connect Maulid & Sholat Sunnah UI to live API & remove mock [TODO]"]
    F_maulid_sunnah --> T_maulid_sunnah_integrate_maulid_sunnah_live_api
    F_admin_governance["Single-Admin Content Verification CMS (Fase 1 · 2/3)"]
    ROOT --> F_admin_governance
    T_admin_governance_build_admin_cms_ui_mock["Build /admin login & PP Suryalaya content CMS UI (mock) [DONE]"]
    F_admin_governance --> T_admin_governance_build_admin_cms_ui_mock
    T_admin_governance_implement_admin_auth_and_cms_api["Implement Argon2id single-admin auth & /api/v1/admin CMS routes [DONE]"]
    F_admin_governance --> T_admin_governance_implement_admin_auth_and_cms_api
    T_admin_governance_integrate_admin_cms_live_api["Connect /admin CMS UI to live cookie-auth Rust endpoints [TODO]"]
    F_admin_governance --> T_admin_governance_integrate_admin_cms_live_api
    F_api_foundation["Rust Axum Backend, PostgreSQL & OpenAPI (Fase 1 · 2/2)"]
    ROOT --> F_api_foundation
    T_api_foundation_install_rust_and_postgres_dev["Install Rust toolchain & start local PostgreSQL dev container [DONE]"]
    F_api_foundation --> T_api_foundation_install_rust_and_postgres_dev
    T_api_foundation_scaffold_axum_sqlx_openapi["Scaffold apps/api Rust Axum, SQLx migrations & utoipa OpenAPI [DONE]"]
    F_api_foundation --> T_api_foundation_scaffold_axum_sqlx_openapi
    F_quality_assurance["Automated Tests, Browser QA, k6 & Security Audit (Fase 1 · 0/3)"]
    ROOT --> F_quality_assurance
    T_quality_assurance_run_vitest_and_cargo_tests["Run full Vitest & cargo test automated verification [TODO]"]
    F_quality_assurance --> T_quality_assurance_run_vitest_and_cargo_tests
    T_quality_assurance_browser_e2e_qa_with_permission["Run agent-browser E2E & responsive UI audit (with permission) [TODO]"]
    F_quality_assurance --> T_quality_assurance_browser_e2e_qa_with_permission
    T_quality_assurance_k6_load_and_admin_security_audit["Run k6 load test & pre-release admin security audit [TODO]"]
    F_quality_assurance --> T_quality_assurance_k6_load_and_admin_security_audit
    F_homeserver_apk_release["Homeserver Docker Deploy & Capacitor Android APK (Fase 1 · 0/2)"]
    ROOT --> F_homeserver_apk_release
    T_homeserver_apk_release_capacitor_android_and_alarm_bridge["Configure Capacitor Android wrapper, native alarm bridge & GH Actions APK [TODO]"]
    F_homeserver_apk_release --> T_homeserver_apk_release_capacitor_android_and_alarm_bridge
    T_homeserver_apk_release_homeserver_docker_compose_and_docs["Prepare homeserver Docker Compose stack & final release sync [TODO]"]
    F_homeserver_apk_release --> T_homeserver_apk_release_homeserver_docker_compose_and_docs
```

## Rincian Fitur, Sub-Fitur, dan Tasks

### Design System & Stitch Prototypes — Fase 1 (DONE, 2/2 task)
- **Deskripsi:** Stage 2A visual tokens (DESIGN.md) and Stitch MCP interactive prototypes for all core worship and admin screens.
- **Tasks:**
  - [x] `design-system/author-design-md` — Draft DESIGN.md visual system for apps/web *(prototype)*
  - [x] `design-system/stitch-worship-prototypes` — Generate Stitch prototypes for worship & admin screens *(prototype)*

### Web PWA Foundation & Offline Storage — Fase 1 (IN PROGRESS, 1/2 task)
- **Deskripsi:** Vite, React 19, TypeScript, Tailwind CSS v4, vite-plugin-pwa, LPMQ Isep Misbah typography, and device IndexedDB (tadzkira-web-db).
- **Tasks:**
  - [x] `web-foundation/scaffold-pwa-and-indexeddb` — Scaffold apps/web Vite React PWA, LPMQ font & IndexedDB *(frontend)*
  - [ ] `web-foundation/wire-openapi-tanstack-and-offline-cache` — Generate OpenAPI TS client & wire TanStack Query + IndexedDB *(integration)*

### Prayer Schedule, Tarhiim/Adzan & 10k Hadith — Fase 1 (DONE, 1/1 task)
- **Deskripsi:** Phase 1 parity prayer schedule engine (MyQuran online + adhan offline), Tarhiim/Adzan/Doa audio rules, and 10,000 Shahih Hadith modal.
- **Tasks:**
  - [x] `prayer-schedule/port-schedule-audio-hadith-ui` — Build Prayer Dashboard, Tarhiim/Adzan audio & 10k Hadith UI *(frontend)*

### Digital Al-Qur'an Tajweed — Fase 1 (IN PROGRESS, 2/3 task)
- **Deskripsi:** 114 Surahs and 6,236 Ayahs with Tajweed visual markers, Indonesian translation, PostgreSQL full-text search, and local bookmarks.
- **Tasks:**
  - [x] `quran-tajweed/build-quran-reader-mock` — Build Digital Al-Qur'an Tajweed reader & bookmarks UI (mock) *(frontend)*
  - [x] `quran-tajweed/seed-and-expose-quran-api` — Seed verified Al-Qur'an Tajweed & expose /api/v1/quran endpoints *(backend)*
  - [ ] `quran-tajweed/integrate-quran-live-api` — Connect Al-Qur'an Tajweed UI to live Rust API & remove mock *(integration)*

### Daily Supplications (Doa Harian) — Fase 1 (IN PROGRESS, 2/3 task)
- **Deskripsi:** Categorized verified Doa Harian reader with LPMQ Arabic, Latin transliteration, Indonesian translation, and offline IndexedDB caching.
- **Tasks:**
  - [x] `daily-dua/build-dua-reader-mock` — Build Doa Harian categorized reader UI (mock) *(frontend)*
  - [x] `daily-dua/seed-and-expose-dua-api` — Seed verified Doa Harian & expose /api/v1/duas endpoints *(backend)*
  - [ ] `daily-dua/integrate-dua-live-api` — Connect Doa Harian UI to live Rust API & remove mock *(integration)*

### Amaliah TQN PP Suryalaya — Fase 1 (IN PROGRESS, 2/3 task)
- **Deskripsi:** Dzikir Harian, Dzikir Khataman, and Manaqib Tuan Syekh Abdul Qadir Jailani sourced strictly from PP Suryalaya with local Tasbih counter.
- **Tasks:**
  - [x] `tqn-amaliah/build-tqn-hub-and-tasbih-mock` — Build Amaliah TQN PP Suryalaya hub & Tasbih UI (mock) *(frontend)*
  - [x] `tqn-amaliah/expose-tqn-public-api` — Expose /api/v1/tqn endpoints with PP_SURYALAYA filter *(backend)*
  - [ ] `tqn-amaliah/integrate-tqn-live-api` — Connect Amaliah TQN PP Suryalaya UI to live API & remove mock *(integration)*

### Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log — Fase 1 (IN PROGRESS, 2/3 task)
- **Deskripsi:** Maulid Nabi S.A.W. sections, Sholat Sunnah guided by Abah Anom (PP Suryalaya), and local Daily Worship Log with JSON backup.
- **Tasks:**
  - [x] `maulid-sunnah/build-maulid-sunnah-log-ui-mock` — Build Maulid, Sholat Sunnah Abah Anom & Worship Log UI (mock) *(frontend)*
  - [x] `maulid-sunnah/expose-maulid-sunnah-public-api` — Expose /api/v1/maulid and /api/v1/sunnah-prayers endpoints *(backend)*
  - [ ] `maulid-sunnah/integrate-maulid-sunnah-live-api` — Connect Maulid & Sholat Sunnah UI to live API & remove mock *(integration)*

### Single-Admin Content Verification CMS — Fase 1 (IN PROGRESS, 2/3 task)
- **Deskripsi:** Env-provisioned single admin auth (Argon2id + HttpOnly cookie) and CMS for PP Suryalaya and Maulid content with audit revisions.
- **Tasks:**
  - [x] `admin-governance/build-admin-cms-ui-mock` — Build /admin login & PP Suryalaya content CMS UI (mock) *(frontend)*
  - [x] `admin-governance/implement-admin-auth-and-cms-api` — Implement Argon2id single-admin auth & /api/v1/admin CMS routes *(backend)*
  - [ ] `admin-governance/integrate-admin-cms-live-api` — Connect /admin CMS UI to live cookie-auth Rust endpoints *(integration)*

### Rust Axum Backend, PostgreSQL & OpenAPI — Fase 1 (DONE, 2/2 task)
- **Deskripsi:** Rust toolchain installation, PostgreSQL Docker dev runtime, Axum + SQLx migrations, utoipa OpenAPI 3.1, and Quran/Doa seeders.
- **Tasks:**
  - [x] `api-foundation/install-rust-and-postgres-dev` — Install Rust toolchain & start local PostgreSQL dev container *(backend)*
  - [x] `api-foundation/scaffold-axum-sqlx-openapi` — Scaffold apps/api Rust Axum, SQLx migrations & utoipa OpenAPI *(backend)*

### Automated Tests, Browser QA, k6 & Security Audit — Fase 1 (CREATED, 0/3 task)
- **Deskripsi:** Vitest, cargo test, agent-browser E2E QA, k6 load testing, and pre-release admin security audit.
- **Tasks:**
  - [ ] `quality-assurance/run-vitest-and-cargo-tests` — Run full Vitest & cargo test automated verification *(testing)*
  - [ ] `quality-assurance/browser-e2e-qa-with-permission` — Run agent-browser E2E & responsive UI audit (with permission) *(testing)*
  - [ ] `quality-assurance/k6-load-and-admin-security-audit` — Run k6 load test & pre-release admin security audit *(testing)*

### Homeserver Docker Deploy & Capacitor Android APK — Fase 1 (CREATED, 0/2 task)
- **Deskripsi:** Homeserver Docker Compose stack behind custom HTTPS domain plus Capacitor Android wrapper with native alarm bridge via GitHub Actions.
- **Tasks:**
  - [ ] `homeserver-apk-release/capacitor-android-and-alarm-bridge` — Configure Capacitor Android wrapper, native alarm bridge & GH Actions APK *(deploy)*
  - [ ] `homeserver-apk-release/homeserver-docker-compose-and-docs` — Prepare homeserver Docker Compose stack & final release sync *(deploy)*
