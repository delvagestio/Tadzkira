# Feature Traceability Map — Tadzkira (Phase 1 & Phase 2)

**Document Control**
- **Version:** 2.0
- **Owner:** Delva Gestio
- **Scope:** 3-Element Architectural Map (Feature Modules, Data Entities, Integrations) across Phase 1 & Phase 2
- **Last Updated:** 2026-12-09

---

## Part A — Phase 1 Traceability (`apps/browser-extension/`)

```mermaid
graph TD
    classDef modul fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20,stroke-width:2px
    classDef entitas fill:#E3F2FD,stroke:#1565C0,color:#0D47A1,stroke-width:2px
    classDef integrasi fill:#FFF3E0,stroke:#EF6C00,color:#E65100,stroke-width:2px

    U["User (Chrome / Edge)"]

    M_POP["Module: Minimalist Popup and Doa UI"]:::modul
    M_OPT["Module: Extension Options UI"]:::modul
    M_SCH["Module: Online Kemenag RI Schedule & Geolocation Engine"]:::modul
    M_ALM["Module: Stateless Service Worker Scheduler"]:::modul
    M_AUD["Module: Offscreen Audio & Geolocation Worker"]:::modul

    E_SET["Entity: UserSettings (chrome.storage.local)"]:::entitas
    E_DAY["Entity: DailyPrayerSchedule (chrome.storage.local)"]:::entitas
    E_META["Entity: ScheduledAlarmMeta (chrome.storage.local)"]:::entitas
    E_PLAY["Entity: AudioPlaybackState (chrome.storage.local)"]:::entitas
    E_FILE["Entity: CustomAudioFiles (IndexedDB)"]:::entitas

    I_GEO["Integration: Browser Geolocation API (Popup & Offscreen 60m)"]:::integrasi
    I_CITIES["Integration: Offline 514 ID City Labels + Kemenag City IDs (Haversine)"]:::integrasi
    I_KEMENAG["Integration: MyQuran Schedule API (Bimas Islam Kemenag RI data)"]:::integrasi
    I_OFFCALC["Integration: Offline Fallback Calculator (adhan Kemenag RI)"]:::integrasi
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
    M_SCH -->|"matches label and Kemenag city ID"| I_CITIES
    M_SCH -->|"syncs 5 prayer times online"| I_KEMENAG
    M_SCH -->|"falls back when sync fails"| I_OFFCALC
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

---

## Part B — Phase 2 Traceability (`apps/web/` + `apps/api/` + Android `.apk`)

### 1. Visual Architecture Graph

```mermaid
graph TD
    classDef modul fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20,stroke-width:2px
    classDef entitas fill:#E3F2FD,stroke:#1565C0,color:#0D47A1,stroke-width:2px
    classDef integrasi fill:#FFF3E0,stroke:#EF6C00,color:#E65100,stroke-width:2px

    U["Anonymous Worshiper (Web PWA / Android APK)"]
    ADM["Content Governance Admin (/admin)"]

    M_PRAY["Module: Prayer Schedule, Tarhiim/Adzan & 10k Hadith"]:::modul
    M_QUR["Module: Digital Al-Qur'an Tajweed Reader"]:::modul
    M_DOA["Module: Daily Supplications (Doa Harian)"]:::modul
    M_TQN["Module: Amaliah TQN PP Suryalaya & Tasbih"]:::modul
    M_MAU["Module: Maulid Nabi & Sholat Sunnah (Abah Anom)"]:::modul
    M_LOG["Module: Local Worship Log & Settings"]:::modul
    M_CMS["Module: Admin Content Verification CMS (Axum)"]:::modul

    E_LOCAL["Entity: Device IndexedDB (Prefs, Schedules, Audio, Bookmarks, Logs, Cache)"]:::entitas
    E_QUR["Entity: PostgreSQL quran_surahs & quran_ayahs"]:::entitas
    E_DUA["Entity: PostgreSQL daily_duas"]:::entitas
    E_SUR["Entity: PostgreSQL reference_sources & tqn_amaliah_contents"]:::entitas
    E_MSN["Entity: PostgreSQL maulid_guides & sunnah_prayer_guides"]:::entitas
    E_ADM["Entity: PostgreSQL admin_accounts, admin_sessions & content_revisions"]:::entitas

    I_GEO["Integration: Browser / Capacitor Geolocation + 514 ID Cities"]:::integrasi
    I_MQ["Integration: MyQuran Schedule API + Offline adhan Fallback"]:::integrasi
    I_AND["Integration: Capacitor Android Exact Alarm & Audio Bridge"]:::integrasi
    I_LPMQ["Integration: Bundled Kemenag LPMQ Font & 10k Hadith Shards"]:::integrasi
    I_SEED["Integration: Verified Quran & Doa Seed Dataset"]:::integrasi

    U --> M_PRAY
    U --> M_QUR
    U --> M_DOA
    U --> M_TQN
    U --> M_MAU
    U --> M_LOG
    ADM --> M_CMS

    M_PRAY --> I_GEO
    M_PRAY --> I_MQ
    M_PRAY --> I_AND
    M_PRAY --> I_LPMQ
    M_PRAY --> E_LOCAL

    M_QUR --> E_QUR
    M_QUR --> E_LOCAL
    M_QUR --> I_LPMQ
    M_DOA --> E_DUA
    M_DOA --> E_LOCAL
    M_TQN --> E_SUR
    M_TQN --> E_LOCAL
    M_MAU --> E_MSN
    M_MAU --> E_LOCAL
    M_LOG --> E_LOCAL

    M_CMS --> E_ADM
    M_CMS --> E_SUR
    M_CMS --> E_MSN
    M_CMS --> E_DUA
    I_SEED --> E_QUR
    I_SEED --> E_DUA
```

### 2. Phase 2 Module-to-Storage Traceability Matrix

| Module | Primary Responsibility | Server Storage (PostgreSQL) | Device Storage (IndexedDB) |
| :--- | :--- | :--- | :--- |
| **Prayer Schedule, Adzan & Hadith** | 5-time schedule (`KEMENAG_ONLINE` / `OFFLINE_ADHAN`), Tarhiim rules, 4-slot audio, 10k Shahih Hadith, Capacitor alarm bridge | None (pure client/public MyQuran) | `user_preferences`, `daily_prayer_schedule_cache`, `custom_audio_files` |
| **Digital Al-Qur'an Tajweed** | 114 Surahs, color-coded `tajweed_spans`, full-text search, local bookmarks | `quran_surahs`, `quran_ayahs` | `quran_bookmarks`, `offline_content_snapshots` |
| **Doa Harian** | Categorized daily supplications with LPMQ Arabic, Latin, and Indonesian translation | `daily_duas`, `reference_sources` | `offline_content_snapshots` |
| **Amaliah TQN PP Suryalaya** | *Dzikir Harian*, *Khataman*, *Manaqib* (`PP_SURYALAYA` strictly enforced) + Tasbih counter | `tqn_amaliah_categories`, `tqn_amaliah_contents`, `reference_sources` | `daily_worship_logs`, `offline_content_snapshots` |
| **Maulid & Sholat Sunnah (*Abah Anom*)** | Structured Maulid readings + Abah Anom Sunnah prayers (`PP_SURYALAYA` strictly enforced) | `maulid_guides`, `sunnah_prayer_guides`, `reference_sources` | `daily_worship_logs`, `offline_content_snapshots` |
| **Admin Governance CMS (`/admin`)** | Argon2id + `HttpOnly` cookie session, PP Suryalaya reference verification, revision audit trail | `admin_accounts`, `admin_sessions`, `content_revisions` | None |
