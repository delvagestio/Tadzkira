# Entity Relationship & Storage Schema — Tadzkira

**Document Control**
- **Version:** 2.0
- **Owner:** Delva Gestio
- **Scope:** Part A (Phase 1 Browser Extension Local Storage) & Part B (Phase 2 Fullstack PostgreSQL + Device IndexedDB)
- **Last Updated:** 2026-12-09

---

## Storage Architecture Decision

- **Phase 1 (`apps/browser-extension/`):** Uses zero backend RDBMS and partitions local state across `chrome.storage.local` and `IndexedDB` (`tadzkira-audio-db`).
- **Phase 2 (`apps/api/` + `apps/web/`):** Splits persistence deliberately by trust and privacy boundary:
  1. **PostgreSQL 17 + SQLx (`apps/api/`):** Stores verified reference content (Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid, Sholat Sunnah Abah Anom), source attribution (`reference_sources`), revision audit logs (`content_revisions`), and single-admin session state (`admin_accounts`, `admin_sessions`).
  2. **Device `IndexedDB` (`tadzkira-web-db` in `apps/web/`):** Stores all end-user personal data locally with zero login—prayer location preferences, Tarhiim/mute rules, custom audio uploads (`<= 15 MB`), Al-Qur'an bookmarks, Tasbih counters, daily worship logs, and offline API snapshots.

---

## Part A — Phase 1 Local Browser Storage Schema (`apps/browser-extension/`)

1. **`chrome.storage.local`** — keys defined in `src/shared/constants.ts`: `tadzkira_user_settings`, `tadzkira_daily_schedule`, `tadzkira_scheduled_alarms`, `tadzkira_audio_playback`.
2. **`IndexedDB`** (`DB_NAME = "tadzkira-audio-db"`, `DB_VERSION = 1`, store `"custom_audio_files"`, `keyPath: "slot"`).

```mermaid
erDiagram
    USER_SETTINGS ||--o{ CUSTOM_AUDIO_FILES : "references by slot"
    USER_SETTINGS ||--|| DAILY_PRAYER_SCHEDULE : "provides device coordinates"
    DAILY_PRAYER_SCHEDULE ||--o{ SCHEDULED_ALARM_META : "generates daily alarms"
    SCHEDULED_ALARM_META ||--o| AUDIO_PLAYBACK_STATE : "triggers active playback"
    CUSTOM_AUDIO_FILES ||--o| AUDIO_PLAYBACK_STATE : "streams blob when custom_idb"

    USER_SETTINGS {
        string id PK "Always 'default'"
        object location "coords, displayLabel, nearestCityName, kemenagCityId, distanceKm, source"
        object tarhiimRules "Subuh=10 locked; Dzuhur/Ashar/Maghrib=5..10; Isya=off locked"
        object muteMap "Per-prayer boolean mute status"
        number volume "Global playback gain 0.0..1.0"
        object audioPrefs "Per-slot bundled | stream_https | custom_idb config"
        string updatedAt "ISO timestamp"
    }

    DAILY_PRAYER_SCHEDULE {
        string dateKey PK "YYYY-MM-DD"
        string locationLabel "Sekitar City or coordinate string"
        number latitude "Schedule latitude"
        number longitude "Schedule longitude"
        string hijriDate "Formatted Hijri date"
        string source "KEMENAG_ONLINE | OFFLINE_ADHAN"
        string kemenagCityId "Kemenag RI city ID"
        string syncError "Optional sync failure note"
        object times "subuh, dzuhur, ashar, maghrib, isya"
        string fetchedAt "ISO timestamp"
    }

    SCHEDULED_ALARM_META {
        string alarmName PK "Unique alarm ID"
        string prayer "subuh | dzuhur | ashar | maghrib | isya"
        string kind "tarhiim | adzan"
        string slot "tarhiim | adzan_regular | adzan_subuh | doa_adzan"
        number triggerAtMs "Epoch ms"
        string dateKey FK "YYYY-MM-DD"
    }

    AUDIO_PLAYBACK_STATE {
        string id PK "Always 'current'"
        boolean isPlaying "Active playback flag"
        string prayer "Prayer name or test or null"
        string trackSlot "Audio slot or null"
        string sourceType "Source type or null"
        string errorMessage "Optional sanitized error"
        string startedAt "ISO timestamp or null"
    }

    CUSTOM_AUDIO_FILES {
        string slot PK "Audio slot key"
        string fileName "Original uploaded filename"
        string mimeType "Allowed audio MIME type"
        number sizeBytes "Max 15728640 bytes"
        blob audioBlob "Binary Blob in IndexedDB"
        string uploadedAt "ISO timestamp"
    }
```

