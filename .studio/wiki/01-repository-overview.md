# 01 — Repository Overview

**Last Updated:** 2026-12-11  
**Status:** Phase 1 & Phase 2 Implemented and Verified (`27/27` Fullstack Studio tasks complete)

---

## 1. Monorepo Architecture

**Tadzkira** is a phased monorepo uniting an implemented **Phase 1 Browser Extension** and an implemented **Phase 2 Browser-Based Fullstack Web PWA + Capacitor 9 Android `.apk`** ecosystem:

```text
Tadzkira/
├── .github/workflows/          # Automated CI checks (ci.yml) & Android APK builds (android-apk.yml)
├── .stitch/                    # 7 Stitch MCP UI prototype HTML exports, prompts & metadata
├── .studio/                    # Fullstack Studio artifacts (PRD, TechStack, ERD, Wiki, Roadmap, Board)
├── .agents/skills/             # Project-local agent skill guides
├── apps/
│   ├── api/                    # Phase 2: Rust + Axum 0.8 + SQLx 0.8 + PostgreSQL 17 + utoipa OpenAPI 3.1
│   ├── browser-extension/      # Phase 1: Chrome & Edge Manifest V3 extension
│   ├── mobile/                 # Phase 2 mobile specification & PP Suryalaya governance brief
│   └── web/                    # Phase 2: Vite 6 + React 19 + Tailwind v4 PWA + shadcn/ui + Capacitor 9 Android
├── deploy/                     # Phase 2: Homeserver Docker Compose, Nginx & k6/security verification scripts
├── docs/                       # Product, Architecture, ERD, Feature Map, & Prompt Playbook
├── .gitignore                  # Excludes node_modules, dist, .env*, target/, *.apk, *.keystore
├── GEMINI.md                   # Sole root AI engineering contract (no AGENTS.md or CLAUDE.md)
└── README.md                   # Top-level repository documentation
```

---

## 2. Implemented Phase 1 Package (`apps/browser-extension/`)

- **Runtime:** Chromium Manifest V3 (`alarms`, `storage`, `offscreen`, `geolocation`, `https://api.myquran.com/*`).
- **Core Capabilities:** Online-first MyQuran (Bimas Islam Kemenag RI data) prayer schedule resolved via an offline 514 Indonesian regency/city Haversine table, offline `adhan` Kemenag RI fallback, deterministic Tarhiim rules (`Subuh` locked `10m` -> `Adzan Subuh`; `Dzuhur`/`Ashar`/`Maghrib` `5–10m` -> `Adzan Reguler`; `Isya` locked OFF -> `Adzan Reguler`; automatic `Doa Setelah Adzan`), 4-slot hybrid audio engine (`bundled`, `custom_idb`, `stream_https`), LPMQ Isep Misbah mushaf typography, and a 10,000-narration offline Shahih Hadith corpus (`public/data/`).
- **CI & Local Verification:** Automated typecheck, ESLint, Vitest unit suites, and Vite build run via `.github/workflows/ci.yml` with `TZ=Asia/Jakarta`.
- **Governance Rule:** Phase 2 Web/API updates must not alter Phase 1 code inside `apps/browser-extension/` unless explicitly requested.

---

## 3. Implemented Phase 2 Fullstack Packages (`apps/web/`, `apps/api/`, `deploy/`)

| Package | Stack | Responsibility |
| :--- | :--- | :--- |
| `apps/web/` | Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui (Radix UI) + `vite-plugin-pwa` + TanStack Query + IndexedDB (`tadzkira-web-db`) + Capacitor 9 Android | Browser-first responsive worship PWA usable offline across 7 views, wrapped into `id.tadzkira.app` Android `.apk` via GitHub Actions with `SystemBars` native insets and `@capacitor/local-notifications`. |
| `apps/api/` | Rust + Axum 0.8 + Tokio + SQLx 0.8 (`PostgreSQL 17`) + `utoipa` OpenAPI 3.1 + `argon2` | Serves 114 Surahs (`6,236` Ayahs with UTF-16 Tajweed spans), `108` Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah Abah Anom, and single-admin CMS endpoints. |
| `deploy/` | Docker Compose (`docker-compose.yml` & `docker-compose.homeserver.yml`) + `k6` & security audit scripts | Self-hosted Linux homeserver deployment supporting both bridge networking and `network_mode: host` loopback behind a reverse proxy or `cloudflared` tunnel. |

---

## 4. Toolchain & CI Automation

- **Web & Extension Tooling:** Node.js 22 (`ci.yml`) and Node.js 24 (`android-apk.yml` for Capacitor 9 CLI).
- **Backend Tooling:** Stable Rust toolchain (`rustup`, `cargo`, `clippy`) and PostgreSQL 17 (`0001_init.sql` + `migrate_and_seed` binary).
- **Mobile Build Pipeline:** `.github/workflows/android-apk.yml` configures Java 21 (Temurin), pre-installed Android SDK (`platforms;android-37`), runs `npm run typecheck`, `lint`, `test`, `build`, `npx cap sync android`, and compiles `./gradlew assembleDebug` into downloadable `tadzkira-android-debug-apk`.

---

## 5. Non-Negotiable Repository Governance

1. **Single Root Contract:** `GEMINI.md` is the sole root contract; never create `AGENTS.md` or `CLAUDE.md`.
2. **PP Suryalaya Source Authority:** All *Amaliah TQN PP Suryalaya* and *Sholat Sunnah* (*Abah Anom*) texts must come strictly from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`), enforced by PostgreSQL triggers (`trg_tqn_pp_suryalaya`, `trg_sunnah_pp_suryalaya`).
3. **Zero Public Accounts:** End users remain 100% anonymous and local-first; only a single homeserver-configured admin account (`ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH`) manages official content verification.
4. **English Repository Docs:** All `.md` files in the repository are written in professional English, while interactive chat remains in Indonesian ASD-STE100.
