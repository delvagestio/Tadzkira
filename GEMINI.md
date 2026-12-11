# GEMINI.md — Tadzkira

> Sole root AI engineering contract for **Tadzkira**. Load detailed documents from the *On-Demand Knowledge Index* only when required for the active task to preserve context budget.

## 1. Project Summary & Tech Stack
- **Phase 1 (`apps/browser-extension/` — Existing):** Chrome & Edge Manifest V3 worship reminder extension (TypeScript, React 19, Tailwind CSS v4, Vite, online-first MyQuran Kemenag RI sync + offline `adhan` fallback, 514 Indonesian city Haversine matching, deterministic Tarhiim/Adzan/Doa rules, Offscreen audio/geolocation, `chrome.storage.local`, `IndexedDB`, 10k Shahih Hadith + LPMQ Isep Misbah font).
- **Phase 2 (`apps/web/`, `apps/api/`, `deploy/` — Implemented & Verified):** Browser-based fullstack Web PWA wrapped into an Android `.apk` via Capacitor + GitHub Actions, delivering all 6 modules together (Prayer/Adzan/Hadith, Digital Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah *Abah Anom*) plus a local Daily Worship Log and single-admin CMS.
  - **Frontend (`apps/web/`):** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + `shadcn/ui` (Radix UI + Sonner) + `vite-plugin-pwa` + TanStack Query + `openapi-typescript` + `IndexedDB` (`tadzkira-web-db`) + Capacitor Android (`apps/web/android/`, native `SystemBars` insets, & `@capacitor/local-notifications`).
  - **Backend (`apps/api/`):** Rust + Axum 0.8 + Tokio + PostgreSQL 17 + SQLx 0.8 + `utoipa` OpenAPI 3.1 + Argon2id single-admin auth (`114` Surahs, `6,236` Ayahs, `108` Doa Harian).
  - **Deploy (`deploy/`):** Self-hosted Linux homeserver Docker Compose (`apps/api/Dockerfile`, `apps/web/Dockerfile`, Nginx proxy) + `.github/workflows/android-apk.yml` + `.github/workflows/ci.yml`.

## 2. Build, Test & Verification Commands
- **Phase 1 (`apps/browser-extension/`):** `npm install`, `npm run typecheck`, `npm run lint`, `npm test` (`41/41` passing), `npm run build`.
- **Fullstack Studio CLI (repo root):** `node "$env:USERPROFILE\.gemini\config\skills\fullstack-studio\scripts\studio.mjs"` (`status`, `validate`, `next`, `prd --outline`, `prd --section <slug>`).
- **Phase 2 (`apps/web/` & `apps/api/`):** `npm run typecheck`, `lint`, `test` (`19/19` passing), `build`, `cap:sync` in `apps/web/`; `cargo clippy --all-targets -- -D warnings`, `cargo test` (`7` offline + `1` live DB integration) in `apps/api/`.

## 3. Architecture & Domain Conventions
- **Phase 1 MV3 Rules (Unchanged):** Stateless Service Worker (`chrome.alarms`, zero global mutable state), single `chrome.offscreen` worker (`AUDIO_PLAYBACK` + `GEOLOCATION`), permissions restricted strictly to `alarms`, `storage`, `offscreen`, `geolocation` + `https://api.myquran.com/*`, zero `chrome.notifications`, zero badge counters.
- **Deterministic Tarhiim & Adzan Parity (Phase 1 & 2):** Subuh Tarhiim locked `10m` -> `adzan_subuh`; Dzuhur/Ashar/Maghrib `5–10m` -> `adzan_regular`; Isya Tarhiim locked OFF -> `adzan_regular`; auto-play `doa_adzan` after Adzan ends.
- **Zero Public Accounts & Single-Admin CMS (Phase 2):** End users never register or sign in; preferences, bookmarks, custom audio, and daily worship logs remain local in `IndexedDB`. Only `/admin` authenticates using env-configured `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH` (Argon2id + `HttpOnly; SameSite=Lax; Secure` cookie in `admin_sessions` + CSRF/Origin guard + rate limiting).
- **Execution Order:** Execute `.studio/tasks.json` atomically in `prototype -> frontend -> backend -> integration -> testing -> deploy` order.

## 4. Guardrails ("Do Not Do This")
- **Absolute TQN PP Suryalaya Source Authority:** All *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Khataman*, *Manaqib*) and *Sholat Sunnah* (*Abah Anom*) records **MUST** originate exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`). Never mix external or unverified sources.
- Do not modify `apps/browser-extension/` during Phase 2 web/API implementation unless explicitly requested.
- Do not add public user registration, alter `admin_accounts`/`admin_sessions` schemas without explicit user approval, or hardcode API keys, passwords, or `.env` secrets.
- Do not run `agent-browser` or start local servers without explicit user permission. After verified code fixes or frontend updates pass local checks (`typecheck`, `lint`, `test`, `build`) and secret guards (never staging `.env`, `.agents/`, or `.impeccable/`), immediately `git commit` and `git push` to GitHub (`origin main`).
- **Auto-Sync Frontend Changes to Stitch (`5610926580528398291`):** On every `apps/web/` UI or design update (however small), update `apps/web/DESIGN.md` and synchronize the Stitch design system and affected screens in project `5610926580528398291` (ignoring the legacy `Tadzkira Web PWA` project) using Stitch MCP.
- Do not create `AGENTS.md` or `CLAUDE.md` — keep `GEMINI.md` as the sole root AI contract.
- Keep all repository `.md` files in professional English; keep user chat in Indonesian ASD-STE100.

## 5. On-Demand Knowledge Index
- `docs/README.md` — Master documentation hub, reading order, and governance registry.
- `.studio/PRD.md`, `.studio/FLOW.md`, `.studio/ERD.md`, `.studio/LESSONS.md`, & `.studio/BOARD.md` — Phase 2 Fullstack Studio artifacts (`27/27` complete).
- `docs/PRD.md`, `docs/ERD.md`, `docs/architecture.md`, `docs/feature-map.md`, `docs/prompt-guide.md`.
- `apps/browser-extension/README.md`, `apps/web/README.md`, `apps/api/README.md`, `apps/mobile/README.md`, & `deploy/README.md`.

## 6. Active Agent Skills
- `fullstack-studio` — Stage-by-stage orchestration (`prototype` -> `frontend` -> `backend` -> `integration` -> `testing` -> `deploy`).
- `chrome-extensions` — Phase 1 MV3 Service Worker & Offscreen maintenance only.
- `frontend-tailwind`, `responsive-design`, `design-taste-frontend`, `stitch-ui-workflow` — `apps/web/` UI & Stitch prototypes.
- `database-sql`, `clean-code`, `security-basics`, `tdd` — `apps/api/` Rust Axum/SQLx, PostgreSQL migrations, and security checks.
