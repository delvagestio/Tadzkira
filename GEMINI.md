# GEMINI.md — Tadzkira

> Sole root AI engineering contract for **Tadzkira**. Load detailed documents from the *On-Demand Knowledge Index* only when required for the active task to preserve context budget.

## 1. Project Summary & Tech Stack
- **Phase 1 (`apps/browser-extension/` — Existing):** Chrome & Edge Manifest V3 worship reminder extension (TypeScript, React 19, Tailwind CSS v4, Vite, online-first MyQuran Kemenag RI sync + offline `adhan` fallback, 514 Indonesian city Haversine matching, deterministic Tarhiim/Adzan/Doa rules, Offscreen audio/geolocation, `chrome.storage.local`, `IndexedDB`, 10k Shahih Hadith + LPMQ Isep Misbah font).
- **Phase 2 (`apps/web/`, `apps/api/`, `deploy/` — Planned via `.studio/`):** Browser-based fullstack Web PWA wrapped into an Android `.apk` via Capacitor + GitHub Actions, delivering all 6 modules together (Prayer/Adzan/Hadith, Digital Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah *Abah Anom*) plus a local Daily Worship Log and single-admin CMS.
  - **Frontend (`apps/web/`):** Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + TanStack Query + `IndexedDB` (`tadzkira-web-db`) + Capacitor Android (with native exact-alarm/audio bridge).
  - **Backend (`apps/api/`):** Rust + Axum + Tokio + PostgreSQL 17 + SQLx + `utoipa` OpenAPI 3.1 + Argon2id single-admin auth.
  - **Deploy (`deploy/`):** Self-hosted Linux homeserver Docker Compose behind custom HTTPS domain + `.github/workflows/android-apk.yml`.

## 2. Build, Test & Verification Commands
- **Phase 1 (`apps/browser-extension/`):** `npm install`, `npm run typecheck`, `npm run lint`, `npm test` (`41/41` passing), `npm run build`.
- **Fullstack Studio CLI (repo root):** `node "$env:USERPROFILE\.gemini\config\skills\fullstack-studio\scripts\studio.mjs"` (`status`, `validate`, `next`, `prd --outline`, `prd --section <slug>`).
- **Phase 2 (`apps/web/` & `apps/api/` once scaffolded):** `npm run typecheck`, `lint`, `test`, `build` in `apps/web/`; `cargo check`, `cargo clippy`, `cargo test` in `apps/api/` (requires installing `rustc`/`cargo` in Stage 3).

## 3. Architecture & Domain Conventions
- **Phase 1 MV3 Rules (Unchanged):** Stateless Service Worker (`chrome.alarms`, zero global mutable state), single `chrome.offscreen` worker (`AUDIO_PLAYBACK` + `GEOLOCATION`), permissions restricted strictly to `alarms`, `storage`, `offscreen`, `geolocation` + `https://api.myquran.com/*`, zero `chrome.notifications`, zero badge counters.
- **Deterministic Tarhiim & Adzan Parity (Phase 1 & 2):** Subuh Tarhiim locked `10m` -> `adzan_subuh`; Dzuhur/Ashar/Maghrib `5–10m` -> `adzan_regular`; Isya Tarhiim locked OFF -> `adzan_regular`; auto-play `doa_adzan` after Adzan ends.
- **Zero Public Accounts & Single-Admin CMS (Phase 2):** End users never register or sign in; preferences, bookmarks, custom audio, and daily worship logs remain local in `IndexedDB`. Only `/admin` authenticates using env-configured `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH` (Argon2id + `HttpOnly; SameSite=Lax; Secure` cookie in `admin_sessions` + CSRF/Origin guard + rate limiting).
- **Execution Order:** Execute `.studio/tasks.json` atomically in `prototype -> frontend -> backend -> integration -> testing -> deploy` order.

## 4. Guardrails ("Do Not Do This")
- **Absolute TQN PP Suryalaya Source Authority:** All *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Khataman*, *Manaqib*) and *Sholat Sunnah* (*Abah Anom*) records **MUST** originate exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`). Never mix external or unverified sources.
- Do not modify `apps/browser-extension/` during Phase 2 web/API implementation unless explicitly requested.
- Do not add public user registration, alter `admin_accounts`/`admin_sessions` schemas without explicit user approval, or hardcode API keys, passwords, or `.env` secrets.
- Do not run `agent-browser`, start local servers, or `git push` without explicit user permission.
- Do not create `AGENTS.md` or `CLAUDE.md` — keep `GEMINI.md` as the sole root AI contract.
- Keep all repository `.md` files in professional English; keep user chat in Indonesian ASD-STE100.

## 5. On-Demand Knowledge Index
- `docs/README.md` — Master documentation hub, reading order, and governance registry.
- `.studio/PRD.md` & `.studio/BOARD.md` — Phase 2 Fullstack Studio PRD & atomic Kanban board (`node $STUDIO prd --outline`).
- `.studio/wiki/` — `01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`.
- `docs/PRD.md`, `docs/ERD.md`, `docs/architecture.md`, `docs/feature-map.md`, `docs/prompt-guide.md`.
- `apps/browser-extension/README.md` & `apps/mobile/README.md`.

## 6. Active Agent Skills
- `fullstack-studio` — Stage-by-stage orchestration (`prototype` -> `frontend` -> `backend` -> `integration` -> `testing` -> `deploy`).
- `chrome-extensions` — Phase 1 MV3 Service Worker & Offscreen maintenance only.
- `frontend-tailwind`, `responsive-design`, `design-taste-frontend`, `stitch-ui-workflow` — `apps/web/` UI & Stitch prototypes.
- `database-sql`, `clean-code`, `security-basics`, `tdd` — `apps/api/` Rust Axum/SQLx, PostgreSQL migrations, and security checks.
