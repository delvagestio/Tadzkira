# Feature Traceability Map — Tadzkira (Phase 1)

**Document Control**
- **Version:** 1.2
- **Owner:** Delva Gestio
- **Scope:** 3-Element Architectural Map (Feature Modules, Data Entities, Integrations)
- **Last Updated:** 2026-12-08

---

## 1. Visual Architecture Graph (Modules, Entities, Integrations)

```mermaid
graph TD
    classDef modul fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20,stroke-width:2px
    classDef entitas fill:#E3F2FD,stroke:#1565C0,color:#0D47A1,stroke-width:2px
    classDef integrasi fill:#FFF3E0,stroke:#EF6C00,color:#E65100,stroke-width:2px

    U["User (Chrome / Edge)"]

    M_POP["Module: Minimalist Popup and Doa UI"]:::modul
    M_OPT["Module: Extension Options UI"]:::modul
    M_SCH["Module: Offline Prayer Schedule & Geolocation Engine"]:::modul
    M_ALM["Module: Stateless Service Worker Scheduler"]:::modul
    M_AUD["Module: Offscreen Audio & Geolocation Worker"]:::modul

    E_SET["Entity: UserSettings (chrome.storage.local)"]:::entitas
    E_DAY["Entity: DailyPrayerSchedule (chrome.storage.local)"]:::entitas
    E_META["Entity: ScheduledAlarmMeta (chrome.storage.local)"]:::entitas
    E_PLAY["Entity: AudioPlaybackState (chrome.storage.local)"]:::entitas
    E_FILE["Entity: CustomAudioFiles (IndexedDB)"]:::entitas

    I_GEO["Integration: Browser Geolocation API (Popup & Offscreen 60m)"]:::integrasi
    I_CITIES["Integration: Offline 514 ID City Labels (Haversine)"]:::integrasi
    I_OFFCALC["Integration: Offline Calculator (adhan Kemenag RI)"]:::integrasi
    I_STREAM["Integration: Optional HTTPS Audio Streams"]:::integrasi
    I_LOCAL["Integration: Bundled Offline Audio Assets (4 WAV slots)"]:::integrasi

    U -->|"opens"| M_POP
    U -->|"configures"| M_OPT

    M_OPT -->|"persists config"| E_SET
    M_OPT -->|"uploads personal audio"| E_FILE
    M_OPT -->|"triggers test play"| M_AUD
    M_OPT -->|"triggers manual location refresh"| M_SCH

    M_POP -->|"reads schedule"| E_DAY
    M_POP -->|"reads prefs and toggles mute"| E_SET
    M_POP -->|"reads device coords on open / retry"| I_GEO
    M_POP -->|"reads playback status"| E_PLAY
    M_POP -->|"sends stop or test audio"| M_AUD

    M_SCH -->|"reads and saves location"| E_SET
    M_SCH -->|"matches display label"| I_CITIES
    M_SCH -->|"computes 5 prayer times"| I_OFFCALC
    M_SCH -->|"caches daily schedule"| E_DAY

    M_ALM -->|"reads times"| E_DAY
    M_ALM -->|"reads Tarhiim and mute rules"| E_SET
    M_ALM -->|"requests 60m coords"| M_AUD
    M_ALM -->|"records active alarms"| E_META
    M_ALM -->|"dispatches playback"| M_AUD

    M_AUD -->|"reads device coords"| I_GEO
    M_AUD -->|"reads source prefs and volume"| E_SET
    M_AUD -->|"reads custom blob"| E_FILE
    M_AUD -->|"plays if stream_https"| I_STREAM
    M_AUD -->|"plays bundled or fallback"| I_LOCAL
    M_AUD -->|"updates status"| E_PLAY
```

### Node Legend
- **Green (`Module`):** UI surfaces and background logic modules inside `apps/browser-extension/src/`.
- **Blue (`Entity`):** Client-side persisted records in `chrome.storage.local` and `IndexedDB`.
- **Orange (`Integration`):** External HTTP endpoint or local fallback engines/assets.

---

## 2. Three-Element Traceability Matrix

### A. Feature Modules (`src/`)

