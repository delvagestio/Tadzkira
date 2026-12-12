# Kanban Board — Tadzkira

> Auto-generated from `.studio/tasks.json` | Roadmap: `.studio/ROADMAP.md` | Visual UI: `.studio/board.html` | Updated: 2026-12-12T14:56:48.589Z

**Progress:** `[######################] 100% (33/33)`
- **Created (To Do):** 0 | **In Progress:** 0 | **Done:** 33 | **Failed:** 0

## Feature Summary

| Feature | Status | Progress |
| --- | --- | --- |
| Design System & Stitch Prototypes (`design-system`) | DONE | 2/2 |
| Web PWA Foundation & Offline Storage (`web-foundation`) | DONE | 2/2 |
| Prayer Schedule, Tarhiim/Adzan & 10k Hadith (`prayer-schedule`) | DONE | 1/1 |
| Digital Al-Qur'an Tajweed (`quran-tajweed`) | DONE | 3/3 |
| Daily Supplications (Doa Harian) (`daily-dua`) | DONE | 3/3 |
| Amaliah TQN PP Suryalaya (`tqn-amaliah`) | DONE | 3/3 |
| Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log (`maulid-sunnah`) | DONE | 3/3 |
| Single-Admin Content Verification CMS (`admin-governance`) | DONE | 3/3 |
| Rust Axum Backend, PostgreSQL & OpenAPI (`api-foundation`) | DONE | 2/2 |
| Automated Tests, Browser QA, k6 & Security Audit (`quality-assurance`) | DONE | 5/5 |
| Homeserver Docker Deploy & Capacitor Android APK (`homeserver-apk-release`) | DONE | 2/2 |
| Mobile Foundation, Native Android Ergonomics & Antislop-Human (`mobile-foundation-a11y`) | DONE | 4/4 |

## Phase 1 (29/29)

### Layer: prototype

- [x] `design-system/author-design-md` — **Draft DESIGN.md visual system for apps/web** (Design System & Stitch Prototypes) `[DONE]`
- [x] `design-system/stitch-worship-prototypes` — **Generate Stitch prototypes for worship & admin screens** (Design System & Stitch Prototypes) *(deps: design-system/author-design-md)* `[DONE]`

### Layer: frontend