---

## Part B — Phase 2 Fullstack Relational & Local Schema (`apps/api/` + `apps/web/`)

### 1. Server PostgreSQL 17 + SQLx Schema (`apps/api/`)

> **Security & Governance Notice:** There are **no public user tables** (`users` / `user_preferences` removed). Only `admin_accounts` (single env-bootstrapped owner) and `admin_sessions` exist for `/admin` content verification.

```mermaid
erDiagram
    ADMIN_ACCOUNTS ||--o{ ADMIN_SESSIONS : "holds sessions"
    ADMIN_ACCOUNTS ||--o{ CONTENT_REVISIONS : "authors changes"
    REFERENCE_SOURCES ||--o{ DAILY_DUAS : "verifies"
    REFERENCE_SOURCES ||--o{ TQN_AMALIAH_CONTENTS : "must enforce PP_SURYALAYA"
    REFERENCE_SOURCES ||--o{ MAULID_GUIDES : "verifies"
    REFERENCE_SOURCES ||--o{ SUNNAH_PRAYER_GUIDES : "must enforce PP_SURYALAYA"
    TQN_AMALIAH_CATEGORIES ||--|{ TQN_AMALIAH_CONTENTS : "groups"
    QURAN_SURAHS ||--|{ QURAN_AYAHS : "contains"

    ADMIN_ACCOUNTS {
        uuid id PK
        string email UK "Seeded from ADMIN_EMAIL env"
        text password_hash "Argon2id hash from ADMIN_PASSWORD_HASH env"
        string display_name
        timestamptz created_at
        timestamptz updated_at
    }

    ADMIN_SESSIONS {
        uuid id PK
        uuid admin_id FK
        string token_hash UK "SHA-256 hash of HttpOnly session cookie"
        string ip_address
        text user_agent
        timestamptz expires_at
        timestamptz created_at
    }

    REFERENCE_SOURCES {
        uuid id PK
        string authority_code "PP_SURYALAYA | KEMENAG_RI | OFFICIAL_VERIFIED"
        string title "Official book, maklumat, or dataset title"
        string author_or_mursyid "e.g. Syekh Ahmad Shohibul Wafa Tajul Arifin"
        text citation_details
        text verification_note
        boolean is_verified
        timestamptz created_at
    }

    QURAN_SURAHS {
        int id PK "1..114"
        string name_arabic
        string name_latin
        string name_translation_id
        string revelation_place
        int total_ayahs
    }

    QURAN_AYAHS {
        int id PK
        int surah_id FK
        int ayah_number
        text text_arabic
        text text_arabic_plain "Diacritic-stripped search text"
        jsonb tajweed_spans "Array of Tajweed rule offsets and classes"
        text transliteration_id
        text translation_id
        string audio_url
    }

    DAILY_DUAS {
        uuid id PK
        uuid reference_source_id FK
        string category
        int sort_order
        string title
        text text_arabic
        text transliteration_id
        text translation_id
        text benefit_note
        string status "draft | published"
        timestamptz updated_at
    }

    TQN_AMALIAH_CATEGORIES {
        string id PK "DAILY | WEEKLY | MONTHLY"
        string name "Dzikir Harian | Dzikir Khataman | Manaqib"
        string schedule_cycle "daily | weekly | monthly"
        int sort_order
    }

    TQN_AMALIAH_CONTENTS {
        uuid id PK
        string category_id FK
        uuid reference_source_id FK "Trigger/check enforces PP_SURYALAYA"
        int step_order
        string title
        text text_arabic
        text transliteration_id
        text translation_id
        int default_repeat_count
        string status "draft | published"
        timestamptz updated_at
    }

    MAULID_GUIDES {
        uuid id PK
        uuid reference_source_id FK
        string book_name
        int section_order
        string title
        text text_arabic
        text transliteration_id
        text translation_id
        string status "draft | published"
        timestamptz updated_at
    }

    SUNNAH_PRAYER_GUIDES {
        uuid id PK
        uuid reference_source_id FK "Trigger/check enforces PP_SURYALAYA"
        int sort_order
        string prayer_name
        int rakaat_count
        string recommended_time
        text niat_arabic
        text niat_latin
        text niat_translation_id
        text procedure_steps
        string status "draft | published"
        timestamptz updated_at
    }

    CONTENT_REVISIONS {
        uuid id PK
        uuid admin_id FK
        string entity_type "reference_source | tqn | maulid | sunnah | dua"
        uuid entity_id
        string action "create | update | publish | archive"
        jsonb snapshot_before
        jsonb snapshot_after
        timestamptz created_at
    }
```

