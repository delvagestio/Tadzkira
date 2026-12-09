# Tadzkira — Android `.apk` Wrapper Architecture (Phase 2)

> **Status:** Stage 1 Planning Complete | **Strategy:** Browser-Based Fullstack Web PWA (`apps/web/` + `apps/api/`) wrapped into an Android `.apk` via **Capacitor** and **GitHub Actions**.

---

## 1. Web-First to Android `.apk` Strategy

Instead of building a separate native-only Android codebase from scratch, **Phase 2** builds a complete browser-based fullstack application first and packages its static PWA output (`apps/web/dist/`) into an installable Android `.apk` using **Capacitor**:

1. **Web PWA (`apps/web/`):** Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + `IndexedDB` (`tadzkira-web-db`), served publicly over HTTPS from the owner's Linux homeserver.
2. **Backend API (`apps/api/`):** Rust + Axum + Tokio + PostgreSQL 17 + SQLx + `utoipa` OpenAPI 3.1.
3. **Android Wrapper (`apps/web/android/` via Capacitor):** Wraps `apps/web/dist/` and connects a native Android exact-alarm & audio playback bridge so Tarhiim, *Adzan Subuh*, *Adzan Reguler*, and *Doa Setelah Adzan* fire reliably even when the phone screen is locked or the app is closed.
4. **Automated APK Builds:** `.github/workflows/android-apk.yml` builds reproducible debug/signed `.apk` artifacts directly on GitHub without requiring heavy local Android SDK maintenance for every release.

---

## 2. Planned Phase 2 Scope (Initial Fullstack Release)

All 6 modules ship together in the initial fullstack release:
1. **Prayer & Adzan Engine + 10k Shahih Hadith:** 100% parity with Phase 1 deterministic Tarhiim rules (Subuh 10m fixed -> *Adzan Subuh*; Dzuhur/Ashar/Maghrib 5–10m -> *Adzan Reguler*; Isya OFF -> *Adzan Reguler*; auto-*Doa Setelah Adzan*).
2. **Digital Al-Qur'an with Tajweed:** 114 Surahs, 6,236 Ayahs, color-coded Tajweed markers, LPMQ Isep Misbah font, Indonesian translation, search, and local bookmarks.
3. **Daily Supplications (*Doa Harian*):** Verified dataset synced from PostgreSQL and cached offline in `IndexedDB`.
4. **Amaliah TQN Pondok Pesantren Suryalaya:** *Dzikir Harian* (daily), *Dzikir Khataman* (weekly), and *Manaqib Tuan Syekh Abdul Qadir Jailani* (monthly) with local Tasbih counter.
5. **Maulid Nabi Muhammad S.A.W.:** Structured Arabic, transliteration, and Indonesian translation sections.
6. **Sunnah Prayer Guide (*Sholat Sunnah*):** Practices guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**, paired with a private device-local Daily Worship Log and a single-admin verification CMS (`/admin`).

---

## 3. Non-Negotiable Content Governance Rule

All readings, litanies, sequences, and practices for **Amaliah TQN PP Suryalaya** and **Abah Anom** guidance **MUST** be sourced exclusively from official **Pondok Pesantren Suryalaya** references (`authority_code = 'PP_SURYALAYA'`). Incorporating or mixing unverified external sources is strictly prohibited and blocked at both the API validation and PostgreSQL constraint layers.
