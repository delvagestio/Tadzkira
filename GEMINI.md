# GEMINI.md — Tadzkira

> Kontrak ringkas untuk AI coding agent. Baca dokumen di *On-Demand Index* **hanya** saat relevan dengan task aktif agar hemat token.

## 1. Ringkasan Proyek & Tech Stack
- **Aplikasi:** Tadzkira — pengingat ibadah pribadi. Tahap 1 fokus pada ekstensi Chrome & Edge (jadwal sholat, Sholawat Tarhiim, Adzan); Tahap 2 aplikasi mobile Android `.apk` (Al-Qur'an Tajweed, Doa, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah amanat Abah Anom).
- **Stack Tahap 1 (`apps/browser-extension/`):** TypeScript, React, Tailwind CSS v4, Vite (build Manifest V3), `adhan` (cadangan hitung lokal Kemenag RI), `chrome.alarms`, `chrome.offscreen`, `chrome.storage.local`, `IndexedDB`, Vitest.

## 2. Build, Test & Lint Commands
Perintah berikut berlaku di dalam `apps/browser-extension/` (aktif setelah scaffolding proyek dibuat):
```bash
# Install dependencies
npm install

# Jalankan mode pengembangan (build watch untuk Load unpacked)
npm run dev

# Cek tipe, lint, unit test, dan build produksi sebelum menandai task selesai
npm run typecheck
npm run lint
npm test
npm run build
```

## 3. Konvensi Arsitektur & Standar Manifest V3
- **Stateless Service Worker:** Dilarang menyimpan state di variabel global `background/`; seluruh jadwal dan status wajib dibaca/ditulis via `chrome.storage.local`.
- **Penjadwalan:** Gunakan `chrome.alarms` (bukan `setTimeout`/`setInterval`).
- **Audio Latar Belakang:** Putar seluruh audio lewat `chrome.offscreen` (`src/offscreen/`), berkomunikasi dengan Service Worker melalui `chrome.runtime.sendMessage` dan selalu gunakan `async/await` (jangan `.then()`).
- **Aturan Tarhiim, Adzan, & Doa:**
  - Subuh: Tarhiim tepat `10` menit sebelum Adzan, lalu Adzan Subuh khusus (*Assholatu khoirum minannaum*), lalu otomatis putar Doa Setelah Adzan.
  - Dzuhur, Ashar, Maghrib: Tarhiim fleksibel `5–10` menit sebelum Adzan, lalu Adzan Reguler, lalu otomatis putar Doa Setelah Adzan.
  - Isya: Tanpa Tarhiim, langsung Adzan Reguler, lalu otomatis putar Doa Setelah Adzan.
- **UI Minimalis Tahap 1:** Popup menampilkan jadwal 5 waktu, hitung mundur, kontrol audio cepat, dan Doa Setelah Adzan. Tanpa notifikasi desktop dan tanpa badge angka di ikon toolbar.
- **Izin Minimal:** Cukup `alarms`, `storage`, `offscreen`, dan `host_permissions` spesifik domain API jadwal sholat (atau audio stream resmi yang dikonfigurasi).

## 4. Guardrails ("Jangan Lakukan Ini")
- ❌ **Aturan Mutlak Referensi TQN PP Suryalaya:** Untuk materi Amaliah TQN PP Suryalaya dan amanat Abah Anom (Tahap 2), **HANYA** ambil referensi resmi dari Pondok Pesantren Suryalaya. Dilarang mengambil referensi dari tempat lain.
- ❌ Jangan mengerjakan fitur di luar ruang lingkup Tahap 1 pada `docs/PRD.md` (patuhi bagian **Non-Goals**).
- ❌ Jangan mengubah tech stack, library utama, atau struktur monorepo tanpa izin eksplisit pengguna.
- ❌ Jangan hardcode API key, kredensial, atau data akun; jangan ubah skema/data akun atau autentikasi tanpa izin eksplisit pengguna.
- ❌ Jangan membuat `AGENTS.md` atau `CLAUDE.md` — gunakan `GEMINI.md` ini sebagai satu-satunya kontrak root.
- ❌ Jangan membaca semua file `docs/` sekaligus; muat hanya dokumen yang dibutuhkan task aktif.

## 5. On-Demand Knowledge Index
- `docs/README.md` — Indeks pusat dokumentasi produk, urutan baca, dan tata kelola (hub dokumentasi).
- `docs/PRD.md` — Tujuan, peta jalan 3 tahap, skenario fitur, acceptance criteria, dan Non-Goals.
- `docs/ERD.md` — Skema penyimpanan lokal Tahap 1 (`chrome.storage.local` + `IndexedDB`) dan ERD konseptual Tahap 2.
- `docs/feature-map.md` — Peta visual Modul Fitur, Entitas Data, dan Integrasi Eksternal.
- `docs/architecture.md` — Alur teknis Manifest V3, Offscreen Audio Engine, dan matriks izin.
- `docs/prompt-guide.md` — Prompt bertahap siap pakai untuk membangun ekstensi Tahap 1.
- `apps/browser-extension/README.md` — Struktur kode ekstensi dan cara memuat `dist/` di Chrome/Edge.
- `apps/mobile/README.md` — Ringkasan cakupan Tahap 2 mobile `.apk`.

## 6. Active Agent Skills
Muat skill berikut secara *on-demand* sesuai task yang dikerjakan:
- `chrome-extensions` — Saat menyusun `manifest.json`, Service Worker, Offscreen Document, dan messaging MV3.
- `frontend-tailwind` — Saat membangun UI `popup/` dan `options/`.
- `clean-code` & `security-basics` — Saat menulis logika `core/`, validasi URL audio streaming, dan penyimpanan lokal.
- `unit-testing` — Saat menulis tes untuk kalkulasi jadwal hibrida dan aturan Tarhiim.
- `local-prd-kanban` — Saat memecah `docs/PRD.md` menjadi papan task `.kanban/` sebelum koding.
