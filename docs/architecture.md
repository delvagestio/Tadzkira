# Technical Architecture — Tadzkira (Phase 1: Chrome & Edge MV3)

**Document Control**
- **Version:** 1.1
- **Owner:** Delva Gestio
- **Scope:** `apps/browser-extension/` Runtime Architecture, Directory Layout, & Security Matrix
- **Last Updated:** 2026-12-08

---

## 1. Locked Phase 1 Tech Stack & Rationale

Verified directly against `apps/browser-extension/package.json` and `public/manifest.json`:

| Layer | Selected Technology | Rationale |
| :--- | :--- | :--- |
| **Extension Standard** | Chromium Manifest V3 | Single standards-compliant codebase for both Google Chrome and Microsoft Edge. |
| **UI & Language** | TypeScript `^5.7.3` + React `^19.0.0` + Tailwind CSS `^4.0.0` | Compile-time message/state safety, modular UI views, and zero external CSS runtime dependencies. |
| **Build Pipeline** | Vite (`@vitejs/plugin-react` `^4.3.4`, `@tailwindcss/vite`) | Multi-entry bundling for `popup`, `options`, `offscreen`, and `background` into `dist/`. |
| **Prayer Calculation** | MyQuran API v2 + `adhan` `^4.4.3` | Official Indonesian regional timetable online, paired with deterministic Kemenag RI local math offline. |
| **Persistence** | `chrome.storage.local` + `IndexedDB` | Fast JSON state in `chrome.storage.local`; large binary user audio uploads (`<= 15 MB`) in `IndexedDB`. |
| **Automated QA** | Vitest `^3.0.5` + ESLint `^10.16.0` | Fast unit testing for schedule fallback, Tarhiim constraints, 10k Hadith rotation, Doa data, and React hook linting. |

---

## 2. Actual Module Layout (`apps/browser-extension/`)

```text
apps/browser-extension/
├── public/
│   ├── manifest.json                 # Minimal-permission MV3 manifest
│   ├── data/
│   │   ├── hadith-shahih.json        # Offline 10,000 verified Shahih Hadith preview index
│   │   └── hadith-shards/            # 10 JSON shards (shard-0..9) holding full ID & Arabic matan
│   ├── fonts/
│   │   └── LPMQ-Isep-Misbah.woff2    # Official Kemenag RI mushaf Arabic font (offline bundled)
│   ├── icons/
│   │   ├── icon-16.svg               # Master vector artwork
│   │   └── icon-{16,48,128}.png      # Rasterized toolbar & extension icons
│   └── audio/                        # Offline bundled .wav reminder placeholders
│       ├── tarhiim.wav
│       ├── adzan-regular.wav
│       ├── adzan-subuh.wav
│       └── doa-setelah-adzan.wav
├── scripts/
│   ├── generate-assets.mjs           # Asset generator script for icons & .wav placeholders
│   └── build-hadith-dataset.mjs      # Reproducible builder for public/data/hadith-shahih.json
├── src/
│   ├── background/
│   │   └── index.ts                  # Stateless MV3 Service Worker (alarms, sync, messaging)
│   ├── offscreen/
│   │   ├── offscreen.html            # Hidden MV3 Offscreen Document host
│   │   └── offscreen.ts              # Audio player, single-playback lock, auto-Doa signal
│   ├── popup/
│   │   ├── popup.html                # Popup document entry (400px layout)
│   │   ├── main.tsx
│   │   └── App.tsx                   # Countdown, prayer cycle rail, 5-prayer mute list, Doa
│   ├── options/
│   │   ├── options.html              # Extension Options page entry
│   │   ├── main.tsx
│   │   └── App.tsx                   # City search/presets, offsets, Tarhiim rules, 2x2 audio grid
│   ├── core/
│   │   ├── prayerSchedule.ts         # Hybrid MyQuran API + offline adhan Kemenag RI engine
│   │   ├── tarhiimRules.ts           # Subuh 10m lock, Dzuhur/Ashar/Maghrib 5–10m, Isya off
│   │   ├── hadithShahih.ts           # 5-minute rotator, shard loader & Arabic-Latin transliterator
│   │   ├── storage.ts                # chrome.storage.local typed persistence & alarm sync helpers
│   │   ├── audioStorage.ts           # IndexedDB custom audio CRUD + file/HTTPS URL validation
│   │   └── __tests__/                # doaAdzan, hadithShahih, prayerSchedule, tarhiimRules tests
│   └── shared/
│       ├── ActionIcons.tsx           # Refresh & settings vector icons
│       ├── PrayerIcons.tsx           # Animated non-clickable prayer phase & clock icons
│       ├── TadzkiraLogo.tsx          # Animated non-clickable Tadzkira SVG emblem
│       ├── constants.ts              # Presets, defaults, bounds, storage keys
│       ├── doaAdzan.ts               # Verified Arabic, Latin, and Indonesian Doa Setelah Adzan
│       ├── messages.ts               # Typed MV3 runtime message protocol
│       ├── mockData.ts               # Development preview fixture data
│       ├── runtimeClient.ts          # Async/await chrome.runtime messaging wrapper for UI
│       ├── styles.css                # Offline LPMQ @font-face, design tokens & motion guards
│       └── types.ts                  # Shared TypeScript interfaces
├── eslint.config.js
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 3. Stateless Service Worker & Offscreen Audio Sequence

In **Manifest V3**, background Service Workers have no DOM `Audio` / `HTMLAudioElement` API and automatically suspend after short idle periods (~30 seconds). Tadzkira solves this cleanly by isolating audio execution inside an **Offscreen Document** (`chrome.offscreen`) driven exclusively by persistent **`chrome.alarms`** and **`chrome.storage.local`** state via `async/await` message passing:

```mermaid
sequenceDiagram
    participant AL as "chrome.alarms"
    participant SW as "Service Worker (background/index.ts)"
    participant ST as "chrome.storage.local"
    participant OF as "Offscreen Document (offscreen.ts)"
    participant IDB as "IndexedDB (tadzkira-audio-db)"
    participant POP as "Popup UI"

    AL->>SW: "Alarm fires (e.g. subuh_tarhiim or subuh_adzan)"
    SW->>ST: "Read UserSettings and muteMap"
    alt "Prayer is muted"
        SW-->>SW: "Skip playback without cancelling future schedule"
    else "Prayer active"
        SW->>OF: "Ensure document via chrome.offscreen.createDocument"
        SW->>OF: "Send PLAY_AUDIO (slot, sourceType, url, volume)"
        alt "sourceType == custom_idb"
            OF->>IDB: "Load Blob for slot"
        else "sourceType == stream_https"
            OF-->>OF: "Stream HTTPS URL; fallback to bundled .wav on error"
        else "sourceType == bundled"
            OF-->>OF: "Play public/audio/*.wav offline"
        end
        OF-->>SW: "Update PLAYING state"
        SW->>ST: "Persist AudioPlaybackState (isPlaying = true)"
        OF-->>SW: "On Adzan natural end -> emit OFFSCREEN_AUDIO_ENDED"
        SW->>OF: "Auto-dispatch PLAY_AUDIO (slot = doa_adzan)"
    end
    POP->>SW: "User clicks Stop Audio"
    SW->>OF: "Send STOP_AUDIO"
    OF-->>SW: "Stop playback and reset IDLE"
    SW->>ST: "Persist AudioPlaybackState (isPlaying = false)"
