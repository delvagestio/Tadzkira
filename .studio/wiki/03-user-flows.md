# 03 — End-to-End User & Admin Flows

**Last Updated:** 2026-12-09  
**Scope:** Anonymous Worshiper Journeys & Single-Admin Verification Workflow

---

## 1. Anonymous Worshiper Core Flows (Zero Login)

### Flow A — Automatic Prayer Schedule, Tarhiim, Adzan & Background Android Bridge
1. User opens Tadzkira in a desktop/mobile browser or installed Android `.apk`.
2. App requests browser/device geolocation (`navigator.geolocation` or Capacitor Geolocation). If denied, it falls back cleanly to the last saved coordinates or Jakarta (`-6.2088, 106.8456`) with a compact warning banner and **Coba lagi** button.
3. App matches the nearest of the 514 Indonesian cities offline (Haversine `<= 150 km`) and fetches the daily schedule from MyQuran (`api.myquran.com` via `kemenagCityId`), falling back automatically to offline `adhan` Kemenag RI calculation if offline or outside Indonesia.
4. App saves the schedule and Tarhiim/mute preferences locally in `IndexedDB`.
5. **In Browser PWA:** Plays foreground/active-tab Tarhiim, Adzan (`Adzan Subuh` vs `Adzan Reguler`), and auto-chains `Doa Setelah Adzan` with clear notice that browser background playback requires an active tab or Android `.apk` install.
6. **In Capacitor Android `.apk`:** Registers native Android scheduled alarms for Tarhiim and Adzan so audio triggers even when the screen is off or the app is closed.

### Flow B — Digital Al-Qur'an with Tajweed & Local Bookmarks
1. User opens the **Al-Qur'an** section and searches by Surah name, Arabic/Latin text, or Indonesian translation keyword.
2. App serves cached Surahs immediately from `IndexedDB` or fetches from `GET /api/v1/quran/surahs/{id}` (Rust Axum + PostgreSQL) and caches the Surah offline.
3. Each Ayah renders in official **LPMQ Isep Misbah** typography with color-coded Tajweed spans (`tajweed_spans`), optional Latin transliteration, Indonesian translation, and 1-tap bookmarking saved locally in `IndexedDB`.

### Flow C — Daily Supplications (*Doa Harian*)
1. User browses categorized daily supplications (`GET /api/v1/duas`) populated from the verified seed dataset.
2. App caches all viewed/synced *Doa Harian* items in `IndexedDB` so they remain readable offline without network access.

### Flow D — Amaliah TQN PP Suryalaya (*Dzikir Harian*, *Khataman*, *Manaqib*)
1. User opens the **Amaliah TQN PP Suryalaya** hub and selects *Dzikir Harian* (daily), *Dzikir Khataman* (weekly), or *Manaqib Tuan Syekh Abdul Qadir Jailani* (monthly).
2. Each view displays an explicit official source attribution badge (**Pondok Pesantren Suryalaya**), ordered steps, Arabic LPMQ text, transliteration, Indonesian translation, and an interactive Tasbih/repeat counter persisted locally in `IndexedDB`.
3. Only records published with `authority_code = 'PP_SURYALAYA'` appear in the public API response.

### Flow E — Maulid Nabi S.A.W., Sholat Sunnah (Abah Anom), & Local Worship Log
1. User opens **Maulid Nabi Muhammad S.A.W.** for ordered sections or **Sholat Sunnah (Abah Anom)** for step-by-step *niat*, *rakaat* count, recommended times, and procedures verified against PP Suryalaya sources.
2. User marks completed daily worship items (5 prayers, Tilawah, Dzikir Harian, Khataman, Manaqib, Sholat Sunnah) in the **Daily Worship Log**, stored 100% locally in `IndexedDB` with optional local JSON export/backup.

---

## 2. Single-Admin Content Governance Flow (`/admin`)

1. Owner navigates to `/admin` on the web app and signs in using the single fixed admin credential configured via homeserver environment variables (`ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`).
2. `POST /api/v1/admin/login` verifies the Argon2id hash, enforces IP/account rate limiting, creates a row in `admin_sessions`, and sets an `HttpOnly`, `SameSite=Lax`, `Secure` session cookie.
3. Inside the Admin Panel, the owner:
   - Registers or audits official source citations in `reference_sources` (enforcing `authority_code = 'PP_SURYALAYA'` for all TQN Amaliah and Sholat Sunnah Abah Anom entries).
   - Creates, edits, previews (including LPMQ Arabic rendering), and publishes `tqn_amaliah_contents`, `sunnah_prayer_guides`, and `maulid_guides`.
   - Reviews immutable audit history in `content_revisions` before publishing updates live to users.
4. Every write request validates Origin/CSRF headers and active `admin_sessions` expiry before touching PostgreSQL.
