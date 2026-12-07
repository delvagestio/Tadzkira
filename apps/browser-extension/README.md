# Tadzkira — Ekstensi Browser Chrome & Edge (Tahap 1)

Ekstensi pengingat jadwal sholat 5 waktu, Sholawat Tarhiim, dan Adzan berbasis **Manifest V3** sehingga satu basis kode dapat berjalan langsung di **Google Chrome** dan **Microsoft Edge**.

## Struktur Folder
- `public/icons/` — Ikon ekstensi ukuran `16x16`, `48x48`, dan `128x128` piksel.
- `public/audio/` — Audio lokal bawaan (Sholawat Tarhiim, Adzan Reguler, Adzan Subuh khusus *Assholatu khoirum minannaum*).
- `src/background/` — Service Worker (`chrome.alarms`) untuk penjadwalan otomatis di latar belakang tanpa menyimpan state di variabel memori.
- `src/offscreen/` — Offscreen Document (`chrome.offscreen`) khusus pemutar audio latar belakang karena Service Worker MV3 tidak memiliki akses pemutar audio.
- `src/popup/` — Tampilan minimalis saat ikon ekstensi diklik (jadwal 5 waktu, hitung mundur sholat berikutnya, kontrol audio cepat, dan teks Doa Setelah Adzan).
- `src/options/` — Halaman pengaturan lokasi kota/koordinat, koreksi menit, jeda Tarhiim (5–10 menit untuk Dzuhur/Ashar/Maghrib, tepat 10 menit untuk Subuh, nonaktif untuk Isya), serta unggah/tautan audio.
- `src/core/` — Pengambilan jadwal sholat hibrida (API Kemenag/MyQuran + cadangan hitung lokal Kemenag RI) dan penyimpanan (`chrome.storage.local` + `IndexedDB`).
- `src/shared/` — Tipe data TypeScript, konstanta waktu sholat, dan kontrak pesan antar komponen.

## Tech Stack Terkunci
- TypeScript, React, Tailwind CSS v4, Vite (build Manifest V3), `adhan` (fallback lokal offline), dan Vitest.

## Cara Memuat Hasil Build di Chrome & Edge (Setelah Kode Tersedia)
1. Masuk ke `apps/browser-extension/` lalu jalankan `npm install` dan `npm run build`.
2. Buka `chrome://extensions` (Chrome) atau `edge://extensions` (Edge).
3. Aktifkan **Developer mode**.
4. Klik **Load unpacked**, lalu pilih folder `apps/browser-extension/dist/`.
