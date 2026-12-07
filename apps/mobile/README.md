# Tadzkira — Android Fullstack Mobile App (Phase 2)

> **Status:** Planned | **Phase Gate:** Locked until Phase 1 (`apps/browser-extension/`) passes manual Chrome & Edge verification (`M6b`) and stabilizes.

---

## Phase Gate Entry Criteria

Before initializing mobile implementation inside `apps/mobile/`:
1. Complete Phase 1 `M6b` manual QA in Google Chrome and Microsoft Edge (`Load unpacked`).
2. Confirm Phase 2 product scope, tech stack options, and conceptual ERD ([docs/ERD.md](../../docs/ERD.md) Part B) with the project owner.
3. Obtain explicit approval prior to implementing any user authentication, account schema, or database migrations.

---

## Planned Phase 2 Scope

1. **Mobile Prayer & Adzan Engine:** Preserves 100% parity with Phase 1 deterministic Tarhiim rules (Subuh 10 min fixed -> *Adzan Subuh*; Dzuhur/Ashar/Maghrib 5–10 min -> *Adzan Reguler*; Isya no Tarhiim -> *Adzan Reguler*; automatic *Doa Setelah Adzan*).
2. **Digital Al-Qur'an with Tajweed:** Surah/Ayah navigation, Indonesian translation, and Tajweed visual markers.
3. **Daily Supplications (*Doa Harian*):** Curated daily prayers synced for offline access.
4. **Amaliah Thoriqoh Qadiriyah Wan Naqsabandiyah (TQN) Pondok Pesantren Suryalaya:**
   - Daily Practice: *Dzikir Harian*
   - Weekly Practice: *Dzikir Khataman*
   - Monthly Practice: *Manaqib Tuan Syekh Abdul Qadir Jailani*
5. **Maulid Nabi Muhammad S.A.W. Guide:** Structured textual and transliteration reference.
6. **Sunnah Prayer Guide (*Sholat Sunnah*):** Practices guided by Guru Mursyid **Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom)**.

---

## Non-Negotiable Content Governance Rule

All readings, litanies, sequences, and practices for **Amaliah TQN PP Suryalaya** and **Abah Anom** guidance **MUST** be sourced exclusively from official **Pondok Pesantren Suryalaya** references. Incorporating or mixing unverified external sources is strictly prohibited.
