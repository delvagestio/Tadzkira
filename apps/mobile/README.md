# Tadzkira — Android `.apk` Wrapper Architecture (Phase 2)

> **Status:** Capacitor Android Project Synced (`apps/web/android/`) | **Strategy:** Browser-Based Fullstack Web PWA (`apps/web/` + `apps/api/`) wrapped into an Android `.apk` via **Capacitor** and **GitHub Actions** (`.github/workflows/android-apk.yml`).

---

## 1. Web-First to Android `.apk` Implementation

**Phase 2** builds the complete browser-based fullstack application first and packages its static PWA output (`apps/web/dist/`) into an installable Android `.apk` via **Capacitor**:

1. **Web PWA (`apps/web/`):** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + TanStack Query + `IndexedDB` (`tadzkira-web-db`).
2. **Backend API (`apps/api/`):** Rust + Axum + Tokio + PostgreSQL 17 + SQLx + `utoipa` OpenAPI 3.1.
3. **Android Wrapper (`apps/web/android/` + `src/core/nativeBridge.ts`):** Wraps `apps/web/dist/` and connects `@capacitor/local-notifications` (`SCHEDULE_EXACT_ALARM`, `POST_NOTIFICATIONS`, `WAKE_LOCK`) with three dedicated Android audio channels (`tarhiim.wav`, `adzan_subuh.wav`, `adzan_regular.wav` in `res/raw/`) and a rolling 7-day scheduler, plus `@capacitor/app` smart Back navigation and foreground resume sync, `@capacitor/haptics` for Tasbih feedback, `@capacitor/filesystem` + `@capacitor/share` for native JSON backup sharing, and `@capacitor/geolocation` for native GPS.
4. **Automated APK Builds:** `.github/workflows/android-apk.yml` builds and uploads `tadzkira-android-debug-apk` artifacts directly on GitHub Actions without needing local Android Studio setup.

---

## 2. Included Phase 2 Modules

1. **Prayer & Adzan Engine + 10k Shahih Hadith:** 100% parity with Phase 1 deterministic Tarhiim rules (Subuh 10m fixed -> *Adzan Subuh*; Dzuhur/Ashar/Maghrib 5–10m -> *Adzan Reguler*; Isya OFF -> *Adzan Reguler*; auto-*Doa Setelah Adzan*).
2. **Digital Al-Qur'an with Tajweed:** 114 Surahs, 6,236 Ayahs, color-coded UTF-16 Tajweed markers, LPMQ Isep Misbah font, Indonesian translation, full-text search, and local bookmarks.
3. **Daily Supplications (*Doa Harian*):** 108 verified entries synced from PostgreSQL and cached offline in `IndexedDB`.
4. **Amaliah TQN Pondok Pesantren Suryalaya:** *Dzikir Harian* (`DAILY`), *Dzikir Khataman* (`WEEKLY`), and *Manaqib* (`MONTHLY`) with persistent digital Tasbih counter.
5. **Maulid Nabi Muhammad S.A.W.:** Structured Arabic, transliteration, and Indonesian translation sections curated via `/admin`.
6. **Sunnah Prayer Guide (*Sholat Sunnah*):** Practices guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**, paired with a private device-local Daily Worship Log + JSON backup and single-admin CMS (`/admin`).

---

## 3. Non-Negotiable Content Governance Rule

All readings, litanies, sequences, and practices for **Amaliah TQN PP Suryalaya** and **Abah Anom** guidance **MUST** be sourced exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`), enforced at both the Axum validation and PostgreSQL trigger layers.