```

---

## 4. Minimal Permissions Matrix (`public/manifest.json`)

| Permission / Field | Exact Purpose | Status |
| :--- | :--- | :--- |
| `"alarms"` | Schedules daily refresh (`tadzkira_daily_refresh`), Tarhiim, and Adzan reliably while backgrounded. | Required |
| `"storage"` | Persists `UserSettings`, `DailyPrayerSchedule`, `ScheduledAlarmMeta`, and `AudioPlaybackState` in `chrome.storage.local`. | Required |
| `"offscreen"` | Hosts `src/offscreen/offscreen.html` for MV3 background HTML5 audio playback. | Required |
| `"host_permissions"` | Scoped strictly to `https://api.myquran.com/*` for city search and official timetables. | Scoped |
| `"notifications"`, `"tabs"`, `"content_scripts"`, `"<all_urls>"` | Intentionally excluded to enforce zero desktop popups, zero tab snooping, and fast store compliance. | Prohibited |

---

## 5. Reliability, Security & Offline Guarantees

- **Stateless Worker Recovery:** On `chrome.runtime.onInstalled` and `chrome.runtime.onStartup`, the Service Worker reloads cached schedules (or refreshes/recalculates on date rollover) and re-registers every pending `chrome.alarms` entry cleanly.
- **Single Playback Lock (Anti-Overlap):** `offscreen.ts` terminates any running Tarhiim or preview audio cleanly before starting Adzan so tracks never layer over each other.
- **Strict Asset & Stream Hygiene:** All fonts and CSS design tokens live locally in `src/shared/styles.css` (100% CSP-safe without external CDN font fetches). Custom streaming URLs must pass `https:` validation (`validateHttpsAudioUrl`) and fall back automatically to bundled local `.wav` assets if unreachable.
- **Cross-Browser Portability:** Built exclusively on standard Chromium MV3 APIs (`alarms`, `storage`, `offscreen`, `runtime`) shared identically by Google Chrome and Microsoft Edge.
