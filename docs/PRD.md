# Product Requirements Document (PRD) — Tadzkira

**Document Control**
- **Version:** 1.1
- **Product Owner:** Delva Gestio
- **Current Phase:** Phase 1 — Chrome & Edge Browser Extension (Manifest V3)
- **Status:** Core Implemented & Automated Checks Passed (`typecheck`, `lint`, `test` 32/32, `build`) | Live Browser Manual QA Pending
- **Last Updated:** 2026-12-08

---

## 1. Executive Summary

### Problem Statement
While working on a laptop or desktop browser, daily prayer times are easily missed without a calm, structured pre-prayer cue (*Sholawat Tarhiim*) and accurate Adzan audio (notably the dedicated *Subuh* phrasing, *Assholatu khoirum minannaum*). Longer term, daily worship routines and **Amaliah TQN PP Suryalaya** practices require a single, trusted personal application whose textual sources remain strictly verified.

### Product Vision
**Tadzkira** is a phased personal worship reminder ecosystem built around reliability, zero clutter, and strict source integrity:
- **Phase 1 (`apps/browser-extension/`):** A 100% local-first **Google Chrome & Microsoft Edge** Manifest V3 extension delivering hybrid 5-time prayer schedules, deterministic Sholawat Tarhiim and Adzan scheduling, automatic *Doa Setelah Adzan* playback, and a calm popup experience.
- **Phase 2 (`apps/mobile/`):** A fullstack **Android `.apk`** application integrating mobile prayer reminders, Digital Al-Qur'an with Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**.

### Target Persona
- **Primary User (Phase 1):** Individual Muslim knowledge worker (Delva Gestio) using **Google Chrome** or **Microsoft Edge** on desktop who prefers audio-first, non-intrusive prayer reminders with zero accounts, zero tracking, and guaranteed offline accuracy across Indonesia.

---

## 2. Strategic 3-Phase Roadmap

| Phase | Product Scope | Entry Gate / Governance | Current Status |
| :--- | :--- | :--- | :--- |
| **Phase 1 (MVP)** | Chrome & Edge MV3 extension: 5-time hybrid schedule, Tarhiim/Adzan rules, 4-slot hybrid audio engine, minimalist popup + Options UI | Strict adherence to Phase 1 Non-Goals below | Core built; automated checks pass; manual browser QA pending |
| **Phase 2** | Android `.apk`: mobile reminders, Digital Al-Qur'an Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*), *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* (*Abah Anom*) | Starts only after Phase 1 browser QA is verified stable. **Absolute Rule:** All TQN PP Suryalaya and Abah Anom materials **MUST** source official Pondok Pesantren Suryalaya references only. | Specification draft in `docs/ERD.md` (Part B) & `apps/mobile/README.md` |
| **Phase 3** | Advanced mobile worship companion enhancements | Unlocked only after Phase 2 production stability | Backlog (unscheduled) |

---

## 3. Success Criteria & Quality Metrics (Phase 1)

| Metric | Target | Verification Method |
| :--- | :--- | :--- |
| **Cross-Browser Parity** | Single MV3 bundle loads cleanly in both Chrome & Edge | Manual `Load unpacked` QA (`M6`) |
| **Offline Schedule Continuity** | 100% prayer calculation availability when MyQuran API is unreachable | Unit tests (`prayerSchedule.test.ts`) + offline QA |
| **Tarhiim Rule Accuracy** | Subuh locked at 10m; Dzuhur/Ashar/Maghrib 5–10m; Isya locked OFF | Unit tests (`tarhiimRules.test.ts`) |
| **Audio Chaining & Anti-Overlap** | Tarhiim stops cleanly before Adzan; `doa_adzan` plays automatically after Adzan ends | Offscreen worker architecture + manual QA |
| **Static & Unit Gate** | Zero TypeScript errors, zero ESLint warnings/errors, 100% test pass rate | `npm run typecheck`, `lint`, `test`, `build` (Passed: 32/32) |

---

## 4. Functional Requirements & Acceptance Criteria (Phase 1)

### Feature 1: Hybrid 5-Time Prayer Schedule & Location Calibration
- **User Flow:** User opens **Options** -> selects one of 9 preset Indonesian cities or searches cities via MyQuran API v2 (plus fallback coordinates and per-prayer minute offsets `-15..+15`) -> Service Worker fetches the daily schedule from MyQuran and caches it in `chrome.storage.local` -> if offline or upstream fails, the `adhan` library automatically computes schedules locally using **Kemenag RI** parameters.
- **Acceptance Criteria:**
  - [x] Displays all 5 daily prayers (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) with Gregorian and Hijri dates.
  - [x] Fetches online schedules via `https://api.myquran.com/*` and caches daily output in `chrome.storage.local` (`tadzkira_daily_schedule`).
  - [x] Falls back seamlessly to local `adhan` Kemenag RI calculation (`OFFLINE_ADHAN`) without blank error screens.
  - [x] Supports per-prayer manual minute calibration from `-15` to `+15` minutes and 9 preset Indonesian cities (`KOTA JAKARTA`, `KOTA BANDUNG`, `KOTA TASIKMALAYA`, `KAB. TASIKMALAYA`, `KOTA SEMARANG`, `KOTA YOGYAKARTA`, `KOTA SURABAYA`, `KOTA MEDAN`, `KOTA MAKASSAR`).

