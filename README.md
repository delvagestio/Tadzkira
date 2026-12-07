# Tadzkira

Aplikasi pengingat ibadah pribadi agar senantiasa beriman dan ingat kepada Allah S.W.T.

## Ringkasan Produk

Tadzkira dikembangkan bertahap mulai dari ekstensi browser Chrome & Edge untuk pengingat waktu sholat harian hingga aplikasi mobile Android `.apk` dengan modul ibadah lengkap.

## Fitur Tahap 1 (Ekstensi Chrome & Edge)

- **Jadwal Sholat Hibrida 5 Waktu:** Mengambil jadwal resmi dari API MyQuran per kota/kabupaten Indonesia dengan cadangan kalkulasi lokal `adhan` Kemenag RI saat offline.
- **Aturan Sholawat Tarhiim, Adzan, & Doa Setelah Adzan:**
  - **Subuh:** Tarhiim terkunci `10` menit sebelum Adzan Subuh khusus (*Assholatu khoirum minannaum*), lalu otomatis memutar Doa Setelah Adzan.
  - **Dzuhur, Ashar, Maghrib:** Tarhiim fleksibel `5–10` menit sebelum Adzan Reguler, lalu otomatis memutar Doa Setelah Adzan.
  - **Isya:** Tanpa Sholawat Tarhiim, langsung Adzan Reguler, lalu otomatis memutar Doa Setelah Adzan.
- **Sumber Audio Hibrida:** Mendukung audio bawaan lokal (offline), URL streaming HTTPS yang tervalidasi, dan unggah file audio pribadi (`MP3`, `OGG`, `WAV`, `WEBM`, maksimal 15 MB) ke `IndexedDB`.
- **Popup Minimalis & Halaman Pengaturan:** Popup menampilkan hitung mundur beserta progres siklus sholat aktif, jadwal 5 waktu dengan tombol bisukan cepat, kontrol audio cepat, dan Doa Setelah Adzan (Arab, Latin, terjemahan) tanpa notifikasi desktop dan tanpa badge angka ikon.

## Arsitektur Manifest V3 (`apps/browser-extension/`)

- **Stateless Service Worker (`src/background/index.ts`):** Mengelola `chrome.alarms`, sinkronisasi jadwal harian di `chrome.storage.local`, dan orkestrasi pemutaran audio tanpa state global mengambang.
- **Offscreen Audio Engine (`src/offscreen/`):** Memutar audio Sholawat Tarhiim, Adzan, dan Doa Setelah Adzan lewat `chrome.offscreen` serta meneruskan sinyal selesai untuk memicu Doa Setelah Adzan otomatis.
- **Izin Minimal (`public/manifest.json`):** Hanya memakai `alarms`, `storage`, `offscreen`, dan `host_permissions` untuk `https://api.myquran.com/*`.

## Cara Menjalankan, Menguji, dan Memuat Ekstensi

Jalankan perintah berikut di dalam folder `apps/browser-extension/`:

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

Untuk memuat ekstensi secara lokal di Chrome atau Edge:

1. Jalankan `npm run build` agar folder `apps/browser-extension/dist/` terbentuk.
2. Buka `chrome://extensions` atau `edge://extensions`, lalu aktifkan Developer mode.
3. Pilih Load unpacked dan arahkan ke `apps/browser-extension/dist/`.

## Peta Jalan Pengembangan

1. **Tahap 1 — Ekstensi Browser Chrome & Edge (`apps/browser-extension/`):** Implementasi inti selesai; kode UI dan desain sudah diperbarui sesuai standar aksesibilitas dan responsif.
2. **Tahap 2 — Aplikasi Mobile Android `.apk` (`apps/mobile/`):** Al-Qur'an Tajweed, kumpulan doa, Amaliah TQN PP Suryalaya (Dzikir Harian, Dzikir Khataman, Manaqib Tuan Syekh Abdul Qadir Jailani), Maulid Nabi S.A.W., dan sholat sunnah amanat Abah Anom.
3. **Tahap 3 — Pengembangan Lanjutan:** Penambahan fitur lanjutan pada aplikasi mobile setelah Tahap 2 berjalan stabil.

## Aturan Sumber Referensi TQN PP Suryalaya

Seluruh materi Amaliah TQN PP Suryalaya dan amanat Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom) **HANYA** boleh mengambil referensi resmi dari Pondok Pesantren Suryalaya. Dilarang mengambil referensi dari tempat lain.

## Struktur Monorepo

```text
Tadzkira/
├── apps/
│   ├── browser-extension/   # Tahap 1: Ekstensi Chrome & Edge Manifest V3
│   └── mobile/              # Tahap 2: Aplikasi fullstack mobile (.apk)
├── docs/                    # Blueprint: PRD, ERD, Feature Map, Arsitektur, Prompt Guide
├── .agents/skills/          # Referensi skill pengembangan proyek
├── .kanban/                 # Papan task lokal pengembangan Tahap 1
├── GEMINI.md                # Kontrak teknis & guardrails AI coding agent
└── README.md                # Ringkasan proyek
```

## Dokumen Blueprint

- [GEMINI.md](./GEMINI.md) — Kontrak teknis ringkas dan indeks dokumen untuk AI agent.
- [docs/PRD.md](./docs/PRD.md) — Spesifikasi produk, skenario pengguna, dan Non-Goals.
- [docs/ERD.md](./docs/ERD.md) — Skema penyimpanan lokal Tahap 1 dan rancangan ERD konseptual Tahap 2.
- [docs/feature-map.md](./docs/feature-map.md) — Peta relasi Modul Fitur, Entitas Data, dan Integrasi Eksternal.
- [docs/architecture.md](./docs/architecture.md) — Arsitektur Manifest V3, alur alarm/offscreen audio, dan izin minimal.
- [docs/prompt-guide.md](./docs/prompt-guide.md) — Panduan prompt bertahap untuk mulai membangun ekstensi.
