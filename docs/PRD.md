# Product Requirements Document (PRD) — Tadzkira

**Document Control**
- **Version:** 1.2
- **Product Owner:** Delva Gestio
- **Current Phase:** Phase 1 — Chrome & Edge Browser Extension (Manifest V3)
- **Status:** v1.2 Implemented & Automated Checks Passed (`typecheck`, `lint`, `test` 41/41, `build`) | Live Browser Manual QA Pending
- **Last Updated:** 2026-12-08

---

## 1. Executive Summary

### Problem Statement
While working on a laptop or desktop browser, daily prayer times are easily missed without a calm, structured pre-prayer cue (*Sholawat Tarhiim*) and accurate Adzan audio (notably the dedicated *Subuh* phrasing, *Assholatu khoirum minannaum*). Longer term, daily worship routines and **Amaliah TQN PP Suryalaya** practices require a single, trusted personal application whose textual sources remain strictly verified.

### Product Vision
**Tadzkira** is a phased personal worship reminder ecosystem built around reliability, zero clutter, and strict source integrity:
- **Phase 1 (`apps/browser-extension/`):** A 100% local-first **Google Chrome & Microsoft Edge** Manifest V3 extension delivering online-first MyQuran (Bimas Islam Kemenag RI data) device-geolocation 5-time prayer schedules (with an offline `adhan` Kemenag RI fallback), deterministic Sholawat Tarhiim and Adzan scheduling, automatic *Doa Setelah Adzan* playback, summary-first Shahih Hadith reading with a full-text modal, and a calm popup experience.
- **Phase 2 (`apps/mobile/`):** A fullstack **Android `.apk`** application integrating mobile prayer reminders, Digital Al-Qur'an with Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**.

### Target Persona
- **Primary User (Phase 1):** Individual Muslim knowledge worker (Delva Gestio) using **Google Chrome** or **Microsoft Edge** on desktop who prefers audio-first, non-intrusive prayer reminders with zero accounts, zero tracking, and dependable schedule accuracy across Indonesia (online sync via MyQuran with offline fallback).

---

## 2. Strategic 3-Phase Roadmap

| Phase | Product Scope | Entry Gate / Governance | Current Status |
| :--- | :--- | :--- | :--- |
| **Phase 1 (MVP)** | Chrome & Edge MV3 extension: online-first MyQuran (Bimas Islam Kemenag RI data) device-geolocation 5-time schedule (offline `adhan` fallback), Tarhiim/Adzan rules, 4-slot hybrid audio engine, minimalist popup with summary-first Hadith card + full-text modal + Options UI | Strict adherence to Phase 1 Non-Goals below | v1.2 built; automated checks pass (41/41); manual browser QA pending |
| **Phase 2** | Android `.apk`: mobile reminders, Digital Al-Qur'an Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*), *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* (*Abah Anom*) | Starts only after Phase 1 browser QA is verified stable. **Absolute Rule:** All TQN PP Suryalaya and Abah Anom materials **MUST** source official Pondok Pesantren Suryalaya references only. | Specification draft in `docs/ERD.md` (Part B) & `apps/mobile/README.md` |
| **Phase 3** | Advanced mobile worship companion enhancements | Unlocked only after Phase 2 production stability | Backlog (unscheduled) |

---

## 3. Success Criteria & Quality Metrics (Phase 1)

| Metric | Target | Verification Method |
| :--- | :--- | :--- |
| **Cross-Browser Parity** | Single MV3 bundle loads cleanly in both Chrome & Edge | Manual `Load unpacked` QA (`M6`) |
| **Online MyQuran Schedule & Location Continuity** | Daily schedule always synced online from MyQuran (Bimas Islam Kemenag RI data) via `api.myquran.com`; automatic offline `adhan` Kemenag RI fallback only on sync failure or outside Indonesia; graceful fallback to last saved coordinates or default Jakarta when geolocation fails | Unit tests (`prayerSchedule.test.ts`, location utilities) + offline QA |
| **Tarhiim Rule Accuracy** | Subuh locked at 10m; Dzuhur/Ashar/Maghrib 5–10m; Isya locked OFF | Unit tests (`tarhiimRules.test.ts`) |
| **Audio Chaining & Anti-Overlap** | Tarhiim stops cleanly before Adzan; `doa_adzan` plays automatically after Adzan ends | Offscreen worker architecture + manual QA |
| **Static & Unit Gate** | Zero TypeScript errors, zero ESLint warnings/errors, 100% test pass rate | `npm run typecheck`, `lint`, `test`, `build` (Passed: 41/41) |

---

## 4. Functional Requirements & Acceptance Criteria (Phase 1)