### Feature 2: Deterministic Tarhiim, Adzan & Doa Scheduling
- **User Flow:** On extension install, browser startup, midnight refresh (`tadzkira_daily_refresh`), or settings update, the stateless Service Worker registers `chrome.alarms` -> when an alarm fires (and the prayer is not muted), it ensures the `Offscreen Document` is open and dispatches `PLAY_AUDIO` cleanly in the background.
- **Acceptance Criteria:**
  - [x] **Subuh:** Sholawat Tarhiim locked ON at exactly `10` minutes before Adzan; triggers **Adzan Subuh** (`adzan_subuh` with *Assholatu khoirum minannaum*) at Subuh time.
  - [x] **Dzuhur, Ashar, Maghrib:** Sholawat Tarhiim toggleable ON/OFF with `5–10` minute lead time (default `7` minutes); triggers **Adzan Reguler** (`adzan_regular`).
  - [x] **Isya:** Sholawat Tarhiim permanently disabled (`0` min, `locked: true`); triggers **Adzan Reguler** (`adzan_regular`).
  - [x] Single playback lock stops active Tarhiim or preview audio cleanly before starting Adzan so tracks never overlap.
  - [x] When `adzan_regular` or `adzan_subuh` completes naturally, `offscreen.ts` signals `OFFSCREEN_AUDIO_ENDED` and the Service Worker automatically plays `doa_adzan` (*Doa Setelah Adzan*).
  - [x] Supports 1-tap per-prayer mute (`muteMap`) directly in the popup without clearing alarm definitions.
  - [ ] Live end-to-end background alarm trigger verification across Chrome and Microsoft Edge while the popup is closed.

### Feature 3: Hybrid 4-Slot Audio Engine & Quick Controls
- **User Flow:** In **Options**, user configures each of the 4 slots (`tarhiim`, `adzan_regular`, `adzan_subuh`, `doa_adzan`) to use bundled offline audio, a custom uploaded file, or an HTTPS stream URL, and runs **Test Play** -> during playback, user adjusts global volume or stops audio immediately from the popup or options.
- **Acceptance Criteria:**
  - [x] Ships 4 offline bundled `.wav` reminder tracks in `public/audio/` (`tarhiim.wav`, `adzan-regular.wav`, `adzan-subuh.wav`, `doa-setelah-adzan.wav`).
  - [x] Supports personal file uploads (`.mp3`, `.ogg`, `.wav`, `.webm`, max `15 MB` per slot) validated by `validateCustomAudioFile` and stored in `IndexedDB` (`tadzkira-audio-db`).
  - [x] Validates streaming URLs strictly via `https:` (`validateHttpsAudioUrl`) with automatic local fallback to `bundled` audio if playback fails.
  - [x] Global volume slider (`0–100%`) persists in `UserSettings` and updates active/subsequent playback.
  - [x] **Stop** button in the popup dispatches `STOP_AUDIO` to halt `Offscreen Document` playback immediately.

### Feature 4: Minimalist Popup, 5-Minute Shahih Hadith Banner & Mushaf Doa Setelah Adzan
- **User Flow:** Clicking the Tadzkira toolbar icon opens the `400px` popup showing an animated non-clickable emblem, today's 5 streamlined prayer rows (animated non-clickable phase icons + 1-tap mute toggles), real-time countdown + clean **Prayer Cycle Progress Rail**, a rotating 5-minute **Shahih Hadith** card (`10,000` verified narrations across Imam Bukhari, Imam Muslim, Imam At-Tirmidzi, Imam Abu Dawud, Imam An-Nasa'i, and Imam Ibnu Majah) with a **Tampilkan semua** modal displaying Arabic script, Latin transliteration, and full Indonesian translation, quick audio controls, and a proportional **Doa Setelah Adzan** reader set in official Kemenag RI **LPMQ Isep Misbah** typography.
- **Acceptance Criteria:**
  - [x] Renders lightweight `400px` popup with today's 5 streamlined prayer rows, live countdown, clean Prayer Cycle Progress Rail, and animated non-clickable brand & phase icons.
  - [x] Rotates verified Shahih Hadiths every 5 minutes offline from `public/data/hadith-shahih.json` (`10,000` narrations) and opens a full **Tampilkan semua** dialog lazily loading sharded Arabic + Indonesian records with deterministic Latin transliteration.
  - [x] Displays active audio playback state (`AudioPlaybackState`) with 1-click stop and quick test triggers for Tarhiim / Adzan / Doa.
  - [x] Renders **Doa Setelah Adzan** inside a clean proportional header and warm mushaf card styled with the local Kemenag RI `LPMQ-Isep-Misbah.woff2` font (Arabic script, Latin transliteration, Indonesian translation, `A+/A-`, and Copy).
  - [ ] Live visual & keyboard-accessibility inspection in Chrome and Edge `Load unpacked` window.

