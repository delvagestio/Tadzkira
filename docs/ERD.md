# Entity Relationship & Storage Schema — Tadzkira

**Document Control**
- **Version:** 1.2
- **Owner:** Delva Gestio
- **Scope:** Part A (Phase 1 Browser-Local Storage) & Part B (Phase 2 Conceptual Relational ERD)
- **Last Updated:** 2026-12-08

---

## Storage Architecture Decision (Why Phase 1 Uses No RDBMS)

Per project architecture governance, relational database schemas are designed before tables whenever an RDBMS is required. **Phase 1 explicitly does not use an RDBMS or backend database** because the Chrome & Edge extension is a local-first, single-user, zero-account local browser application. Persisting state through Chromium's native **`chrome.storage.local`** (lightweight JSON configuration/state) and **`IndexedDB`** (binary audio uploads) avoids server hosting overhead, eliminates user authentication risk, and guarantees instant offline availability. **Phase 2** (Part B) introduces a conceptual relational ERD for the fullstack mobile application, subject to review once Phase 1 passes manual QA.

---

## Part A — Phase 1 Local Browser Storage Schema (`apps/browser-extension/`)

Phase 1 partitions persistence across two standard Chromium storage APIs:
1. **`chrome.storage.local`** — stores structured settings, daily schedule cache, active alarm metadata, and current audio playback state under 4 explicit keys defined in `src/shared/constants.ts`:
   - `tadzkira_user_settings`
   - `tadzkira_daily_schedule`
   - `tadzkira_scheduled_alarms`
   - `tadzkira_audio_playback`
2. **`IndexedDB`** (`DB_NAME = "tadzkira-audio-db"`, `DB_VERSION = 1`, store `"custom_audio_files"`, `keyPath: "slot"`) — stores binary user-uploaded audio blobs up to `15 MB` per slot (`src/core/audioStorage.ts`).

### 1. Phase 1 Local Storage Relationship Diagram

```mermaid
erDiagram
    USER_SETTINGS ||--o{ CUSTOM_AUDIO_FILES : "references by slot"
    USER_SETTINGS ||--|| DAILY_PRAYER_SCHEDULE : "provides device coordinates"
    DAILY_PRAYER_SCHEDULE ||--o{ SCHEDULED_ALARM_META : "generates daily alarms"
    SCHEDULED_ALARM_META ||--o| AUDIO_PLAYBACK_STATE : "triggers active playback"
    CUSTOM_AUDIO_FILES ||--o| AUDIO_PLAYBACK_STATE : "streams blob when custom_idb"

    USER_SETTINGS {
        string id PK "Always 'default' (key: tadzkira_user_settings)"
        object location "latitude, longitude, displayLabel, nearestCityName, kemenagCityId, distanceKm, source, updatedAt, lastError"
        object tarhiimRules "Subuh=10 locked; Dzuhur/Ashar/Maghrib=5..10; Isya=off locked"
        object muteMap "Per-prayer boolean mute status"
        number volume "Global playback gain 0.0..1.0"
        object audioPrefs "Per-slot bundled | stream_https | custom_idb config"
        string updatedAt "ISO timestamp"
    }

    DAILY_PRAYER_SCHEDULE {
        string dateKey PK "YYYY-MM-DD (key: tadzkira_daily_schedule)"
        string locationLabel "Sekitar <City> or coordinate string"
        number latitude "Coordinates used for the schedule"
        number longitude "Coordinates used for the schedule"
        string hijriDate "Formatted Hijri date"
        string source "KEMENAG_ONLINE | OFFLINE_ADHAN"
        string kemenagCityId "Kemenag RI city ID used by MyQuran (absent outside Indonesia)"
        string syncError "Optional online sync failure message"
        object times "subuh, dzuhur, ashar, maghrib, isya (HH:mm)"
        string fetchedAt "ISO timestamp"
    }

    SCHEDULED_ALARM_META {
        string alarmName PK "Unique alarm ID (key: tadzkira_scheduled_alarms)"
        string prayer "subuh | dzuhur | ashar | maghrib | isya"
        string kind "tarhiim | adzan"
        string slot "tarhiim | adzan_regular | adzan_subuh | doa_adzan"
        number triggerAtMs "Epoch milliseconds for chrome.alarms"
        string dateKey FK "YYYY-MM-DD"
    }

    AUDIO_PLAYBACK_STATE {
        string id PK "Always 'current' (key: tadzkira_audio_playback)"
        boolean isPlaying "Active playback state"
        string prayer "subuh | dzuhur | ashar | maghrib | isya | test | null"
        string trackSlot "tarhiim | adzan_regular | adzan_subuh | doa_adzan | null"
        string sourceType "bundled | stream_https | custom_idb | null"
        string errorMessage "Optional sanitized error message"
        string startedAt "ISO timestamp or null"
    }

    CUSTOM_AUDIO_FILES {
        string slot PK "tarhiim | adzan_regular | adzan_subuh | doa_adzan"
        string fileName "Original uploaded filename"
        string mimeType "audio/mpeg | audio/mp3 | audio/ogg | audio/wav | audio/x-wav | audio/wave | audio/webm"
        number sizeBytes "File size in bytes (max 15728640)"
        blob audioBlob "Binary Blob persisted in IndexedDB tadzkira-audio-db"
        string uploadedAt "ISO timestamp"
    }
```

