# Tadzkira Documentation Hub

> Central Product Management, Architecture, Data Governance, and Onboarding Index for the **Tadzkira** worship reminder ecosystem.

**Document Control**
- **Owner:** Delva Gestio
- **Maintained By:** Senior Product Management & Engineering
- **Current Release Focus:** Phase 1 — Chrome & Edge Manifest V3 Browser Extension
- **Last Updated:** 2026-12-08

---

## 1. Purpose & Audience

This directory houses the living product specifications and architectural blueprints for **Tadzkira**. Every file is kept synchronized with the actual codebase in `apps/browser-extension/` so that engineers, product reviewers, and AI coding agents operate from one verified source of truth.

| Reader Role | Primary Focus | Recommended Starting Points |
| :--- | :--- | :--- |
| **Product Manager / Stakeholder** | Scope boundaries, acceptance criteria, Non-Goals, and release readiness | [PRD.md](./PRD.md) -> [feature-map.md](./feature-map.md) |
| **Fullstack / Extension Engineer** | MV3 runtime design, storage schemas, permissions, and local build gates | [architecture.md](./architecture.md) -> [ERD.md](./ERD.md) -> [apps/browser-extension/README.md](../apps/browser-extension/README.md) |
| **Mobile & Phase 2 Planner** | Entry criteria, relational schema draft, and content governance rules | [apps/mobile/README.md](../apps/mobile/README.md) -> [ERD.md](./ERD.md) |
| **AI Coding Agent** | Guardrails, verification contract, and phased build instructions | [GEMINI.md](../GEMINI.md) -> [prompt-guide.md](./prompt-guide.md) |

---

## 2. Document Registry

| Document | Scope | Phase | Status | Last Updated |
| :--- | :--- | :--- | :--- | :--- |
| [README.md](../README.md) | Repository engineering overview, quickstart, and architecture summary | Phase 1 & 2 | Current | 2026-12-08 |
| [docs/README.md](./README.md) | Master documentation hub, reading order, and governance policies | All Phases | Current | 2026-12-08 |
| [docs/PRD.md](./PRD.md) | Product vision, functional specs, acceptance criteria, Non-Goals, risks, and milestones | Phase 1–3 | Phase 1 Core Complete (Manual Browser QA Pending) | 2026-12-08 |
| [docs/architecture.md](./architecture.md) | Manifest V3 Service Worker + Offscreen Audio architecture and permission matrix | Phase 1 | Current (Synced with Codebase) | 2026-12-08 |
| [docs/ERD.md](./ERD.md) | Phase 1 browser-local schemas (`chrome.storage.local` + `IndexedDB`) & Phase 2 conceptual ERD | Phase 1 & 2 | Current (Synced with Codebase) | 2026-12-08 |
| [docs/feature-map.md](./feature-map.md) | 3-element traceability across Feature Modules, Data Entities, and Integrations | Phase 1 | Current (Synced with Codebase) | 2026-12-08 |
| [docs/prompt-guide.md](./prompt-guide.md) | Reproducible Phase 1 vibe-coding steps and Phase 2 handoff prompt | Phase 1 & 2 | Phase 1 Complete / Phase 2 Upcoming | 2026-12-08 |
| [apps/browser-extension/README.md](../apps/browser-extension/README.md) | Package layout, audio placeholder notice, scripts, and Chrome/Edge loading guide | Phase 1 | Current | 2026-12-08 |
| [apps/mobile/README.md](../apps/mobile/README.md) | Phase 2 Android `.apk` product brief and entry gate criteria | Phase 2 | Planned (Gated on Phase 1 QA) | 2026-12-08 |
| [GEMINI.md](../GEMINI.md) | Root AI coding contract, verification gates, and project guardrails | All Phases | Active | 2026-12-08 |

---

## 3. Recommended Reading Order

### For Phase 1 Review or Engineering Onboarding
1. Read [README.md](../README.md) for the high-level system overview and local setup commands.
2. Read [docs/PRD.md](./PRD.md) to understand user problems, deterministic Tarhiim/Adzan rules, and explicit Non-Goals.
3. Review [docs/feature-map.md](./feature-map.md) and [docs/ERD.md](./ERD.md) (Part A) to trace features to browser storage entities.
4. Review [docs/architecture.md](./architecture.md) and [apps/browser-extension/README.md](../apps/browser-extension/README.md) before modifying runtime or UI code.

### For Phase 2 Mobile Kickoff
1. Confirm Phase 1 Milestone `M6` live Chrome & Edge manual QA checklist in [docs/PRD.md](./PRD.md) is signed off.
2. Review [apps/mobile/README.md](../apps/mobile/README.md) and [docs/ERD.md](./ERD.md) (Part B).
3. Follow Step 6 in [docs/prompt-guide.md](./prompt-guide.md) alongside user confirmation before designing any user authentication or database migrations.

---

## 4. Product & Documentation Governance Principles

1. **Sequential SDLC Phase Gates:** Phase 2 mobile implementation remains locked until Phase 1 browser extension manual QA is verified end-to-end in Google Chrome and Microsoft Edge.
2. **Non-Goals Discipline:** Phase 1 intentionally excludes desktop push notifications (`chrome.notifications`), toolbar icon numeric badges (`chrome.action.setBadgeText`), accounts/backends, and host-page script injection to keep the extension calm, private, and store-ready.
3. **Code-to-Docs Parity:** No document may cite unimplemented file paths, formats, or verification results as complete. Automated CLI checks (`typecheck`, `lint`, `test`, `build`) are tracked separately from live manual browser QA.
4. **Non-Negotiable Content Source Authority (Phase 2):** All Amaliah TQN PP Suryalaya content (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and *Sholat Sunnah* instructions guided by **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)** **MUST** originate strictly from official **Pondok Pesantren Suryalaya** publications.