---

## 5. Primary Runtime Flow (Phase 1)

```mermaid
flowchart TD
    U["User (Chrome / Edge)"] --> POP["Popup UI (Schedule, Countdown, Audio Controls, Doa)"]
    U --> OPT["Options UI (Location, Offsets, Tarhiim Rules, Audio Slots)"]
    OPT -->|"Save settings & uploads"| ST["Local Storage (chrome.storage.local & IndexedDB)"]
    SW["Stateless Service Worker (chrome.alarms)"] -->|"Read settings & schedule"| ST
    SW -->|"Primary daily fetch"| API["MyQuran API v2 (https://api.myquran.com/*)"]
    SW -->|"Offline / API fallback"| CALC["Local Calculator (adhan Kemenag RI)"]
    SW -->|"Dispatch PLAY_AUDIO / STOP_AUDIO"| OFF["Offscreen Document (Audio Player)"]
    OFF -->|"Read custom blob or fallback"| ST
    OFF -->|"Playback: Tarhiim, Adzan, Auto-Doa"| AUD["4 Track Slots (Bundled / IDB / HTTPS)"]
```

---

## 6. Non-Goals (Explicit Phase 1 Scope Guardrails)

To keep Phase 1 fast, serene, and compliant with minimal-permission store reviews, the following are **intentionally excluded**:
- **No Desktop Push Notifications (`chrome.notifications`):** Phase 1 relies purely on scheduled audio cues and the popup view.
- **No Toolbar Icon Badge Counters (`chrome.action.setBadgeText`):** Keeps the browser toolbar clean and free of numeric clutter.
- **No Phase 2 Worship Content in Extension:** Al-Qur'an Tajweed, daily *Doa* library, *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Khataman*, *Manaqib*), *Maulid Nabi S.A.W.*, and *Sholat Sunnah* guided by Abah Anom belong strictly to **Phase 2 Mobile `.apk`**.
- **No User Accounts, Login, or Backend Database:** Phase 1 runs 100% locally in browser storage.
- **No Web Page Script Injection (`content_scripts` / `<all_urls>`):** Zero access to third-party tabs or browsing activity.

---

## 7. Risks, Assumptions & Mitigations

| Risk / Assumption | Impact | Mitigation Built into Phase 1 |
| :--- | :--- | :--- |
| **Upstream MyQuran API downtime or offline laptop** | Missing daily schedule | Automatic deterministic fallback to `adhan` Kemenag RI calculation (`OFFLINE_ADHAN`) + local daily cache |
| **MV3 Service Worker idle termination after ~30s** | Lost in-memory timers or state | Zero global mutable state; schedules persisted in `chrome.storage.local` + reliable `chrome.alarms` + `onStartup`/`onInstalled` sync |
| **Broken or slow external HTTPS audio stream** | Silent prayer reminder | Automatic fallback to bundled offline `.wav` asset when streaming element errors out |
| **Bundled `.wav` files are synthetic placeholders** | Users expecting full vocal recitation | Documented clearly in `README.md`; Options UI supports 15 MB personal uploads in `IndexedDB` or HTTPS stream URLs |

---

## 8. Milestone & Release Readiness Tracker

| Milestone | Deliverable | Status | Notes |
| :--- | :--- | :--- | :--- |
| **M1 — MV3 Foundation** | Vite, React 19, TypeScript, Tailwind CSS v4, minimal `public/manifest.json`, icons | Completed | `.kanban/` 2/2 infra tasks done |
| **M2 — Hybrid Schedule Engine** | MyQuran API v2 client + `chrome.storage.local` cache + `adhan` Kemenag RI fallback + tests | Completed | Verified via `prayerSchedule.test.ts` |
| **M3 — Alarms & Tarhiim Rules** | Deterministic Subuh/Dzuhur/Ashar/Maghrib/Isya rules + `chrome.alarms` scheduler | Completed | Verified via `tarhiimRules.test.ts` |
| **M4 — Offscreen Audio Engine** | `chrome.offscreen` player, single-playback lock, `IndexedDB` uploads, HTTPS fallback, auto-`doa_adzan` | Completed | Core & unit tests verified |
| **M5 — Popup & Options UI** | Refined UI parity across popup (`400px`) and Options (`isDirty`, inline validation, 2x2 audio grid) | Completed | Verified via `typecheck`, `lint`, `build` |
| **M6a — Automated Quality Gates** | `npm run typecheck`, `npm run lint`, `npm test` (32/32), `npm run build` | Passed | Verified on `apps/browser-extension/` |
| **M6b — Live Browser Manual QA** | `Load unpacked` smoke test in Chrome & Edge (real alarm firing, audio output, UI audit) | Pending | Sign-off gate before opening Phase 2 mobile work |