- [x] `web-foundation/scaffold-pwa-and-indexeddb` — **Scaffold apps/web Vite React PWA, LPMQ font & IndexedDB** (Web PWA Foundation & Offline Storage) *(deps: design-system/stitch-worship-prototypes)* `[DONE]`
- [x] `prayer-schedule/port-schedule-audio-hadith-ui` — **Build Prayer Dashboard, Tarhiim/Adzan audio & 10k Hadith UI** (Prayer Schedule, Tarhiim/Adzan & 10k Hadith) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`
- [x] `quran-tajweed/build-quran-reader-mock` — **Build Digital Al-Qur'an Tajweed reader & bookmarks UI (mock)** (Digital Al-Qur'an Tajweed) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`
- [x] `daily-dua/build-dua-reader-mock` — **Build Doa Harian categorized reader UI (mock)** (Daily Supplications (Doa Harian)) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`
- [x] `tqn-amaliah/build-tqn-hub-and-tasbih-mock` — **Build Amaliah TQN PP Suryalaya hub & Tasbih UI (mock)** (Amaliah TQN PP Suryalaya) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`
- [x] `maulid-sunnah/build-maulid-sunnah-log-ui-mock` — **Build Maulid, Sholat Sunnah Abah Anom & Worship Log UI (mock)** (Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`
- [x] `admin-governance/build-admin-cms-ui-mock` — **Build /admin login & PP Suryalaya content CMS UI (mock)** (Single-Admin Content Verification CMS) *(deps: web-foundation/scaffold-pwa-and-indexeddb)* `[DONE]`

### Layer: backend

- [x] `quran-tajweed/seed-and-expose-quran-api` — **Seed verified Al-Qur'an Tajweed & expose /api/v1/quran endpoints** (Digital Al-Qur'an Tajweed) *(deps: api-foundation/scaffold-axum-sqlx-openapi)* `[DONE]`
- [x] `daily-dua/seed-and-expose-dua-api` — **Seed verified Doa Harian & expose /api/v1/duas endpoints** (Daily Supplications (Doa Harian)) *(deps: api-foundation/scaffold-axum-sqlx-openapi)* `[DONE]`
- [x] `tqn-amaliah/expose-tqn-public-api` — **Expose /api/v1/tqn endpoints with PP_SURYALAYA filter** (Amaliah TQN PP Suryalaya) *(deps: api-foundation/scaffold-axum-sqlx-openapi)* `[DONE]`
- [x] `maulid-sunnah/expose-maulid-sunnah-public-api` — **Expose /api/v1/maulid and /api/v1/sunnah-prayers endpoints** (Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log) *(deps: api-foundation/scaffold-axum-sqlx-openapi)* `[DONE]`
- [x] `admin-governance/implement-admin-auth-and-cms-api` — **Implement Argon2id single-admin auth & /api/v1/admin CMS routes** (Single-Admin Content Verification CMS) *(deps: api-foundation/scaffold-axum-sqlx-openapi)* `[DONE]`
- [x] `api-foundation/install-rust-and-postgres-dev` — **Install Rust toolchain & start local PostgreSQL dev container** (Rust Axum Backend, PostgreSQL & OpenAPI) *(deps: admin-governance/build-admin-cms-ui-mock)* `[DONE]`
- [x] `api-foundation/scaffold-axum-sqlx-openapi` — **Scaffold apps/api Rust Axum, SQLx migrations & utoipa OpenAPI** (Rust Axum Backend, PostgreSQL & OpenAPI) *(deps: api-foundation/install-rust-and-postgres-dev)* `[DONE]`

### Layer: integration

- [x] `web-foundation/wire-openapi-tanstack-and-offline-cache` — **Generate OpenAPI TS client & wire TanStack Query + IndexedDB** (Web PWA Foundation & Offline Storage) *(deps: quran-tajweed/seed-and-expose-quran-api, daily-dua/seed-and-expose-dua-api, tqn-amaliah/expose-tqn-public-api, maulid-sunnah/expose-maulid-sunnah-public-api, admin-governance/implement-admin-auth-and-cms-api)* `[DONE]`
- [x] `quran-tajweed/integrate-quran-live-api` — **Connect Al-Qur'an Tajweed UI to live Rust API & remove mock** (Digital Al-Qur'an Tajweed) *(deps: web-foundation/wire-openapi-tanstack-and-offline-cache, quran-tajweed/build-quran-reader-mock)* `[DONE]`
- [x] `daily-dua/integrate-dua-live-api` — **Connect Doa Harian UI to live Rust API & remove mock** (Daily Supplications (Doa Harian)) *(deps: web-foundation/wire-openapi-tanstack-and-offline-cache, daily-dua/build-dua-reader-mock)* `[DONE]`
- [x] `tqn-amaliah/integrate-tqn-live-api` — **Connect Amaliah TQN PP Suryalaya UI to live API & remove mock** (Amaliah TQN PP Suryalaya) *(deps: web-foundation/wire-openapi-tanstack-and-offline-cache, tqn-amaliah/build-tqn-hub-and-tasbih-mock)* `[DONE]`
- [x] `maulid-sunnah/integrate-maulid-sunnah-live-api` — **Connect Maulid & Sholat Sunnah UI to live API & remove mock** (Maulid Nabi, Sholat Sunnah Abah Anom & Worship Log) *(deps: web-foundation/wire-openapi-tanstack-and-offline-cache, maulid-sunnah/build-maulid-sunnah-log-ui-mock)* `[DONE]`
- [x] `admin-governance/integrate-admin-cms-live-api` — **Connect /admin CMS UI to live cookie-auth Rust endpoints** (Single-Admin Content Verification CMS) *(deps: web-foundation/wire-openapi-tanstack-and-offline-cache, admin-governance/build-admin-cms-ui-mock)* `[DONE]`

### Layer: testing

- [x] `quality-assurance/run-vitest-and-cargo-tests` — **Run full Vitest & cargo test automated verification** (Automated Tests, Browser QA, k6 & Security Audit) *(deps: prayer-schedule/port-schedule-audio-hadith-ui, quran-tajweed/integrate-quran-live-api, daily-dua/integrate-dua-live-api, tqn-amaliah/integrate-tqn-live-api, maulid-sunnah/integrate-maulid-sunnah-live-api, admin-governance/integrate-admin-cms-live-api)* `[DONE]`
- [x] `quality-assurance/browser-e2e-qa-with-permission` — **Run agent-browser E2E & responsive UI audit (with permission)** (Automated Tests, Browser QA, k6 & Security Audit) *(deps: quality-assurance/run-vitest-and-cargo-tests)* `[DONE]`
- [x] `quality-assurance/k6-load-and-admin-security-audit` — **Run k6 load test & pre-release admin security audit** (Automated Tests, Browser QA, k6 & Security Audit) *(deps: quality-assurance/browser-e2e-qa-with-permission)* `[DONE]`
- [x] `quality-assurance/align-7-chapter-prd-design-audit-and-qa` — **Align 7-chapter PRD, 8-section DESIGN.md, live QA & Git release** (Automated Tests, Browser QA, k6 & Security Audit) *(deps: quality-assurance/k6-load-and-admin-security-audit)* `[DONE]`
- [x] `quality-assurance/enable-dynamic-monorepo-techstack-autodetect` — **Switch Tadzkira board to auto-detected dynamic monorepo Tech Stack** (Automated Tests, Browser QA, k6 & Security Audit) *(deps: quality-assurance/align-7-chapter-prd-design-audit-and-qa)* `[DONE]`

### Layer: deploy

- [x] `homeserver-apk-release/capacitor-android-and-alarm-bridge` — **Configure Capacitor Android wrapper, native alarm bridge & GH Actions APK** (Homeserver Docker Deploy & Capacitor Android APK) *(deps: quality-assurance/k6-load-and-admin-security-audit)* `[DONE]`
- [x] `homeserver-apk-release/homeserver-docker-compose-and-docs` — **Prepare homeserver Docker Compose stack & final release sync** (Homeserver Docker Deploy & Capacitor Android APK) *(deps: homeserver-apk-release/capacitor-android-and-alarm-bridge)* `[DONE]`

## Phase 2 (4/4)

### Layer: frontend

- [x] `mobile-foundation-a11y/native-alarm-channels-and-7day-scheduler` — **Add Android alarm audio channels, 7-day scheduler & permission diagnostics** (Mobile Foundation, Native Android Ergonomics & Antislop-Human) *(deps: homeserver-apk-release/homeserver-docker-compose-and-docs)* `[DONE]`
- [x] `mobile-foundation-a11y/native-back-haptics-share-gps-and-last-read` — **Integrate Capacitor Back button, haptics, share, GPS, API status & Last Read** (Mobile Foundation, Native Android Ergonomics & Antislop-Human) *(deps: mobile-foundation-a11y/native-alarm-channels-and-7day-scheduler)* `[DONE]`
- [x] `mobile-foundation-a11y/antislop-human-contrast-zoom-labels-and-motion` — **Apply antislop-human contrast, rem zoom, labels, empty states & motion pause** (Mobile Foundation, Native Android Ergonomics & Antislop-Human) *(deps: mobile-foundation-a11y/native-back-haptics-share-gps-and-last-read)* `[DONE]`

### Layer: testing

- [x] `mobile-foundation-a11y/verify-capacitor-sync-stitch-and-release` — **Run tests, Capacitor sync, Stitch MCP sync, docs & git push** (Mobile Foundation, Native Android Ergonomics & Antislop-Human) *(deps: mobile-foundation-a11y/antislop-human-contrast-zoom-labels-and-motion)* `[DONE]`