### Feature 1: Automatic Device-Geolocation 5-Time Prayer Schedule (Online-First MyQuran)
- **User Flow:** Extension automatically reads device coordinates (`navigator.geolocation`) on popup open, browser startup, midnight refresh (`tadzkira_daily_refresh`), and every `60` minutes via a single Offscreen Document (`AUDIO_PLAYBACK` + `GEOLOCATION`) -> resolves the nearest of the `514` Indonesian regencies/cities offline (Haversine) together with its MyQuran city ID (`kemenagCityId`) -> always syncs all 5 daily prayers online from MyQuran (Bimas Islam Kemenag RI data) (`https://api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{YYYY-MM-DD}`, source `KEMENAG_ONLINE`) on popup open, startup, install, midnight refresh, and every `60` minutes -> falls back to offline `adhan` Kemenag RI parameters (`+2` minutes *ihtiyati*, source `OFFLINE_ADHAN`) only when the request fails or times out without a valid same-day online cache, or when the device is `> 150 km` from every Indonesian city (display label shows coordinates) -> recalculates `chrome.alarms` whenever the schedule changes -> on geolocation failure, falls back to the last saved coordinates or Jakarta with a compact popup warning and **Coba lagi** button. **Options** displays an automatic location status card (nearest city label, active coordinates, last updated timestamp, schedule source, and **Perbarui lokasi** button); manual city selection and per-prayer minute offset calibration are removed entirely.
- **Acceptance Criteria:**
  - [x] Displays all 5 daily prayers (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) with Gregorian and Hijri dates.
  - [x] Syncs the daily schedule online from MyQuran (Bimas Islam Kemenag RI data) (`KEMENAG_ONLINE`) and falls back to local `adhan` Kemenag RI parameters (`OFFLINE_ADHAN`) only on sync failure or outside Indonesia, without blank error screens; a valid same-day online schedule is never downgraded to offline.
  - [x] Declares `"geolocation"` permission and a single `host_permissions` entry `https://api.myquran.com/*` in `manifest.json`; the MyQuran city search remains excluded.
  - [x] Reads device coordinates on popup open, browser startup, midnight refresh, and `60`-minute periodic alarm via a single Offscreen Document (`AUDIO_PLAYBACK` + `GEOLOCATION`) without interrupting active audio; re-syncs the Kemenag RI schedule on each trigger and re-registers alarms when the schedule changes.
  - [x] Resolves display labels and the MyQuran city ID offline via Haversine distance against a local `514` Indonesian regency/city dataset (`Sekitar <Nama Kota>` within `150 km`, coordinate string and offline fallback beyond `150 km`).
  - [x] Falls back to last saved coordinates (or default Jakarta if none saved) on geolocation failure, showing a subtle popup warning banner with OS/browser guidance and a **Coba lagi** button.
  - [x] Simplifies Options UI to an automatic location status card (nearest city label, active coordinates, last updated timestamp, **Perbarui lokasi** button) with manual city search/presets and per-prayer minute offsets removed.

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
- **User Flow:** Clicking the Tadzkira toolbar icon opens the `400px` popup showing an animated non-clickable emblem, automatic location label (plus compact warning and **Coba lagi** when geolocation fails), today's 5 streamlined prayer rows (animated non-clickable phase icons + 1-tap mute toggles), real-time countdown + clean **Prayer Cycle Progress Rail**, a rotating 5-minute **Shahih Hadith** card (`10,000` verified narrations across Imam Bukhari, Imam Muslim, Imam At-Tirmidzi, Imam Abu Dawud, Imam An-Nasa'i, and Imam Ibnu Majah) that shows only a concise summary of the hadith, with a single **Tampilkan semua** button opening a modal displaying Arabic script, Latin text, and the full Indonesian **Terjemahan**, quick audio controls, and a proportional **Doa Setelah Adzan** reader set in official Kemenag RI **LPMQ Isep Misbah** typography.
- **Acceptance Criteria:**
  - [x] Renders lightweight `400px` popup with today's 5 streamlined prayer rows, live countdown, clean Prayer Cycle Progress Rail, and animated non-clickable brand & phase icons.
  - [x] Rotates verified Shahih Hadiths every 5 minutes offline from `public/data/hadith-shahih.json` (`10,000` narrations) and opens a full **Tampilkan semua** dialog lazily loading sharded Arabic + Indonesian records with deterministic Latin transliteration.
  - [x] Regenerates full Indonesian matan summaries in `public/data/hadith-shahih.json` from local shards without long sanad chains and without the `210`-character truncation cap.
  - [x] Shows only a concise summary of each Hadith in the popup card (`buildHadithSummary`: first full sentence when it fits, otherwise a clean word-boundary cut with an ellipsis) with one **Tampilkan semua** button that opens the full-text modal (Arabic, Latin, **Terjemahan**); no inline expansion remains.
  - [x] Displays active audio playback state (`AudioPlaybackState`) with 1-click stop and quick test triggers for Tarhiim / Adzan / Doa.
  - [x] Renders **Doa Setelah Adzan** inside a clean proportional header and warm mushaf card styled with the local Kemenag RI `LPMQ-Isep-Misbah.woff2` font (Arabic script, Latin transliteration, Indonesian translation, `A+/A-`, and Copy).
  - [ ] Live visual & keyboard-accessibility inspection in Chrome and Edge `Load unpacked` window.