### 2. Phase 1 Validation Rules & Business Invariants

| Entity / Key | Enforced Business Rule (`src/core/` & `src/shared/`) |
| :--- | :--- |
| `USER_SETTINGS.tarhiimRules` | `subuh`: permanently `enabled: true, minutesBefore: 10, locked: true`. `dzuhur`, `ashar`, `maghrib`: toggleable `enabled`, clamped `5..10` min (default `7`). `isya`: permanently `enabled: false, minutesBefore: 0, locked: true`. |
| `USER_SETTINGS.location` | Stores valid finite `latitude`/`longitude` from `navigator.geolocation` (fallback to last saved coordinates or Jakarta `-6.2088, 106.8456`), offline Haversine `nearestCityName`/`distanceKm`/`kemenagCityId` from 514 Indonesian regencies/cities (`displayLabel` = `Sekitar <City>` and `kemenagCityId` set if `<= 150 km`, else coordinate string and no `kemenagCityId`), `source` (`geolocation` \| `cached` \| `default`), `updatedAt`, and optional `lastError`. Re-syncs the schedule online on every location trigger and re-registers alarms when the schedule changes. Normalization ignores legacy `cityId` and `offsetMinutes` fields during v1.2 migration. |
| `USER_SETTINGS.audioPrefs` | Each of the 4 slots (`tarhiim`, `adzan_regular`, `adzan_subuh`, `doa_adzan`) selects `bundled`, `stream_https` (validated `https:` URL with automatic fallback to `bundled`), or `custom_idb`. |
| `DAILY_PRAYER_SCHEDULE.source` | `"KEMENAG_ONLINE"` when synced from MyQuran (Bimas Islam Kemenag RI data) (`api.myquran.com/v2/sholat/jadwal/{kemenagCityId}/{date}`), or `"OFFLINE_ADHAN"` (`adhan` Kemenag RI calculation with `+2` min *ihtiyati*) only when the online sync fails without a valid same-day online cache or the device is outside Indonesia (`syncError` records the failure). |
| `CUSTOM_AUDIO_FILES` | Accepts non-empty `.mp3`, `.ogg`, `.wav`, or `.webm` files (`MAX_CUSTOM_AUDIO_BYTES = 15 MB`) stored in `IndexedDB` (`tadzkira-audio-db` / `custom_audio_files`). |

---

## Part B — Phase 2 Conceptual Relational ERD (Android `.apk`)