| Module | Primary Responsibility | PRD Feature | Implementation |
| :--- | :--- | :--- | :--- |
| `Popup UI` | Displays automatic device location label (plus fallback warning and **Coba lagi**), 5 streamlined prayer rows, live countdown rail, rotating 5-minute Shahih Hadith banner with progressive inline **Selengkapnya** (`160px` max scroll, pauses rotation, reveals **Tutup** + **Tampilkan semua** modal), 1-tap mute, audio controls, and LPMQ mushaf *Doa Setelah Adzan*. | Feature 1 & 4 | `src/popup/App.tsx` |
| `Options UI` | Displays automatic location status card (nearest city label, active coordinates, last updated timestamp, **Perbarui lokasi**), Tarhiim rules, and 2x2 audio slot sources with inline validation. | Feature 1 & 3 | `src/options/App.tsx` |
| `Offline Schedule & Geolocation Engine` | Computes 5 daily prayers 100% offline via `adhan` Kemenag RI, matches offline Haversine labels across 514 Indonesian regencies/cities, and detects `> 5 km` location shifts. | Feature 1 | `src/core/prayerSchedule.ts`, `src/core/location.ts` |
| `Service Worker Scheduler` | Enforces Tarhiim rules (`tarhiimRules.ts`), registers `chrome.alarms` + midnight refresh + `60`-minute location refresh, and coordinates background playback/geolocation without mutable globals. | Feature 1 & 2 | `src/background/index.ts` |
| `Offscreen Audio & Geolocation Worker` | Hosts single `chrome.offscreen` document (`AUDIO_PLAYBACK` + `GEOLOCATION`) to play `tarhiim`, `adzan_regular`, `adzan_subuh`, auto-chained `doa_adzan`, and read background coordinates without interrupting audio. | Feature 1, 2 & 3 | `src/offscreen/offscreen.ts` |

### B. Local Browser Data Entities

| Entity | Storage Mechanism | Stored Payload | Key Identifiers |
| :--- | :--- | :--- | :--- |
| `UserSettings` | `chrome.storage.local` | Automatic `location` (coords, display label, source, timestamp, error), Tarhiim rules, `muteMap`, volume, 4-slot `audioPrefs` | `tadzkira_user_settings` |
| `DailyPrayerSchedule` | `chrome.storage.local` | Daily 5-prayer map (`HH:mm`), coordinates used, display label, Hijri date, and `"OFFLINE_ADHAN"` source | `tadzkira_daily_schedule` |
| `ScheduledAlarmMeta` | `chrome.storage.local` | Active Tarhiim & Adzan alarm metadata for startup recovery | `tadzkira_scheduled_alarms` |
| `AudioPlaybackState` | `chrome.storage.local` | Live playback state (`isPlaying`, active slot, source type, timestamp) | `tadzkira_audio_playback` |
| `CustomAudioFiles` | `IndexedDB` (`tadzkira-audio-db`) | Binary `.mp3`, `.ogg`, `.wav`, or `.webm` files (`<= 15 MB`) uploaded per slot | `custom_audio_files` (`slot`) |

### C. External & Local Integrations

| Integration / Asset | Purpose | Secrets / Auth Required | Security Guardrail |
| :--- | :--- | :--- | :--- |
| `Browser Geolocation API` | Reads device latitude/longitude inside popup and single Offscreen Document (60m alarm) | Browser `"geolocation"` permission | 100% local coordinate use; fallback to last saved coordinates or Jakarta on failure |
| `Offline 514 ID City Labels` | Resolves nearest Indonesian regency/city display label via Haversine distance (`<= 150 km`) | None (static extension dataset) | Packaged locally (`src/shared/indonesiaCities.ts`); zero external reverse-geocoding calls |
| `adhan` (Kemenag RI) | Computes 5 daily prayer times 100% offline from device coordinates (`+2`m *ihtiyati*) | None (100% local math) | Zero external requests; deterministic unit test coverage |
| `HTTPS Audio Stream` *(optional)* | Plays remote audio URLs configured per slot by user | None | Strict `https:` check; automatic fallback to bundled offline audio on failure |
| `Bundled Audio & Reference Assets` | Provides 4 offline audio tracks (`*.wav`), Kemenag RI `LPMQ-Isep-Misbah.woff2` font, and full-matan `hadith-shahih.json` + 10 Arabic/Indonesian shards (10,000 narrations) | None (static extension files) | Packaged locally under `public/` with zero runtime network dependency |
