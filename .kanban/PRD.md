# PRD Snapshot — Tadzkira (Local Kanban Reference)

> Synchronized reference of [docs/PRD.md](../docs/PRD.md) used by `.kanban/` task tracking for **Phase 1: Chrome & Edge Browser Extension (Manifest V3)**.

## 1. Executive Overview
- **Problem Solved:** Desktop users often miss daily prayers without a calm, timely pre-adzan reminder (*Sholawat Tarhiim*) and accurate *Adzan Subuh* recitation (*Assholatu khoirum minannaum*). Long term, daily worship and *Amaliah TQN PP Suryalaya* require a single private application rooted in verified primary sources.
- **Solution Summary:** **Tadzkira** is a phased personal worship reminder ecosystem starting with **Phase 1 (`apps/browser-extension/`)** for hybrid 5-time prayer alerts, Tarhiim, and Adzan, followed by **Phase 2 (`apps/mobile/`)** for Digital Al-Qur'an Tajweed, daily *Doa*, *Amaliah TQN PP Suryalaya*, *Maulid Nabi S.A.W.*, and *Sholat Sunnah* guided by *Abah Anom*.
- **Target User:** Personal desktop use on Google Chrome and Microsoft Edge (Phase 1) and Android devices (Phase 2).

---

## 2. Three-Phase Roadmap
1. **Phase 1 — Chrome & Edge Browser Extension (Current MVP):**
   - Hybrid 5-time schedule, deterministic Tarhiim cues, dedicated *Adzan Subuh* and *Adzan Reguler* playback, auto-chained *Doa Setelah Adzan*, minimalist popup, and comprehensive Options page.
2. **Phase 2 — Android Fullstack Mobile App `.apk` (Gated After Phase 1 Browser QA):**
   - Mobile prayer reminders, Digital Al-Qur'an with Tajweed, daily prayers, *Amaliah TQN PP Suryalaya* (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*), *Maulid Nabi Muhammad S.A.W.*, and *Sholat Sunnah* guided by **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**.
   - **Mandatory Phase 2 Rule:** All *Amaliah TQN PP Suryalaya* and *Abah Anom* materials **MUST** originate exclusively from official **Pondok Pesantren Suryalaya** references.
3. **Phase 3 — Future Mobile Enhancements:** Unscheduled backlog post-Phase 2 stability.

---

## 3. Phase 1 MVP Objectives & Readiness
- [x] Single-codebase Manifest V3 bundle built for Google Chrome and Microsoft Edge (`npm run build`).
- [x] 5 daily prayer schedules (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) resolved via MyQuran API v2 with automatic offline `adhan` Kemenag RI fallback.
- [x] Deterministic Tarhiim timing enforced: Subuh locked at `10` min before Adzan; Dzuhur/Ashar/Maghrib `5–10` min before Adzan; Isya without Tarhiim.
- [x] Dedicated *Adzan Subuh* and *Adzan Reguler* tracks with automatic post-Adzan *Doa Setelah Adzan* chaining.
- [x] Hybrid 4-slot audio engine supporting bundled `.wav` offline chimes, validated `https:` streaming URLs with local fallback, personal file uploads (`.mp3`, `.ogg`, `.wav`, `.webm` <= 15 MB) in `IndexedDB`, global volume control, and instant Stop from Popup.
- [ ] Live manual verification in Google Chrome & Microsoft Edge (`Load unpacked` smoke test).

---

## 4. In-Scope Feature Summary (Phase 1)

### Feature 1: Hybrid 5-Time Prayer Schedule & Location
- [x] Displays 5 daily prayers with Gregorian and Hijri dates.
- [x] Caches daily MyQuran API v2 results in `chrome.storage.local` and supports 9 preset Indonesian cities plus live city search.
- [x] Falls back seamlessly to local `adhan` Kemenag RI computation offline.
- [x] Supports `-15` to `+15` minute per-prayer offsets.

### Feature 2: Automated Tarhiim, Adzan & Doa Scheduling
- [x] Stateless Service Worker manages `chrome.alarms` and daily refresh without mutable globals.
- [x] Subuh triggers 10-minute Tarhiim -> *Adzan Subuh*; Dzuhur/Ashar/Maghrib trigger 5–10 minute Tarhiim -> *Adzan Reguler*; Isya triggers *Adzan Reguler* only.
- [x] Single-playback lock stops active Tarhiim or preview audio cleanly before Adzan starts; natural Adzan completion auto-plays *Doa Setelah Adzan*.
- [x] Per-prayer 1-tap mute toggles preserved across schedule updates.

### Feature 3: Hybrid Audio Engine & Quick Controls
- [x] Ships 4 bundled `.wav` offline audio tracks (`tarhiim.wav`, `adzan-regular.wav`, `adzan-subuh.wav`, `doa-setelah-adzan.wav`).
- [x] Supports personal uploads (`.mp3`, `.ogg`, `.wav`, `.webm`, max `15 MB`) in `IndexedDB` (`tadzkira-audio-db`).
- [x] Validates `https:` streaming URLs with automatic bundled offline fallback.
- [x] Global volume (`0–100%`) and 1-click Stop wired from Popup to Offscreen Document.

### Feature 4: Minimalist Popup & Doa Setelah Adzan
- [x] Renders lightweight `400px` popup with live countdown, Prayer Cycle Progress Rail, 5-prayer status list, quick audio controls, and full *Doa Setelah Adzan* text (Arabic, Latin, Indonesian).

---

## 5. Non-Goals (Strictly Excluded in Phase 1)
- No desktop push notifications (`chrome.notifications`).
- No toolbar icon numeric badge counters (`chrome.action.setBadgeText`).
- No Phase 2 *Amaliah TQN PP Suryalaya*, *Al-Qur'an Tajweed*, *Maulid Nabi*, or *Sholat Sunnah* features in the extension.
- No user accounts, authentication, or backend database in Phase 1.
- No host-page script injection (`content_scripts` or `<all_urls>`).

---

## 6. Locked Phase 1 Stack
- **Frontend:** TypeScript, React 19, Tailwind CSS v4 (Popup & Options)
- **Bundler:** Vite (Manifest V3 multi-entry build for Chrome & Edge)
- **Background & Audio:** Stateless Service Worker (`chrome.alarms`) + Offscreen Document (`chrome.offscreen`)
- **Local Persistence:** `chrome.storage.local` + `IndexedDB` (`tadzkira-audio-db`)
- **External & Math:** MyQuran API v2 (`https://api.myquran.com/*`) + `adhan` (Kemenag RI fallback)
- **Verification:** Vitest (28 passing tests across 3 suites), TypeScript (`tsc --noEmit`), ESLint