> **Governance Notice:** This relational schema is a **pre-implementation conceptual blueprint** for Phase 2 mobile development (`apps/mobile/`). No user tables, authentication flows, or migrations may be implemented without explicit user confirmation after Phase 1 manual QA is complete.

### 1. Conceptual Phase 2 ERD

```mermaid
erDiagram
    USERS ||--|| USER_PREFERENCES : "owns"
    USERS ||--o{ DAILY_WORSHIP_LOGS : "records"
    QURAN_SURAHS ||--|{ QURAN_AYAHS : "contains"
    REFERENCE_SOURCES ||--o{ TQN_AMALIAH_CONTENTS : "verifies"
    REFERENCE_SOURCES ||--o{ MAULID_GUIDES : "verifies"
    REFERENCE_SOURCES ||--o{ SUNNAH_PRAYER_GUIDES : "verifies"
    TQN_AMALIAH_CATEGORIES ||--|{ TQN_AMALIAH_CONTENTS : "groups"

    USERS {
        uuid id PK
        string name
        string email UK
        string created_at
    }

    USER_PREFERENCES {
        uuid id PK
        uuid user_id FK
        string city_id
        json tarhiim_rules
        json audio_prefs
        string updated_at
    }

    QURAN_SURAHS {
        int id PK "1..114"
        string name_arabic
        string name_latin
        string revelation_place
        int total_ayahs
    }

    QURAN_AYAHS {
        int id PK
        int surah_id FK
        int ayah_number
        text text_arabic
        json tajweed_spans "Tajweed rule markers per span"
        text translation_id
        string audio_url
    }

    REFERENCE_SOURCES {
        uuid id PK
        string authority_code "PP_SURYALAYA | OFFICIAL_VERIFIED"
        string title "Official book / maklumat / verified source title"
        string author_or_mursyid "e.g. Syekh Ahmad Shohibul Wafa Tajul Arifin (Abah Anom)"
        text verification_note
    }

    TQN_AMALIAH_CATEGORIES {
        string id PK "DAILY | WEEKLY | MONTHLY"
        string name "Dzikir Harian | Dzikir Khataman | Manaqib"
        string schedule_cycle "daily | weekly | monthly"
    }

    TQN_AMALIAH_CONTENTS {
        uuid id PK
        string category_id FK
        uuid reference_source_id FK "Must reference PP_SURYALAYA"
        int step_order
        string title
        text text_arabic
        text transliteration
        text translation_id
        int default_repeat_count
    }

    MAULID_GUIDES {
        uuid id PK
        uuid reference_source_id FK
        int section_order
        string title
        text text_arabic
        text translation_id
    }

    SUNNAH_PRAYER_GUIDES {
        uuid id PK
        uuid reference_source_id FK "Abah Anom mandate - PP Suryalaya"
        string prayer_name
        int rakaat_count
        string recommended_time
        text niat_and_procedure
    }

    DAILY_WORSHIP_LOGS {
        uuid id PK
        uuid user_id FK
        date log_date
        string item_type "SHOLAT | QURAN | DZIKIR_HARIAN | KHATAMAN | MANAQIB | SHOLAT_SUNNAH"
        string item_ref_id
        boolean completed
        string completed_at
    }
```

### 2. Phase 2 Data Integrity Principles
- **Mandatory Single-Source Authority Constraint:** Every row in `TQN_AMALIAH_CONTENTS` (*Dzikir Harian*, *Dzikir Khataman*, *Manaqib Tuan Syekh Abdul Qadir Jailani*) and `SUNNAH_PRAYER_GUIDES` (*Abah Anom* guidance) **MUST** hold a foreign key to `REFERENCE_SOURCES` where `authority_code = 'PP_SURYALAYA'`.
- **Cross-Platform Settings Compatibility:** `USER_PREFERENCES.tarhiim_rules` and `USER_PREFERENCES.audio_prefs` preserve schema parity with Phase 1 `USER_SETTINGS` so prayer reminder behavior stays identical across desktop and mobile.
