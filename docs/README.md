# Tadzkira Documentation Hub

> Central Product Management, Architecture, Data Governance, and Onboarding Index for the **Tadzkira** worship reminder ecosystem.

**Document Control**
- **Owner:** Delva Gestio
- **Maintained By:** Senior Product Management & Engineering
- **Current Release Focus:** Phase 1 Automated Complete (`M6b` Manual QA Pending) & Phase 2 Fullstack Web PWA / Rust API / Capacitor Android Complete (`27/27` Tasks)
- **Last Updated:** 2026-12-10

---

## 1. Purpose & Audience

This directory houses the living product specifications and architectural blueprints for **Tadzkira**. Every file stays synchronized with `apps/browser-extension/`, `apps/web/`, `apps/api/`, `deploy/`, and `.studio/` so engineers, reviewers, and AI coding agents operate from one verified source of truth.

| Reader Role | Primary Focus | Recommended Starting Points |
| :--- | :--- | :--- |
| **Product Manager / Stakeholder** | Scope boundaries, acceptance criteria, Non-Goals, and Kanban progress | [.studio/board.html](../.studio/board.html) -> [PRD.md](./PRD.md) -> [.studio/FLOW.md](../.studio/FLOW.md) |
| **Extension Engineer (Phase 1)** | MV3 runtime design, storage schemas, permissions, and local build gates | [architecture.md](./architecture.md) -> [ERD.md](./ERD.md) -> [apps/browser-extension/README.md](../apps/browser-extension/README.md) |
| **Fullstack & APK Engineer (Phase 2)** | Web PWA (`apps/web/`), Rust Axum API (`apps/api/`), Homeserver Docker (`deploy/`), Capacitor `.apk` | [apps/web/README.md](../apps/web/README.md) -> [apps/api/README.md](../apps/api/README.md) -> [deploy/README.md](../deploy/README.md) |
| **AI Coding Agent** | Guardrails, verification contract, and stage-by-stage execution prompts | [GEMINI.md](../GEMINI.md) -> [prompt-guide.md](./prompt-guide.md) |

---

## 2. Document Registry

| Document | Scope | Phase | Status | Last Updated |
| :--- | :--- | :--- | :--- | :--- |
| [README.md](../README.md) | Repository overview, quickstart, and verification status | Phase 1 & 2 | Current | 2026-12-10 |
| [docs/README.md](./README.md) | Master documentation hub, reading order, and governance policies | All Phases | Current | 2026-12-10 |
| [docs/PRD.md](./PRD.md) | Product vision, Phase 1 acceptance criteria, Phase 2 summary, Non-Goals | Phase 1–3 | Phase 1 Auto Pass / Phase 2 Built | 2026-12-09 |
| [.studio/PRD.md](../.studio/PRD.md) | Granular Fullstack Studio PRD (6 modules, 7-layer stack, OpenAPI, Capacitor, Homeserver) | Phase 2 | Implemented | 2026-12-09 |
| [.studio/FLOW.md](../.studio/FLOW.md) | Left-to-right system, daily worship, and admin governance flows | Phase 2 | Current | 2026-12-10 |
| [.studio/ERD.md](../.studio/ERD.md) | Annotated 11-table PostgreSQL 17 ERD | Phase 2 | Implemented & Migrated | 2026-12-10 |
| [.studio/BOARD.md](../.studio/BOARD.md) | Atomic Kanban board & `.studio/board.html` visual tracker | Phase 2 | Complete (`27/27` tasks) | 2026-12-10 |
| [docs/architecture.md](./architecture.md) | Part A: MV3 architecture; Part B: Web PWA, Rust Axum, Capacitor `.apk`, & Homeserver Docker | Phase 1 & 2 | Current | 2026-12-09 |
| [docs/ERD.md](./ERD.md) | Part A: MV3 local storage; Part B: Phase 2 PostgreSQL + Device `IndexedDB` schemas | Phase 1 & 2 | Current | 2026-12-09 |
| [docs/feature-map.md](./feature-map.md) | 3-element traceability across Feature Modules, Data Entities, and Integrations | Phase 1 & 2 | Current | 2026-12-09 |
| [docs/prompt-guide.md](./prompt-guide.md) | Phase 1 reference playbook & Phase 2 Fullstack Studio stage prompts | Phase 1 & 2 | Current | 2026-12-09 |
| [apps/browser-extension/README.md](../apps/browser-extension/README.md) | Extension package layout, audio placeholder notice, and Chrome/Edge loading guide | Phase 1 | Current | 2026-12-08 |
| [apps/web/README.md](../apps/web/README.md) | Web PWA, TanStack Query + OpenAPI integration, and Capacitor sync commands | Phase 2 | Current | 2026-12-10 |
| [apps/api/README.md](../apps/api/README.md) | Rust Axum REST API, PostgreSQL seeder, and security checks | Phase 2 | Current | 2026-12-10 |
| [apps/mobile/README.md](../apps/mobile/README.md) | Capacitor Android `.apk` wrapper architecture & PP Suryalaya mandate | Phase 2 | Ready for APK Build | 2026-12-10 |
| [deploy/README.md](../deploy/README.md) | Linux homeserver Docker Compose & reverse proxy guide | Phase 2 | Current | 2026-12-10 |
| [GEMINI.md](../GEMINI.md) | Root AI coding contract, verification gates, and project guardrails | All Phases | Active | 2026-12-10 |

---

## 3. Product & Documentation Governance Principles

1. **Sequential SDLC & Fullstack Studio Gates:** Execute atomic tasks in `prototype -> frontend -> backend -> integration -> testing -> deploy` order.
2. **Code-to-Docs Parity:** Keep automated CLI verification status (`41/41` Phase 1 Vitest tests, `18/18` Web Vitest tests, `7` offline + `1` live Rust API tests, `agent-browser` E2E, `k6`) strictly separated from pending manual Chrome/Edge QA (`M6b`).
3. **Zero Public User Accounts (Phase 1 & 2):** End users never sign in; only a single env-bootstrapped admin account manages verified server content.
4. **Non-Negotiable Content Source Authority (Phase 2):** All Amaliah TQN PP Suryalaya content (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and *Sholat Sunnah* instructions guided by **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)** **MUST** originate strictly from official **Pondok Pesantren Suryalaya** publications (`authority_code = 'PP_SURYALAYA'`).
