# GEMINI.md — Tadzkira

> Concise engineering contract for AI coding agents. Load documents from the *On-Demand Knowledge Index* **only** when required for the active task to preserve context budget.

## 1. Project Summary & Tech Stack
- **Application:** Tadzkira — personal worship reminder ecosystem. **Phase 1** focuses on a Chrome & Edge browser extension (daily prayer schedules, Sholawat Tarhiim, Adzan); **Phase 2** focuses on an Android mobile `.apk` (Al-Qur'an Tajweed, daily *Doa*, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., and Sholat Sunnah guided by *Abah Anom*).
- **Phase 1 Stack (`apps/browser-extension/`):** TypeScript, React, Tailwind CSS v4, Vite (Manifest V3 multi-entry build), `adhan` (offline Kemenag RI calculation used only as a fallback), online schedule sync via MyQuran (`api.myquran.com`, data sourced from Bimas Islam Kemenag RI), `navigator.geolocation`, `chrome.alarms`, `chrome.offscreen`, `chrome.storage.local`, `IndexedDB`, Vitest, ESLint.

## 2. Build, Test & Lint Commands
Run the following commands inside `apps/browser-extension/`:

```bash
# Install dependencies
npm install

# Run continuous watch build for local Load unpacked development
npm run dev

# Run typechecking, linting, unit tests, and production build before marking tasks done
npm run typecheck
npm run lint
npm test
npm run build
```

## 3. Architecture & Manifest V3 Conventions
- **Stateless Service Worker:** Never store mutable state in global variables inside `src/background/`; persist and read all schedules, settings, and playback states via `chrome.storage.local`.
- **Scheduling:** Always use `chrome.alarms` (never `setTimeout` or `setInterval`).
- **Background Audio & Geolocation:** Execute all audio playback and periodic geolocation updates (every 60 minutes) inside a single `chrome.offscreen` document (`src/offscreen/`) using combined `AUDIO_PLAYBACK` and `GEOLOCATION` reasons so location refreshes never interrupt active playback; recalculate schedules and alarms only when coordinates shift by `> 5 km`, communicating with the Service Worker through `chrome.runtime.sendMessage` using `async/await` (avoid `.then()` chains).
- **Deterministic Tarhiim, Adzan & Doa Rules:**
  - **Subuh:** Sholawat Tarhiim locked at `10` minutes before Adzan, followed by dedicated *Adzan Subuh* (*Assholatu khoirum minannaum*), then automatic playback of *Doa Setelah Adzan*.
  - **Dzuhur, Ashar, Maghrib:** Sholawat Tarhiim configurable `5–10` minutes before Adzan, followed by *Adzan Reguler*, then automatic playback of *Doa Setelah Adzan*.
  - **Isya:** No Sholawat Tarhiim, directly *Adzan Reguler*, then automatic playback of *Doa Setelah Adzan*.
- **Prayer Schedule Source (Online-First MyQuran with Kemenag RI Data):** Always sync the daily 5-time schedule online from MyQuran, a third-party API that republishes Bimas Islam Kemenag RI data and can differ from the current official SIHAT Kemenag RI figures by a few minutes in some regions (`https://api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{YYYY-MM-DD}`), where `kemenagCityId` is resolved offline from device coordinates against the bundled 514 Indonesian regency/city dataset. Sync on popup open, browser startup, install, midnight refresh, and every 60-minute alarm. Fall back to local `adhan` Kemenag RI calculation (`OFFLINE_ADHAN`) only when the network request fails or times out without a valid same-day online cache, or when the device is more than `150 km` from any Indonesian city (no `kemenagCityId`).
- **Minimalist Phase 1 UI:** Popup displays automatic device location (nearest regency/city label matched offline from a local 514 Indonesian regency/city dataset, with fallback to last saved coordinates or Jakarta plus a warning banner and **Coba lagi** button), 5 daily prayer times, live countdown + prayer cycle progress rail, rotating 5-minute Shahih Hadith card that shows only a concise summary of the hadith with a single **Tampilkan semua** button opening a modal with LPMQ Arabic, Latin, and the full Indonesian **Terjemahan**, quick audio controls, 1-tap mute, and *Doa Setelah Adzan*. Zero desktop notifications (`chrome.notifications`) and zero numeric toolbar badges (`chrome.action.setBadgeText`).
- **Minimal Permissions:** Restrict manifest permissions strictly to `alarms`, `storage`, `offscreen`, and `geolocation`, with a single `host_permissions` entry `https://api.myquran.com/*` for the Kemenag RI schedule sync.

## 4. Guardrails ("Do Not Do This")
- **Absolute TQN PP Suryalaya Source Authority:** For all *Amaliah TQN PP Suryalaya* and *Abah Anom* materials (Phase 2), source **ONLY** from official **Pondok Pesantren Suryalaya** references. Do not mix external or unverified sources.
- Do not build features outside Phase 1 scope defined in `docs/PRD.md` (strictly enforce the **Non-Goals** section).
- Do not alter the tech stack, primary libraries, or monorepo structure without explicit user approval.
- Do not hardcode API keys, credentials, or account data; never modify account schemas, user data, or authentication flows without explicit user approval.
- Do not create `AGENTS.md` or `CLAUDE.md` — keep `GEMINI.md` as the sole root AI contract.
- Do not read all `docs/` files upfront; load only the documents needed for the active task.

## 5. On-Demand Knowledge Index
- `docs/README.md` — Master documentation hub, reading order, and governance registry.
- `docs/PRD.md` — Product vision, 3-phase roadmap, acceptance criteria, Non-Goals, and milestones.
- `docs/ERD.md` — Phase 1 browser-local storage schema (`chrome.storage.local` + `IndexedDB`) and Phase 2 conceptual ERD.
- `docs/feature-map.md` — Visual 3-element traceability map across Feature Modules, Data Entities, and Integrations.
- `docs/architecture.md` — Manifest V3 runtime architecture, Service Worker/Offscreen audio flows, and permissions matrix.
- `docs/prompt-guide.md` — Phased engineering prompts and Phase 2 kickoff guide.
- `apps/browser-extension/README.md` — Phase 1 extension package layout, scripts, and Chrome/Edge loading instructions.
- `apps/mobile/README.md` — Phase 2 mobile `.apk` scope summary and entry gate.

## 6. Active Agent Skills
Load these skills on demand according to the active task:
- `chrome-extensions` — When editing `manifest.json`, Service Worker, Offscreen Document, and MV3 messaging.
- `frontend-tailwind` — When building or styling `src/popup/` and `src/options/`.
- `clean-code` & `security-basics` — When writing `src/core/` logic, validating HTTPS stream URLs, and managing local persistence.
- `unit-testing` — When writing deterministic unit tests for offline schedules, geolocation distance/label matching, Hadith extraction, and Tarhiim rules.
- `local-prd-kanban` — When breaking down `docs/PRD.md` into `.kanban/` boards before implementation.
- `bikinpakeai`, `bikinpakeai-workflow`, `bikinpakeai-kanban`, `bikinpakeai-automation` — When syncing project context and executing Kanban tasks via BikinPakeAI CLI.
