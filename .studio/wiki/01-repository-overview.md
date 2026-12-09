# 01 — Repository Overview

**Last Updated:** 2026-12-09  
**Status:** Stage 1 Planning (Fullstack Studio)  

---

## 1. Monorepo Architecture

**Tadzkira** is organized as a phased monorepo combining an implemented **Phase 1 Browser Extension** and a planned **Phase 2 Browser-Based Fullstack Web PWA + Capacitor Android `.apk`** ecosystem:

```text
Tadzkira/
├── apps/
│   ├── browser-extension/      # Phase 1 (Existing): Chrome & Edge Manifest V3 extension
│   ├── web/                    # Phase 2 (Planned): React 19 + Vite + Tailwind v4 PWA + Capacitor Android wrapper
│   ├── api/                    # Phase 2 (Planned): Rust + Axum + SQLx + utoipa OpenAPI backend
│   └── mobile/                 # Phase 2 specification & Android wrapper governance notes
├── deploy/                     # Phase 2 (Planned): Linux homeserver Docker Compose & Nginx/TLS config
├── docs/                       # Product, Architecture, ERD, Feature Map, & Prompt Playbook
├── .studio/                    # Fullstack Studio PRD, Wiki, Summaries, & Atomic Kanban Board
├── .agents/skills/             # Project-local agent skill guides
├── .kanban/                    # Legacy Phase 1 extension Kanban records (preserved)
├── .gitignore                  # Ignores node_modules, dist, .env*, target/, *.apk, *.keystore
├── GEMINI.md                   # Sole root AI engineering contract (no AGENTS.md or CLAUDE.md)
└── README.md                   # Top-level repository documentation
```

---

## 2. Existing Phase 1 Package (`apps/browser-extension/`)

- **Runtime:** Chromium Manifest V3 (`alarms`, `storage`, `offscreen`, `geolocation`, `https://api.myquran.com/*`).
- **Core Capabilities:** Online-first MyQuran (Bimas Islam Kemenag RI data) prayer schedule resolved via an offline 514 Indonesian regency/city Haversine table, offline `adhan` Kemenag RI fallback, deterministic Tarhiim rules (`Subuh` locked `10m` -> `Adzan Subuh`; `Dzuhur`/`Ashar`/`Maghrib` `5–10m` -> `Adzan Reguler`; `Isya` locked OFF -> `Adzan Reguler`; automatic `Doa Setelah Adzan`), 4-slot hybrid audio engine (`bundled`, `custom_idb`, `stream_https`), LPMQ Isep Misbah mushaf typography, and a 10,000-narration offline Shahih Hadith corpus (`public/data/`).
- **Verified Automated Gates (`2026-12-09`):** `npm test` inside `apps/browser-extension/` executes 5 Vitest suites with **41/41 passing tests**. Live manual `Load unpacked` browser QA (`M6b`) remains pending sign-off.
- **Governance Rule:** Stage 1–6 Phase 2 work must NOT alter Phase 1 code inside `apps/browser-extension/` unless explicitly requested.

---

## 3. Planned Phase 2 Fullstack Packages (`apps/web/`, `apps/api/`, `deploy/`)

| Package | Stack | Responsibility |
| :--- | :--- | :--- |
| `apps/web/` | Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + TanStack Query + IndexedDB (`tadzkira-web-db`) + Capacitor Android | Browser-first responsive worship PWA usable offline on desktop/mobile browsers, packaged into Android `.apk` via GitHub Actions with a native background alarm/audio bridge. |
| `apps/api/` | Rust + Axum + Tokio + SQLx (`PostgreSQL`) + `utoipa` OpenAPI + `argon2` | Serves verified Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., and Sholat Sunnah Abah Anom over REST JSON, plus single-admin CMS endpoints. |
| `deploy/` | Docker Compose (`postgres:17`, multi-stage `apps/api`, `nginx` static `apps/web`) | Self-hosted Linux homeserver deployment behind the owner's custom HTTPS reverse proxy and domain. |

---

## 4. Environment & Toolchain Prerequisites

- **Verified Installed:** Node.js / npm (validated via `apps/browser-extension` Vitest run).
- **Missing on Current Windows Host (`2026-12-09` check):** `rustc` and `cargo` are **not yet installed** on this workstation (`RUST_NOT_INSTALLED`). Installing the official Rust toolchain (`rustup`) and local PostgreSQL Docker runtime is tracked explicitly as the first Stage 3 Backend prerequisite task in `.studio/tasks.json`.

---

## 5. Non-Negotiable Repository Governance

1. **Single Root Contract:** `GEMINI.md` is the sole root contract; never create `AGENTS.md` or `CLAUDE.md`.
2. **PP Suryalaya Source Authority:** All *Amaliah TQN PP Suryalaya* and *Sholat Sunnah* (*Abah Anom*) texts must come strictly from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`).
3. **Zero Public Accounts:** End users remain 100% anonymous and local-first; only a single homeserver-configured admin account manages official content verification.
4. **English Repository Docs:** All `.md` files in the repository are written in professional English, while interactive chat remains in Indonesian ASD-STE100.
