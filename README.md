# Tadzkira

Aplikasi pengingat ibadah pribadi agar senantiasa beriman dan ingat kepada Allah S.W.T.

## Peta Jalan Pengembangan

1. **Tahap 1 — Ekstensi Browser Chrome & Edge (`apps/browser-extension/`)** *(Aktif saat ini)*
   - Pengingat jadwal sholat 5 waktu (Subuh, Dzuhur, Ashar, Maghrib, Isya) secara hibrida (API online Kemenag / MyQuran dengan cadangan hitung lokal Kemenag RI).
   - Sholawat Tarhiim sebelum Adzan:
     - **Subuh**: Tarhiim tepat 10 menit sebelum Adzan, diikuti Adzan Subuh khusus (*Assholatu khoirum minannaum*).
     - **Dzuhur, Ashar, Maghrib**: Tarhiim dapat diatur antara 5 sampai 10 menit sebelum Adzan, diikuti Adzan Reguler.
     - **Isya**: Tanpa Sholawat Tarhiim, langsung Adzan Reguler.
   - Pemutar audio hibrida (audio bawaan offline, streaming online, dan unggah file MP3/OGG pribadi), pengatur volume, dan tombol hentikan cepat.
   - Tampilan popup minimalis berisi jadwal 5 waktu, hitung mundur, kontrol audio cepat, dan teks Doa Setelah Adzan (tanpa notifikasi desktop dan tanpa badge angka ikon).
2. **Tahap 2 — Aplikasi Fullstack Mobile Android `.apk` (`apps/mobile/`)** *(Setelah Tahap 1 stabil)*
   - Al-Qur'an Digital beserta Tajweed, kumpulan doa, Amaliah TQN PP Suryalaya (Dzikir Harian, Dzikir Khataman, Manaqib Tuan Syekh Abdul Qadir Jailani), Tuntunan Maulid Nabi S.A.W., dan tuntunan sholat sunnah amanat Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom).
3. **Tahap 3 — Pengembangan Lanjutan**
   - Penambahan fitur lanjutan pada aplikasi mobile setelah Tahap 2 berjalan baik.

## Aturan Sumber Referensi TQN PP Suryalaya

Seluruh materi yang berkaitan dengan Amaliah TQN PP Suryalaya dan tuntunan amanat Abah Anom **HANYA** boleh mengambil referensi resmi dari Pondok Pesantren Suryalaya. Dilarang mengambil referensi dari tempat lain.

## Struktur Monorepo

```text
Tadzkira/
├── apps/
│   ├── browser-extension/   # Tahap 1: Ekstensi Chrome & Edge Manifest V3
│   └── mobile/              # Tahap 2: Aplikasi fullstack mobile (.apk)
├── docs/                    # Paket blueprint: PRD, ERD, Feature Map, Arsitektur, Prompt Guide
├── .agents/skills/          # Referensi skill pengembangan proyek
├── GEMINI.md                # Kontrak & panduan kerja AI coding agent
└── README.md                # Ringkasan repositori
```

## Dokumen Blueprint

- [GEMINI.md](./GEMINI.md) — Kontrak teknis ringkas dan indeks dokumen untuk AI agent.
- [docs/PRD.md](./docs/PRD.md) — Spesifikasi produk, skenario pengguna, dan Non-Goals.
- [docs/ERD.md](./docs/ERD.md) — Skema penyimpanan lokal Tahap 1 dan rancangan ERD konseptual Tahap 2.
- [docs/feature-map.md](./docs/feature-map.md) — Peta relasi Modul Fitur, Entitas Data, dan Integrasi Eksternal.
- [docs/architecture.md](./docs/architecture.md) — Arsitektur Manifest V3, alur alarm/offscreen audio, dan izin minimal.
- [docs/prompt-guide.md](./docs/prompt-guide.md) — Panduan prompt bertahap untuk mulai membangun ekstensi.
