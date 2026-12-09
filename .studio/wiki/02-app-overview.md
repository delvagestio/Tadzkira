# 02 — Application Architecture & 7-Layer Tech Stack

**Last Updated:** 2026-12-09  
**Scope:** Tadzkira Phase 2 Browser-Based Fullstack Web PWA & Capacitor Android `.apk`

---

## 1. Product Philosophy

**Tadzkira** transitions from a desktop browser extension (Phase 1) into a unified, browser-based fullstack worship application (Phase 2) that runs immediately in any desktop or mobile browser and compiles into a standalone Android `.apk` via **Capacitor** on **GitHub Actions**.

Core architectural principles:
1. **Zero Public User Friction:** Worshipers open the app and immediately view prayer schedules, Al-Qur'an Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi S.A.W.*, and *Sholat Sunnah (Abah Anom)* without creating an account or signing in.
2. **Local-First Personal State:** Prayer location preferences, Tarhiim rules, 1-tap mutes, custom audio uploads, Al-Qur'an bookmarks, tasbih counters, and daily worship checklists stay private on the user's device in `IndexedDB` (`tadzkira-web-db`).
3. **Offline-First Content Caching:** Once fetched from the Rust API, Surahs, Doa Harian, Amaliah guides, Maulid sections, and Sholat Sunnah guides are cached in `IndexedDB` alongside the Service Worker (`vite-plugin-pwa`) so ibadah readings work offline.
4. **Single-Admin Governance:** One verified admin account (bootstrapped from homeserver environment variables, never exposed to public registration) maintains and audits official Pondok Pesantren Suryalaya and Maulid texts.

---

## 2. Locked 7-Layer Tech Stack

| Layer | Choice | Key Purpose & Rationale |
| :--- | :--- | :--- |
| **1. Frontend** | Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + Capacitor Android | Shares domain logic (`tarhiimRules`, `location`, `prayerSchedule`, `hadithShahih`, LPMQ Isep Misbah font) with Phase 1 and compiles cleanly into both a static PWA and an Android `.apk`. |
| **2. Backend** | Rust + Axum + Tokio | Low-memory (~15–30 MB RSS), memory-safe HTTP server ideal for a self-hosted homeserver and fast Arabic/Indonesian search. |
| **3. Database & Query Layer** | PostgreSQL + SQLx | Strict relational foreign keys (`PP_SURYALAYA` source enforcement), JSONB Tajweed span storage, full-text search indexes, and compile-time verified SQL migrations. |
| **4. Backend API Layer** | REST JSON + `utoipa` OpenAPI 3.1 | Clean versioned HTTP endpoints (`/api/v1/...`) with automatically generated OpenAPI specs and interactive documentation for internal verification. |
| **5. Frontend-Backend Integration** | TanStack Query + `IndexedDB` + `openapi-typescript` + Zod | Auto-typed API client derived from Rust OpenAPI output, paired with TanStack Query caching and `IndexedDB` offline snapshots. |
| **6. Testing & QA** | Vitest + `cargo test` + `agent-browser` + `k6` + Admin Security Audit | End-to-end automated verification: unit logic, SQLx/Axum API tests, live UI QA (on explicit user permission), load testing, and admin auth/CSRF/rate-limit checks. |
| **7. Deploy & Hosting** | Homeserver Docker Compose + Custom Domain + GitHub Actions APK Pipeline | Self-hosted `postgres` + `api` + `web` containers behind the owner's TLS reverse proxy, plus automated Capacitor debug/release `.apk` builds on GitHub. |

---

## 3. Phase 1 Logic Reused vs. New Phase 2 Capabilities

### Preserved Directly from `apps/browser-extension/`
- Offline 514 Indonesian regency/city Haversine dataset + MyQuran (`KEMENAG_ONLINE`) schedule sync with `adhan` Kemenag RI (`OFFLINE_ADHAN`) fallback.
- Deterministic Tarhiim & Adzan rules (`Subuh` 10m locked -> `Adzan Subuh`; `Dzuhur`/`Ashar`/`Maghrib` 5–10m -> `Adzan Reguler`; `Isya` OFF -> `Adzan Reguler`; automatic `Doa Setelah Adzan`).
- Bundled Kemenag RI **LPMQ Isep Misbah** Arabic font (`WOFF2`), 10,000-narration Shahih Hadith summary-first reader + modal, and 4-slot hybrid audio preferences (`bundled`, `custom_idb`, `stream_https`).

### Added in Phase 2 (`apps/web/` + `apps/api/` + Android Bridge)
- **All 6 Worship Modules in Initial Release:** Prayer Schedule + Hadith, Al-Qur'an Tajweed (114 Surahs), Doa Harian, Amaliah TQN PP Suryalaya (*Dzikir Harian*, *Khataman*, *Manaqib*), Maulid Nabi S.A.W., and Sholat Sunnah (*Abah Anom*).
- **Local Daily Worship Log (`IndexedDB`):** Private check-ins for 5 daily prayers, Tilawah, Dzikir Harian, Khataman, Manaqib, and Sholat Sunnah.
- **Admin CMS (`/admin`):** Argon2id + `HttpOnly` cookie session gate for inserting, editing, and publishing verified PP Suryalaya and Maulid entries with revision history (`content_revisions`).
- **Capacitor Native Alarm Bridge (Android `.apk`):** Schedules native Android exact/local notifications & audio alarms so Tarhiim and Adzan still fire reliably when the phone screen is locked or the WebView is suspended.
