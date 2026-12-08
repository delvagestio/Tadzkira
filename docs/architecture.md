# Technical Architecture — Tadzkira (Phase 1: Chrome & Edge MV3)

**Document Control**
- **Version:** 1.2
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
| **Prayer Calculation** | `adhan` `^4.4.3` + Browser Geolocation API | Online-first MyQuran (Bimas Islam Kemenag RI data) schedule sync (`api.myquran.com` by `kemenagCityId`) with offline `adhan` Kemenag RI fallback, paired with a local 514 Indonesian regency/city Haversine dataset that also resolves the Kemenag RI city ID. |
| **Persistence** | `chrome.storage.local` + `IndexedDB` | Fast JSON state in `chrome.storage.local`; large binary user audio uploads (`<= 15 MB`) in `IndexedDB`. |
| **Automated QA** | Vitest `^3.0.5` + ESLint `^10.16.0` | Fast unit testing for schedule fallback, Tarhiim constraints, 10k Hadith rotation, Doa data, and React hook linting. |

---

## 2. Actual Module Layout (`apps/browser-extension/`)

```text
apps/browser-extension/
├── public/
│   ├── manifest.json                 # Minimal-permission MV3 manifest
│   ├── data/
│   │   ├── hadith-shahih.json        # Offline 10,000 verified Shahih Hadith full-matan index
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
│   ├── build-hadith-dataset.mjs      # Reproducible builder for public/data/hadith-shahih.json
│   └── build-indonesia-cities.mjs    # Generator for src/shared/indonesiaCities.ts (514 ID regencies/cities)
├── src/
│   ├── background/
│   │   └── index.ts                  # Stateless MV3 Service Worker (alarms, geo sync, messaging)
│   ├── offscreen/
│   │   ├── offscreen.html            # Hidden MV3 Offscreen Document host
│   │   └── offscreen.ts              # Audio player, single-playback lock, auto-Doa signal, + periodic geolocation
│   ├── popup/
│   │   ├── popup.html                # Popup document entry (400px layout)
│   │   ├── main.tsx
│   │   └── App.tsx                   # Countdown, prayer rail, 5-prayer mute list, summary-only Hadith card + modal & geo fallback banner
│   ├── options/
│   │   ├── options.html              # Extension Options page entry
│   │   ├── main.tsx
│   │   └── App.tsx                   # Auto-location status card, Tarhiim rules, 2x2 audio grid
│   ├── core/
│   │   ├── location.ts               # Haversine distance, 514-city label matcher, >5 km shift detector, browser geolocation
│   │   ├── prayerSchedule.ts         # Online Kemenag RI sync + offline adhan fallback engine
│   │   ├── tarhiimRules.ts           # Subuh 10m lock, Dzuhur/Ashar/Maghrib 5–10m, Isya off
│   │   ├── hadithShahih.ts           # 5-minute rotator, shard loader & Arabic-Latin transliterator
│   │   ├── storage.ts                # chrome.storage.local typed persistence & alarm sync helpers
│   │   ├── audioStorage.ts           # IndexedDB custom audio CRUD + file/HTTPS URL validation
│   │   └── __tests__/                # doaAdzan, hadithShahih, location, prayerSchedule, tarhiimRules tests
│   └── shared/
│       ├── ActionIcons.tsx           # Refresh & settings vector icons
│       ├── PrayerIcons.tsx           # Animated non-clickable prayer phase & clock icons
│       ├── TadzkiraLogo.tsx          # Animated non-clickable Tadzkira SVG emblem
│       ├── indonesiaCities.ts        # Bundled 514 Indonesian regency/city centroids for offline labels
│       ├── constants.ts              # Defaults, bounds, thresholds, storage keys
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

## 3. Stateless Service Worker & Single Offscreen Document Sequence

In **Manifest V3**, background Service Workers have no DOM `Audio` / `HTMLAudioElement` or `navigator.geolocation` API and automatically suspend after short idle periods (~30 seconds). Tadzkira solves this cleanly by isolating both audio execution and periodic `60`-minute geolocation checks inside a single **Offscreen Document** (`chrome.offscreen` with combined `AUDIO_PLAYBACK` and `GEOLOCATION` reasons so location refreshes never interrupt active playback), driven exclusively by persistent **`chrome.alarms`** and **`chrome.storage.local`** state via `async/await` message passing. Schedules and alarms are recalculated only when device coordinates shift by `> 5 km`:

```mermaid
sequenceDiagram
    participant AL as "chrome.alarms"
    participant SW as "Service Worker (background/index.ts)"
    participant ST as "chrome.storage.local"
    participant OF as "Offscreen Document (offscreen.ts)"
    participant IDB as "IndexedDB (tadzkira-audio-db)"
    participant POP as "Popup UI"
    participant KM as "Kemenag RI data (api.myquran.com)"

    AL->>SW: "Location alarm fires (tadzkira_location_refresh every 60m)"
    SW->>OF: "Ensure single document (reasons: AUDIO_PLAYBACK + GEOLOCATION)"
    SW->>OF: "Send GET_GEOLOCATION"
    OF-->>SW: "Return coordinates (or error; schedule sync still runs with last saved coordinates)"
    SW->>ST: "Save updated location & label (or lastError)"
    SW->>SW: "Resolve kemenagCityId offline (514 ID cities)"
    SW->>KM: "GET /v2/sholat/jadwal/{kemenagCityId}/{date}"
    alt "Online sync succeeds"
        KM-->>SW: "MyQuran times (Bimas Islam Kemenag RI data)"
        SW->>ST: "Save KEMENAG_ONLINE schedule & re-register alarms"
    else "Offline, timeout, or outside Indonesia"
        SW->>ST: "Keep same-day online cache, else save OFFLINE_ADHAN fallback & alarms"
    end
    AL->>SW: "Prayer alarm fires (e.g. subuh_tarhiim or subuh_adzan)"
    SW->>ST: "Read UserSettings and muteMap"
    alt "Prayer is muted"
        SW-->>SW: "Skip playback without cancelling future schedule"
    else "Prayer active"
        SW->>OF: "Ensure single document (reasons: AUDIO_PLAYBACK + GEOLOCATION)"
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
    POP->>SW: "User clicks Stop Audio or Coba lagi location"
    SW->>OF: "Send STOP_AUDIO or GET_GEOLOCATION"
    OF-->>SW: "Stop playback / return coordinates"
    SW->>ST: "Persist updated state"
