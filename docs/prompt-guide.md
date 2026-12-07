# Panduan Prompt Vibe Coding — Tadzkira (Tahap 1)

Gunakan prompt di bawah ini secara berurutan agar AI bekerja sesuai blueprint di `GEMINI.md` dan folder `docs/`.

---

## Langkah 1 — Setup Fondasi Proyek Ekstensi (M1)
> "Baca `GEMINI.md`, `docs/PRD.md`, dan `docs/architecture.md`. Tolong siapkan proyek awal ekstensi Chrome dan Edge Manifest V3 di `apps/browser-extension/` menggunakan TypeScript, React, Tailwind CSS v4, dan Vite. Buat `manifest.json` dengan izin minimal (`alarms`, `storage`, `offscreen`), ikon ukuran 16/48/128 piksel, dan pastikan `npm run build` menghasilkan folder `dist/` yang bisa dimuat lewat Load unpacked."

## Langkah 2 — Bangun Tampilan Popup & Options Dulu (M5 - Mock Data)
> "Baca `docs/PRD.md` bagian Fitur 4 dan Non-Goals. Buat tampilan `src/popup/` (jadwal 5 waktu, hitung mundur, kontrol audio cepat dengan tombol hentikan + slider volume, dan panel Doa Setelah Adzan) serta `src/options/` (kota/koordinat, koreksi menit, aturan Tarhiim Subuh 10 menit / Dzuhur-Ashar-Maghrib 5-10 menit / Isya nonaktif, dan sumber audio offline/stream/upload) memakai mock data dulu agar bisa saya tinjau tampilannya."

## Langkah 3 — Implementasi Mesin Jadwal Sholat Hibrida & Penyimpanan (M2)
> "Baca `docs/ERD.md` Bagian A dan `docs/feature-map.md`. Implementasikan modul `src/core/` untuk mengambil jadwal sholat dari API online MyQuran/Kemenag, menyimpannya di `chrome.storage.local`, serta fallback otomatis ke kalkulator lokal `adhan` metode Kemenag RI saat offline. Tambahkan unit test Vitest untuk aturan Tarhiim dan fallback offline."

## Langkah 4 — Implementasi Service Worker Alarms & Offscreen Audio (M3 & M4)
> "Baca `docs/architecture.md` dan skill `chrome-extensions`. Implementasikan `src/background/` (stateless Service Worker memakai `chrome.alarms`) dan `src/offscreen/` (pemutar audio latar belakang yang mendukung audio bawaan lokal, stream HTTPS dengan fallback lokal, dan file unggahan pribadi di `IndexedDB`), lalu sambungkan ke Popup dan Options."

## Langkah 5 — Verifikasi & Uji Coba di Chrome / Edge (M6)
> "Jalankan `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build` di `apps/browser-extension/`. Perbaiki jika ada error sampai semua lolos, lalu pandu saya langkah demi langkah memuat folder `dist/` di Chrome dan Edge untuk menguji Tarhiim, Adzan Subuh, Adzan Reguler, serta tombol Hentikan."

## Langkah 6 — Transisi ke Tahap 2 Mobile (.apk)
> "Ekstensi Chrome dan Edge Tahap 1 sudah stabil dan teruji. Sekarang baca `docs/PRD.md` dan `docs/ERD.md` Bagian B untuk mulai merancang serta membangun Tahap 2 Aplikasi Mobile Android `.apk` di `apps/mobile/`. Ingat aturan mutlak: seluruh materi Amaliah TQN PP Suryalaya dan amanat Abah Anom HANYA diambil dari referensi resmi Pondok Pesantren Suryalaya."