---

## 5. Primary Runtime Flow (Phase 1)

```mermaid
flowchart TD
    U["User (Chrome / Edge)"] --> POP["Popup UI (Auto Location, Schedule, Countdown, Hadith, Audio, Doa)"]
    U --> OPT["Options UI (Auto Location Status, Tarhiim Rules, Audio Slots)"]
    OPT -->|"Save settings & uploads"| ST["Local Storage (chrome.storage.local & IndexedDB)"]
    GEO["Device Geolocation (Popup / Offscreen 60m)"] -->|"Coordinates"| SW["Stateless Service Worker (chrome.alarms)"]
    SW -->|"Read/write settings & schedule"| ST
    SW -->|"Online sync (offline fallback) & city label"| CALC["Kemenag RI Schedule (api.myquran.com online, adhan offline fallback, 514 ID Cities)"]
    SW -->|"Dispatch PLAY_AUDIO / STOP_AUDIO / GET_GEOLOCATION"| OFF["Offscreen Document (Audio + Geolocation)"]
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
- **No Manual City Picker or Per-Prayer Offsets (Phase 1 v1.2):** Manual city selection, MyQuran city search, and per-prayer minute offsets (`-15..+15`) are excluded in favor of automatic device geolocation with online-first MyQuran (Bimas Islam Kemenag RI data) schedules and an offline Kemenag RI fallback.

---

## 7. Risks, Assumptions & Mitigations

| Risk / Assumption | Impact | Mitigation Built into Phase 1 |
| :--- | :--- | :--- |
| **Geolocation denied, OS location disabled, or outside Indonesia (`> 150 km`)** | Stale coordinates or missing regional city label | Fallback to last saved coordinates (or default Jakarta) with subtle popup warning + **Coba lagi**; display raw coordinates beyond `150 km` while keeping accurate `adhan` math |
| **Single MV3 Offscreen Document contention (`AUDIO_PLAYBACK` + `GEOLOCATION`)** | Risk of closing/recreating Offscreen Document mid-Adzan | Create one shared `chrome.offscreen` document with combined `AUDIO_PLAYBACK` and `GEOLOCATION` reasons so 60-minute location checks never interrupt active audio |
| **MV3 Service Worker idle termination after ~30s** | Lost in-memory timers or state | Zero global mutable state; schedules persisted in `chrome.storage.local` + reliable `chrome.alarms` + `onStartup`/`onInstalled` sync |
| **Broken or slow external HTTPS audio stream** | Silent prayer reminder | Automatic fallback to bundled offline `.wav` asset when streaming element errors out |
| **Bundled `.wav` files are synthetic placeholders** | Users expecting full vocal recitation | Documented clearly in `README.md`; Options UI supports 15 MB personal uploads in `IndexedDB` or HTTPS stream URLs |

---

## 8. Milestone & Release Readiness Tracker

| Milestone | Deliverable | Status | Notes |
| :--- | :--- | :--- | :--- |
| **M1 — MV3 Foundation** | Vite, React 19, TypeScript, Tailwind CSS v4, minimal `public/manifest.json`, icons | Completed | `.kanban/` 2/2 infra tasks done |
| **M2 — Online-First Schedule Engine** | MyQuran schedule sync (`api.myquran.com` v2 by `kemenagCityId`) + `chrome.storage.local` cache + offline `adhan` Kemenag RI fallback + tests | Completed | Verified via `prayerSchedule.test.ts` |
| **M3 — Alarms & Tarhiim Rules** | Deterministic Subuh/Dzuhur/Ashar/Maghrib/Isya rules + `chrome.alarms` scheduler | Completed | Verified via `tarhiimRules.test.ts` |
| **M4 — Offscreen Audio Engine** | `chrome.offscreen` player, single-playback lock, `IndexedDB` uploads, HTTPS fallback, auto-`doa_adzan` | Completed | Core & unit tests verified |
| **M5 — Popup & Options UI** | Refined UI parity across popup (`400px`) and Options (`isDirty`, inline validation, 2x2 audio grid) | Completed | Verified via `typecheck`, `lint`, `build` |
| **M6a — Automated Quality Gates** | `npm run typecheck`, `npm run lint`, `npm test` (41/41), `npm run build` | Passed | Verified on `apps/browser-extension/` after online MyQuran schedule sync updates |
| **M6b — Live Browser Manual QA** | `Load unpacked` smoke test in Chrome & Edge (real alarm firing, audio output, UI audit) | Pending | Sign-off gate before opening Phase 2 mobile work |
| **M7 — v1.2 Automatic Geolocation & Online MyQuran Sync** | `"geolocation"` permission, offset removal, 60m Offscreen geo sync, 514 ID city Haversine labels with MyQuran city IDs, online-first schedule sync with offline fallback, full matan Hadith index & summary-first Hadith card with **Tampilkan semua** modal | Completed | Automated checks passed (41/41); live browser QA pending |
