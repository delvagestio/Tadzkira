# Tadzkira — Ekstensi Browser Chrome & Edge (Tahap 1)

Ekstensi pengingat jadwal sholat 5 waktu, Sholawat Tarhiim, dan Adzan berbasis **Manifest V3** sehingga satu basis kode dapat berjalan langsung di **Google Chrome** dan **Microsoft Edge**.

## Struktur Folder
- `public/manifest.json` — Konfigurasi Manifest V3 izin minimal (`alarms`, `storage`, `offscreen`, dan `host_permissions` ke `https://api.myquran.com/*`).
- `public/icons/` — Sumber vektor tunggal `icon-16.svg` beserta hasil raster PNG (`icon-16.png`, `icon-48.png`, `icon-128.png`) yang dihasilkan lewat `npm run generate:assets`.
- `public/audio/` — Audio lokal bawaan (`tarhiim.wav`, `adzan-regular.wav`, `adzan-subuh.wav`, `doa-setelah-adzan.wav`).
  > **Catatan Audio Bawaan:** Empat berkas `.wav` bawaan saat ini berupa nada pengingat lembut (*placeholder*) agar ekstensi langsung berfungsi 100% offline. Anda dapat langsung menggantinya dengan rekaman Sholawat Tarhiim, Adzan Reguler, Adzan Subuh, dan Doa Setelah Adzan asli melalui fitur **Unggah File Pribadi** di halaman Pengaturan (`Options`) atau menimpa berkas di `public/audio/`.
- `src/background/` — Service Worker stateless (`chrome.alarms`) untuk penjadwalan otomatis di latar belakang.
- `src/offscreen/` — Offscreen Document (`chrome.offscreen`) khusus pemutar audio latar belakang Manifest V3.
- `src/popup/` — Tampilan minimalis saat ikon ekstensi diklik (jadwal 5 waktu, hitung mundur, kontrol audio cepat, dan teks Doa Setelah Adzan).
- `src/options/` — Halaman pengaturan lokasi kota/koordinat, koreksi menit (`-15..+15`), aturan Tarhiim (Subuh terkunci 10 menit; Dzuhur/Ashar/Maghrib 5–10 menit; Isya nonaktif), dan sumber audio.
- `src/core/` — Mesin jadwal sholat hibrida (API MyQuran v2 + cadangan `adhan` Kemenag RI), aturan Tarhiim, serta penyimpanan `chrome.storage.local` dan `IndexedDB`.
- `src/shared/` — Tipe data TypeScript, konstanta aturan, pesan runtime MV3, dan klien komunikasi UI.

## Verifikasi & Build Produksi
Jalankan perintah berikut di dalam `apps/browser-extension/`:
```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

## Cara Memuat di Chrome & Edge
1. Pastikan `npm run build` sudah menghasilkan folder `apps/browser-extension/dist/`.
2. Buka `chrome://extensions` (Chrome) atau `edge://extensions` (Edge).
3. Aktifkan **Developer mode**.
4. Klik **Load unpacked**, lalu pilih folder `apps/browser-extension/dist/`.
