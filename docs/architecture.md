# Technical Architecture — Tadzkira (Phase 1 MV3 & Phase 2 Fullstack PWA / APK)

**Document Control**
- **Version:** 2.0
- **Owner:** Delva Gestio
- **Scope:** Part A (`apps/browser-extension/` MV3) & Part B (`apps/web/`, `apps/api/`, `deploy/`, Capacitor Android `.apk`)
- **Last Updated:** 2026-12-09

---

## Part A — Phase 1: Chrome & Edge Manifest V3 Extension (`apps/browser-extension/`)

### 1. Locked Phase 1 Tech Stack & Rationale

Verified directly against `apps/browser-extension/package.json` and `public/manifest.json`:

| Layer | Selected Technology | Rationale |
| :--- | :--- | :--- |
| **Extension Standard** | Chromium Manifest V3 | Single standards-compliant codebase for both Google Chrome and Microsoft Edge. |
| **UI & Language** | TypeScript `^5.7.3` + React `^19.0.0` + Tailwind CSS `^4.0.0` | Compile-time message/state safety, modular UI views, and zero external CSS runtime dependencies. |
| **Build Pipeline** | Vite (`@vitejs/plugin-react` `^4.3.4`, `@tailwindcss/vite`) | Multi-entry bundling for `popup`, `options`, `offscreen`, and `background` into `dist/`. |
| **Prayer Calculation** | `adhan` `^4.4.3` + Browser Geolocation API | Online-first MyQuran (Bimas Islam Kemenag RI data) schedule sync (`api.myquran.com` by `kemenagCityId`) with offline `adhan` Kemenag RI fallback, paired with a local 514 Indonesian regency/city Haversine dataset. |
| **Persistence** | `chrome.storage.local` + `IndexedDB` | Fast JSON state in `chrome.storage.local`; binary user audio uploads (`<= 15 MB`) in `IndexedDB`. |
| **Automated QA** | Vitest `^3.0.5` + ESLint `^10.16.0` | Deterministic unit testing (`41/41` passing across 5 suites) and React hooks linting. |

### 2. Minimal Permissions Matrix (`apps/browser-extension/public/manifest.json`)

| Permission / Field | Exact Purpose | Status |
| :--- | :--- | :--- |
| `"alarms"` | Schedules daily refresh, 60-minute periodic location check, Tarhiim, and Adzan reliably while backgrounded. | Required |
| `"storage"` | Persists settings, daily schedule cache, alarm metadata, and playback state in `chrome.storage.local`. | Required |
| `"offscreen"` | Hosts `src/offscreen/offscreen.html` for MV3 background audio playback (`AUDIO_PLAYBACK`) and periodic `navigator.geolocation` (`GEOLOCATION`). | Required |
| `"geolocation"` | Reads device coordinates to resolve the nearest Indonesian city and its Kemenag RI city ID. | Required (v1.2) |
| `"host_permissions"` | Single entry `https://api.myquran.com/*` for MyQuran daily schedule sync (only city ID and date sent). | Required |
| `"notifications"`, `"tabs"`, `"content_scripts"`, `"<all_urls>"` | Intentionally excluded to enforce zero desktop popups and zero tab snooping. | Prohibited |

### 3. Stateless Service Worker & Single Offscreen Document Sequence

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
    OF-->>SW: "Return coordinates or fallback error"
    SW->>ST: "Save updated location and label"
    SW->>KM: "GET /v2/sholat/jadwal/{kemenagCityId}/{date}"
    alt "Online sync succeeds"
        KM-->>SW: "MyQuran prayer times"
        SW->>ST: "Save KEMENAG_ONLINE schedule & re-register alarms"
    else "Offline, timeout, or outside Indonesia"
        SW->>ST: "Keep same-day online cache, else save OFFLINE_ADHAN fallback"
    end
    AL->>SW: "Prayer alarm fires (tarhiim or adzan)"
    SW->>OF: "Send PLAY_AUDIO (slot, sourceType, url, volume)"
    OF->>IDB: "Load custom Blob if custom_idb"
    OF-->>SW: "Emit OFFSCREEN_AUDIO_ENDED -> auto-play doa_adzan"
