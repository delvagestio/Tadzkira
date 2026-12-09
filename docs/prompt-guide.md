# Phased Build & Transition Playbook — Tadzkira

**Document Control**
- **Version:** 2.0
- **Owner:** Delva Gestio
- **Purpose:** Reproducible AI Engineering Prompts & Fullstack Studio Execution Playbook
- **Last Updated:** 2026-12-09

---

## How to Use This Playbook

- **Part A** preserves the build steps used for **Phase 1 (`apps/browser-extension/`)**.
- **Part B** defines the sequential **Fullstack Studio (6-Stage)** execution guide for **Phase 2 (`apps/web/`, `apps/api/`, `deploy/`, and Capacitor Android `.apk`)**, backed by `.studio/tasks.json` and `.studio/board.html`.

---

## Part A — Phase 1 Reference Playbook (`apps/browser-extension/`)

### Steps 1–4 — MV3 Extension Core, Schedule Engine, Offscreen Audio, & UI (`M1–M5`, `M7`) — *Completed*
- Implemented TypeScript + React 19 + Tailwind CSS v4 Manifest V3 extension with online-first MyQuran sync + `adhan` offline fallback, 514 Indonesian cities Haversine matching, deterministic Tarhiim rules, 4-slot Offscreen audio (`bundled`, `custom_idb`, `stream_https`), LPMQ Isep Misbah *Doa Setelah Adzan*, and 10,000-narration Shahih Hadith summary-first card + modal.

### Step 5 — Automated Verification & Chrome/Edge Manual QA (`M6`) — *Automated 41/41 Passed / Manual QA Pending*
- Automated gates verified (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`).
- Manual `Load unpacked` QA in Google Chrome (`chrome://extensions`) and Microsoft Edge (`edge://extensions`) remains pending owner sign-off.

---

## Part B — Phase 2 Fullstack Studio Playbook (`apps/web/` + `apps/api/` + Android `.apk`)

Execute tasks atomically via `node "$env:USERPROFILE\.gemini\config\skills\fullstack-studio\scripts\studio.mjs" next` in strict `phase -> layer -> feature -> position` order:

### Stage 2A — Frontend Prototype (`layer: "prototype"`)
> "Read `.studio/PRD.md` Section 4 and follow the `design-taste-frontend` / `stitch-ui-workflow` guidelines. Draft `apps/web/DESIGN.md` aligned with Phase 1's warm parchment/emerald LPMQ mushaf tokens, then generate Stitch MCP screen prototypes for the Prayer Dashboard, Al-Qur'an Tajweed Reader, Amaliah TQN PP Suryalaya Hub, Maulid & Sholat Sunnah Reader, Settings/Worship Log, and Admin CMS."

### Stage 2B — Frontend Web PWA with Mock/Local Data (`layer: "frontend"`)
> "Load `frontend-tailwind`, `responsive-design`, and `clean-code`. Scaffold `apps/web/` with Vite, React 19, TypeScript, Tailwind CSS v4, `vite-plugin-pwa`, bundled `LPMQ-Isep-Misbah.woff2`, and `IndexedDB` (`tadzkira-web-db`). Build all 6 worship views, local Worship Log, and `/admin` UI against typed mock datasets first without touching `apps/browser-extension/`."

### Stage 3 — Rust Backend & PostgreSQL (`layer: "backend"`)
> "Verify/install the Rust toolchain (`rustup`, `rustc`, `cargo`) and local PostgreSQL Docker runtime first. Scaffold `apps/api/` with Rust + Axum + SQLx + `utoipa` OpenAPI 3.1 + Argon2id (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`). Implement SQLx migrations enforcing `authority_code = 'PP_SURYALAYA'` on TQN and Sunnah Prayer guides, seed verified Al-Qur'an Tajweed and Doa Harian datasets, and expose versioned REST endpoints."

### Stage 4 — Integration & Mock Removal (`layer: "integration"`)
> "Generate `apps/web/` TypeScript API types via `openapi-typescript` from the Rust `utoipa` spec. Wire TanStack Query + `IndexedDB` offline caching to live `/api/v1/...` endpoints and `/api/v1/admin/*` cookie auth, then delete all Phase 2 mock data fixtures."

### Stage 5 — Testing & Security Audit (`layer: "testing"`)
> "Run `vitest` (`apps/web/`) and `cargo test` (`apps/api/`). Request explicit user permission before running `agent-browser` E2E verification, then execute `k6` load benchmarks and the pre-release admin security audit (Argon2id, `HttpOnly`/`SameSite=Lax`/`Secure` cookies, CSRF/Origin checks, rate limits)."

### Stage 6 — Homeserver Docker Deploy & GitHub Actions Android `.apk` (`layer: "deploy"`)
> "Create `deploy/docker-compose.yml` (`postgres:17`, multi-stage Rust `apps/api`, Nginx `apps/web`), configure Capacitor Android (`apps/web/capacitor.config.ts`) with the native exact-alarm/audio bridge for background Adzan, add `.github/workflows/android-apk.yml`, verify production builds, sync documentation and Supermemory, and confirm with the user before `git push`."