```

---

## 4. Minimal Permissions Matrix (`public/manifest.json`)

| Permission / Field | Exact Purpose | Status |
| :--- | :--- | :--- |
| `"alarms"` | Schedules daily refresh (`tadzkira_daily_refresh`), 60-minute periodic location check (`tadzkira_location_refresh`), Tarhiim, and Adzan reliably while backgrounded. | Required |
| `"storage"` | Persists `UserSettings`, `DailyPrayerSchedule`, `ScheduledAlarmMeta`, and `AudioPlaybackState` in `chrome.storage.local`. | Required |
| `"offscreen"` | Hosts `src/offscreen/offscreen.html` for MV3 background HTML5 audio playback (`AUDIO_PLAYBACK`) and periodic `navigator.geolocation` (`GEOLOCATION`). | Required |
| `"geolocation"` | Reads device latitude/longitude (`navigator.geolocation`) to resolve the nearest Indonesian city and its Kemenag RI city ID. | Required (v1.2) |
| `"host_permissions"` | Single entry `https://api.myquran.com/*` for the MyQuran daily schedule sync (only the city ID and date are sent, never coordinates). | Required (online-first sync) |
| `"notifications"`, `"tabs"`, `"content_scripts"`, `"<all_urls>"` | Intentionally excluded to enforce zero desktop popups, zero tab snooping, and fast store compliance. | Prohibited |

---

## 5. Reliability, Security & Offline Guarantees

- **Stateless Worker Recovery:** On `chrome.runtime.onInstalled` and `chrome.runtime.onStartup`, the Service Worker reloads cached schedules (or refreshes/recalculates on date rollover) and re-registers every pending `chrome.alarms` entry cleanly.
- **Single Playback Lock (Anti-Overlap):** `offscreen.ts` terminates any running Tarhiim or preview audio cleanly before starting Adzan so tracks never layer over each other.
- **Strict Asset & Stream Hygiene:** All fonts and CSS design tokens live locally in `src/shared/styles.css` (100% CSP-safe without external CDN font fetches). Custom streaming URLs must pass `https:` validation (`validateHttpsAudioUrl`) and fall back automatically to bundled local `.wav` assets if unreachable.
- **Cross-Browser Portability:** Built exclusively on standard Chromium MV3 APIs (`alarms`, `storage`, `offscreen`, `runtime`) shared identically by Google Chrome and Microsoft Edge.
- **Local Coordinate Privacy & Resilience:** Device coordinates never leave the browser (zero third-party reverse geocoding requests); they are matched offline against 514 Indonesian regency/city centroids, and only the resulting Kemenag RI city ID and date are sent to `api.myquran.com`. The schedule is re-synced online on popup open, startup, install, midnight refresh, and every 60 minutes; a valid same-day `KEMENAG_ONLINE` cache is never downgraded, and `OFFLINE_ADHAN` is used only when sync fails or the device is outside Indonesia.
- **Reading Continuity:** The Shahih Hadith card shows only a concise summary, so no inline expansion state exists; the full text opens only in the **Tampilkan semua** modal.