### 2. Device-Local IndexedDB Schema (`tadzkira-web-db` in `apps/web/`)

| Store Name | Key Path | Stored Payload | Privacy / Sync Rule |
| :--- | :--- | :--- | :--- |
| `user_preferences` | `"default"` | Geolocation preference, Tarhiim rules (`Subuh` 10m locked, `Isya` off), mute map, volume, audio slot settings, font scale | Never sent to Tadzkira backend; exported/imported locally as JSON |
| `daily_prayer_schedule_cache` | `dateKey` (`YYYY-MM-DD`) | `KEMENAG_ONLINE` or `OFFLINE_ADHAN` schedule + Hijri date + `kemenagCityId` | Same-day online schedule never downgraded to offline |
| `custom_audio_files` | `slot` | User `.mp3`/`.ogg`/`.wav`/`.webm` blobs (`<= 15 MB` per slot) | 100% device-local binary blobs |
| `quran_bookmarks` | `id` | `surahId`, `ayahNumber`, `note`, `updatedAt` + last-read pointer | 100% device-local |
| `daily_worship_logs` | `dateKey` (`YYYY-MM-DD`) | Daily check-ins (`SHOLAT`, `QURAN`, `DZIKIR_HARIAN`, `KHATAMAN`, `MANAQIB`, `SHOLAT_SUNNAH`) + Tasbih counts | 100% device-local |
| `offline_content_snapshots` | `cacheKey` | Cached Surahs, Doa Harian, TQN Amaliah, Maulid, and Sholat Sunnah responses from `/api/v1/...` | Stale-while-revalidate via TanStack Query |

### 3. Phase 2 Data Integrity Invariants
- **Mandatory PP Suryalaya Source Enforcement:** PostgreSQL check constraint / trigger + Axum domain validation ensure every `TQN_AMALIAH_CONTENTS` and `SUNNAH_PRAYER_GUIDES` record references a `REFERENCE_SOURCES` row whose `authority_code = 'PP_SURYALAYA'`.
- **Immutable Admin Audit Trail:** Every admin mutation in `/api/v1/admin/...` runs inside a SQLx transaction that writes a `CONTENT_REVISIONS` record alongside the entity update.
- **Cross-Platform Settings Parity:** `user_preferences.tarhiimRules` and `audioPrefs` preserve 100% schema parity with Phase 1 `apps/browser-extension/`.
