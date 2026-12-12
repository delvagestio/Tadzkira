# 03 — End-to-End User & Admin Flows

**Last Updated:** 2026-12-11  
**Scope:** Anonymous Worshiper Journeys & Single-Admin Verification Workflow

---

## 1. Anonymous Worshiper Core Flows (Zero Login)

### Flow A — Prayer Schedule, Tarhiim, Adzan & Android Notification Bridge
1. User opens Tadzkira in a desktop/mobile browser (`apps/web/`) or the installed Android `.apk` (`id.tadzkira.app`).
2. App resolves location via device geolocation (`navigator.geolocation`), last cached coordinates, manual selection from the 514 Indonesian city picker in **Settings**, or Jakarta fallback (`-6.2088, 106.8456`).
3. App matches the nearest Indonesian city offline (`<= 150 km`) and maps its Kemenag region to `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), or `Asia/Jayapura` (WIT) so schedule display stays independent of OS timezone bias.
4. App syncs daily times from MyQuran (`api.myquran.com`) or falls back seamlessly to offline `adhan` Kemenag RI calculation, storing preferences and mute flags in `IndexedDB` (`tadzkira-web-db`).
5. **In Browser PWA:** Plays foreground/active-tab Tarhiim, Adzan (`Adzan Subuh` vs `Adzan Reguler`), and auto-chains `Doa Setelah Adzan` across bundled, custom `<= 15 MB` IndexedDB audio, or HTTPS streams, while rotating 10,000 Shahih Hadiths every 5 minutes with a **Tampilkan semua** `Dialog` showing Arabic LPMQ text, transliteration, and translation.
6. **In Capacitor 9 Android `.apk`:** `nativeBridge.ts` schedules local notifications via `@capacitor/local-notifications` respecting user Tarhiim and per-prayer mute settings, while `SystemBars` handles native top/bottom edge insets and light/dark status bar syncing.

### Flow B — Digital Al-Qur'an with Tajweed & Local Bookmarks
1. User opens the **Al-Qur'an** tab (`QuranPage.tsx`) to browse all 114 Surahs or run keyword searches via `GET /api/v1/quran/search?q=...`.
2. App loads cached Surahs from `IndexedDB` immediately or fetches `GET /api/v1/quran/surahs/{id}` from the Rust Axum API and stores offline snapshots locally.
3. `TajweedText.tsx` renders each Ayah in official **LPMQ Isep Misbah** typography using UTF-16 character spans without breaking Arabic ligatures, accompanied by a `Sheet` drawer explaining Tajweed rules, `A-/A+` scale controls, and local bookmark saving.

### Flow C — Daily Supplications (*Doa Harian*) & *Maulid Nabi S.A.W.*
1. User switches between **Doa Harian** and **Maulid Nabi** via accessible Radix `Tabs` in `DoaMaulidPage.tsx`.
2. App fetches published items from `GET /api/v1/duas` (`108` verified seed items) and `GET /api/v1/maulid/sections`, caching snapshots in `IndexedDB` for offline reading with category/keyword filtering and mushaf typography cards.

### Flow D — Amaliah TQN PP Suryalaya (*Dzikir Harian*, *Khataman*, *Manaqib*)
1. User opens the **TQN** tab (`TqnAmaliahPage.tsx`) and selects *Dzikir Harian* (`DAILY`), *Dzikir Khataman* (`WEEKLY`), or *Manaqib Tuan Syekh Abdul Qadir Jailani* (`MONTHLY`).
2. `SuryalayaBadge.tsx` visibly displays the verified **Pondok Pesantren Suryalaya** attribution (`authority_code = 'PP_SURYALAYA'`), while ordered readings render alongside an interactive Tasbih counter featuring configurable step increments (`+1`, `+3`, `+10`, `+33`), undo, and local persistence.

### Flow E — *Sholat Sunnah (Abah Anom)* & Local Daily Worship Log (*Ibadahku*)
1. User opens **Ibadahku** (`IbadahkuPage.tsx`) to study *Sholat Sunnah* guides verified against PP Suryalaya (`GET /api/v1/sunnah-prayers`) and check off daily worship habits (5 daily prayers, Tilawah, Dzikir Harian, Khataman, Manaqib, Sholat Sunnah).
2. All check-ins and streak data stay local in `IndexedDB` with JSON backup export and confirmation-guarded restore (`AlertDialog`) plus `Sonner` toast feedback in **Settings**.

---

## 2. Single-Admin Content Governance Flow (`#/admin`)

1. Owner navigates directly to `#/admin` (`App.tsx` handles both initial hash load and `hashchange` events) to open `AdminPage.tsx`.
2. `POST /api/v1/admin/login` verifies credentials against `admin_accounts` (`ADMIN_EMAIL` + Argon2id `ADMIN_PASSWORD_HASH` synced from homeserver env), checks trusted `Origin`/`Referer`, enforces IP/account rate limiting, stores a SHA-256 session hash in `admin_sessions`, and sets an `HttpOnly; SameSite=Lax` cookie (`Secure` when `COOKIE_SECURE=true`).
3. Inside the CMS, the admin registers/reviews `reference_sources`, edits or publishes `tqn_amaliah_contents`, `sunnah_prayer_guides`, `maulid_guides`, and `daily_duas`, and previews LPMQ Arabic output live.
4. PostgreSQL triggers (`trg_tqn_pp_suryalaya`, `trg_sunnah_pp_suryalaya`) and Axum handlers reject any TQN or Sholat Sunnah mutation referencing a non-`PP_SURYALAYA` source, and every mutation records an immutable before/after JSONB snapshot in `content_revisions`.
