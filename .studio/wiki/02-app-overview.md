# 02 — Application Architecture & 7-Layer Tech Stack

**Last Updated:** 2026-12-11  
**Scope:** Tadzkira Phase 2 Browser-Based Fullstack Web PWA & Capacitor 9 Android `.apk`

---

## 1. Product Philosophy

**Tadzkira** expands its desktop browser extension foundation (Phase 1) into an implemented, browser-based fullstack worship application (Phase 2) that runs directly in desktop/mobile browsers and builds into a standalone Android `.apk` (`id.tadzkira.app`) via **Capacitor 9** on **GitHub Actions**.

Core architectural principles:
1. **Zero Public User Friction:** Worshipers open the app and immediately access prayer schedules, Al-Qur'an Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi S.A.W.*, and *Sholat Sunnah (Abah Anom)* without creating an account or signing in.
2. **Local-First Personal State:** Location preferences, Tarhiim rules, 1-tap mutes, custom audio uploads (`<= 15 MB`), Al-Qur'an bookmarks, tasbih counters, and daily worship logs stay private on the user's device inside `IndexedDB` (`tadzkira-web-db`).
3. **Offline-First Content & Fonts:** Vite PWA (`vite-plugin-pwa` Workbox) precaches static assets including bundled **LPMQ Isep Misbah** and **Plus Jakarta Sans** `.woff2` fonts, `10,000` Shahih Hadith shards, and bundled Tarhiim/Adzan/Doa audio, while `src/api/client.ts` falls back to `IndexedDB` content snapshots when offline.
4. **Single-Admin Governance:** One verified admin account (synced from homeserver environment variables, never exposed to public registration) maintains and audits official Pondok Pesantren Suryalaya and Maulid texts.

---

## 2. Implemented 7-Layer Tech Stack

| Layer | Implementation | Key Purpose & Design Rationale |
| :--- | :--- | :--- |
| **1. Frontend (`apps/web/`)** | Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix UI + Sonner) + `vite-plugin-pwa` + Capacitor 9 Android | Shares Phase 1 schedule, Tarhiim, location, and 10k Hadith core modules, adds Radix accessibility (`Dialog`, `Sheet`, `Accordion`, `Tabs`, `Slider`, `Switch`, `AlertDialog`), native Android `SystemBars` (`insetsHandling: 'native'`), and custom Tadzkira adaptive launcher icons. |
| **2. Backend (`apps/api/`)** | Rust + Axum 0.8 + Tokio + Tower-HTTP | Low-memory (~15–30 MB RSS) async HTTP server serving `/api/v1/*` with strict CORS, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY` headers. |
| **3. Database & Query Layer** | PostgreSQL 17 + SQLx 0.8 | Stores `11` relational tables (`migrations/0001_init.sql`), Indonesian GIN full-text search on `6,236` Ayahs, `JSONB` UTF-16 `tajweed_spans`, and triggers enforcing `authority_code = 'PP_SURYALAYA'`. |
| **4. Backend API Layer** | REST JSON + `utoipa` OpenAPI 3.1 | Versioned HTTP endpoints (`/api/v1/quran/*`, `/api/v1/duas`, `/api/v1/tqn/*`, `/api/v1/maulid/sections`, `/api/v1/sunnah-prayers`, `/api/v1/admin/*`) with optional `/api/v1/openapi.json` gated by `ENABLE_OPENAPI_SPEC`. |
| **5. Frontend-Backend Integration** | TanStack Query v5 + `openapi-typescript` + `IndexedDB` + Zod | Compile-time typed OpenAPI client (`src/api/schema.d.ts`), `credentials: 'include'` session transport, offline `IndexedDB` fallback cache, and client validation. |
| **6. Testing & Verification** | Vitest + Cargo Clippy/Test + `agent-browser` + `k6` + Security Audit | Automated Vitest suites (`apps/web` & `apps/browser-extension`), Rust offline security/OpenAPI and live PostgreSQL tests, `deploy/tests/k6-read-load.js`, and `deploy/tests/security-and-load-audit.mjs`. |
| **7. Deploy & Hosting** | Docker Compose (`deploy/`) + GitHub Actions CI & APK | Production multi-stage Rust (`apps/api/Dockerfile`) and Nginx PWA (`apps/web/Dockerfile`) containers with host-loopback homeserver support (`docker-compose.homeserver.yml`) plus automated Android APK assembly. |

---

## 3. Phase 1 Core Shared vs. Phase 2 Extensions

### Preserved Parity with `apps/browser-extension/`
- Offline 514 Indonesian regency/city Haversine dataset + MyQuran (`KEMENAG_ONLINE`) schedule sync with `adhan` Kemenag RI (`OFFLINE_ADHAN`) fallback and deterministic WIB/WITA/WIT `Intl.DateTimeFormat` formatting.
- Deterministic Tarhiim & Adzan rules (`Subuh` 10m locked -> `Adzan Subuh`; `Dzuhur`/`Ashar`/`Maghrib` 5–10m -> `Adzan Reguler`; `Isya` OFF -> `Adzan Reguler`; automatic `Doa Setelah Adzan`).
- Bundled Kemenag RI **LPMQ Isep Misbah** Arabic font, 10,000-narration Shahih Hadith 5-minute rotator + detail modal, and 4-slot hybrid audio engine.

### Added in Phase 2 (`apps/web/`, `apps/api/`, & Android Wrapper)
- **Complete 6-Module Worship Navigation (`AppShell.tsx`):** Responsive layout using 1-word mobile bottom tabs (`Jadwal`, `Al-Qur'an`, `Doa`, `TQN`, `Ibadahku`) plus top bar theme toggle and **Settings** access.
- **Digital Al-Qur'an Tajweed (`QuranPage.tsx`):** Full 114-Surah index, PostgreSQL Indonesian full-text Ayah search, color-coded UTF-16 `TajweedText` rendering with accessible `Sheet` legend drawer, and local bookmarks.
- **Amaliah TQN PP Suryalaya (`TqnAmaliahPage.tsx`):** Guided *Dzikir Harian*, *Khataman*, and *Manaqib* tabs with mandatory **Pondok Pesantren Suryalaya** badge and interactive Tasbih counter (step selector, undo, local persistence).
- **Doa Harian, Maulid & Sholat Sunnah (`DoaMaulidPage.tsx`, `IbadahkuPage.tsx`):** Categorized `108` Doa Harian, Maulid Nabi S.A.W. sections, Sholat Sunnah (*Abah Anom*) guides, and local Daily Worship Log with JSON backup/restore confirmation (`AlertDialog`).
- **Single-Admin CMS (`#/admin`, `AdminPage.tsx`):** Hash-routed (`hashchange` listener) Argon2id + `HttpOnly` session CMS for official reference source verification, rich content CRUD, and immutable audit revision inspection (`content_revisions`).
- **Capacitor 9 Android Bridge (`nativeBridge.ts`, `MainActivity.java`):** `EdgeToEdge` activity paired with `SystemBars` native insets, dynamic light/dark system bar sync, and `@capacitor/local-notifications` prayer reminder scheduling.