```

---

## Part B — Phase 2: Fullstack Web PWA, Rust API, & Capacitor Android `.apk`

### 1. Locked 7-Layer Phase 2 Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **1. Frontend (`apps/web/`)** | Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + Capacitor Android | Browser-first PWA reusing Phase 1 core modules & LPMQ font; compiles into static web bundle and Android `.apk`. |
| **2. Backend (`apps/api/`)** | Rust + Axum + Tokio | Ultra-low memory (~15–30 MB RSS) for the owner's Linux homeserver, strict compile-time safety, fast search. |
| **3. Database (`apps/api/`)** | PostgreSQL 17 + SQLx | Compile-time checked SQL queries, JSONB Tajweed spans, Arabic/Indonesian full-text search, strict FKs (`PP_SURYALAYA`). |
| **4. Backend API Layer** | REST JSON (`/api/v1/...`) + `utoipa` OpenAPI 3.1 | Versioned endpoints with auto-generated OpenAPI schema. |
| **5. Integration (`apps/web/`)** | TanStack Query + `openapi-typescript` + `IndexedDB` (`tadzkira-web-db`) + Zod | End-to-end typed REST client + offline-first content caching + device-local user logs/bookmarks. |
| **6. Testing & Verification** | Vitest + `cargo test` + `agent-browser` + `k6` + Admin Security Audit | Automated unit, DB integration, live browser QA (on permission), load testing, and admin hardening checks. |
| **7. Deploy & Release (`deploy/`)** | Linux Homeserver Docker Compose + Custom Domain TLS + GitHub Actions Android `.apk` | Self-hosted `postgres` + `api` + `web` behind owner's reverse proxy, plus automated Capacitor APK builds. |

### 2. Phase 2 Deployment & Runtime Topology

```mermaid
flowchart LR
    subgraph Client ["User Devices"]
        BR["Desktop & Mobile Web Browser (PWA)"]
        APK["Android .apk (Capacitor WebView + Native Alarm Bridge)"]
    end

    subgraph Homeserver ["Linux Homeserver (Custom Domain HTTPS)"]
        RP["Reverse Proxy / TLS Termination"]
        NGX["Nginx Container (apps/web static PWA)"]
        AX["Rust Axum API Container (apps/api)"]
        PG[("PostgreSQL 17 Container")]
    end

    EXT["MyQuran Schedule API (api.myquran.com)"]
    GHA["GitHub Actions (Capacitor APK Builder)"]

    BR -->|"HTTPS"| RP
    APK -->|"HTTPS"| RP
    BR -->|"Prayer sync (cityId + date)"| EXT
    APK -->|"Prayer sync (cityId + date)"| EXT
    RP -->|"Static PWA & /"| NGX
    RP -->|"/api/v1/*"| AX
    AX -->|"SQLx pool"| PG
    GHA -.->|"Builds signed/debug .apk"| APK
```

### 3. Background Audio Parity: Browser PWA vs. Capacitor Android `.apk`

- **Browser PWA Limitation:** Standard mobile/desktop web pages cannot reliably wake suspended browser tabs to play audio when a phone screen is locked. In pure browser mode, Tarhiim/Adzan plays reliably while the tab/PWA is active, and displays an honest helper banner recommending installing the Android `.apk` for screen-locked alarms.
- **Capacitor Android `.apk` Bridge:** Uses a native Android alarm & audio bridge (`ExactAlarm` / local notification channel + foreground media playback) scheduled whenever prayer times or Tarhiim rules update, ensuring Subuh Tarhiim, *Adzan Subuh*, *Adzan Reguler*, and *Doa Setelah Adzan* execute reliably even when the screen is off.

### 4. Single-Admin Security Boundaries (`apps/api/`)

- **Zero Public Sign-Up:** No `/register` or public user-session endpoints exist.
- **Argon2id + `HttpOnly` Cookies:** Admin account is bootstrapped at API startup from `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` env vars. Login verifies Argon2id, enforces per-IP/account rate limits, persists a SHA-256 session token hash in `admin_sessions`, and returns `HttpOnly; SameSite=Lax; Secure` cookies.
- **CSRF & Origin Guard:** All `POST`/`PUT`/`PATCH`/`DELETE` routes under `/api/v1/admin/*` validate `Origin`/`Referer` against the configured custom domain allowlist.
- **Content Integrity Guard:** SQLx transactions reject any `TQN_AMALIAH_CONTENTS` or `SUNNAH_PRAYER_GUIDES` write whose `reference_source_id` does not resolve to `authority_code = 'PP_SURYALAYA'`.
