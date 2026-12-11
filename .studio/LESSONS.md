# Catatan Review & Pembelajaran Mandiri AI

> Auto-generated from `.studio/lessons.json` | Total pelajaran: 14

### [Fase 1] Tahap 2 membangun Web PWA fullstack terlebih dahulu baru dibungkus menjadi APK Android via Capacitor
- **Kategori:** architecture | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Konsultasi awal Tahap 1: Web fullstack lebih dulu lalu wrapper .apk Android dari GitHub Actions
- **Perubahan Perilaku AI:** Pertahankan ekstensi browser Tahap 1 tetap terpisah dan siapkan Web PWA plus REST API sebelum wrapper Android GitHub Actions
- **Dicatat:** 2026-12-09T18:25:29.920Z

### [Fase 1] Seluruh konten Amaliah TQN PP Suryalaya dan Sholat Sunnah Abah Anom wajib merujuk sumber PP_SURYALAYA
- **Kategori:** guardrail | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Aturan sumber keagamaan TQN dan Sholat Sunnah Abah Anom harus resmi PP Suryalaya
- **Perubahan Perilaku AI:** Kunci otoritas PP_SURYALAYA dengan trigger PostgreSQL serta validasi Axum dan dilarang keras mengisi data tiruan
- **Dicatat:** 2026-12-09T18:25:29.994Z

### [Fase 1] Aplikasi bebas pendaftaran akun publik dengan seluruh catatan pribadi disimpan lokal di IndexedDB perangkat
- **Kategori:** architecture | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Keputusan arsitektur privasi dan akun pengguna pada PRD dan ERD Tahap 1
- **Perubahan Perilaku AI:** Jangan buat tabel user publik dan batasi autentikasi Argon2id hanya untuk satu admin pengelola CMS
- **Dicatat:** 2026-12-09T18:25:30.060Z

### [Fase 1] Artefak Tahap 1B flow.json, erd.json, dan lessons.json sempat terlewat sehingga tab board.html masih kosong
- **Kategori:** mistake | **Cakupan:** global | **Supermemory:** Lokal
- **Pemicu:** Koreksi pengguna sebelum Tahap 4: kembali ke Tahap 1B untuk membuat Flow, ERD, dan Review di board
- **Perubahan Perilaku AI:** Selalu lengkapi flow.json kiri-ke-kanan, erd.json berkomentar, dan catat koreksi lewat lesson add sebelum masuk ke koding
- **Dicatat:** 2026-12-09T18:25:30.131Z

### [Fase 2] Sempat muncul proyek Stitch duplikat dan halaman desain belum lengkap serta belum selaras sebelum berpindah tahap
- **Kategori:** mistake | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Koreksi pengguna Tahap 2A: abaikan Tadzkira Web PWA, selesaikan semua layar di Stitch 5610926580528398291, lalu selaraskan kode UI
- **Perubahan Perilaku AI:** Fokus hanya pada proyek Stitch pilihan pengguna, lengkapi semua layar desain, dan selaraskan tampilan kode sebelum ke backend
- **Dicatat:** 2026-12-09T18:25:30.203Z

### [Fase 3] Perintah cargo gagal karena PATH .cargo bin belum termuat di PowerShell baru dan berkas lingkungan bernama .env.txt
- **Kategori:** mistake | **Cakupan:** global | **Supermemory:** Lokal
- **Pemicu:** Laporan error screenshot cargo run --bin hash_password dan berkas .env.txt dari pengguna
- **Perubahan Perilaku AI:** Sertakan instruksi muat ulang PATH Cargo di Windows dan ubah .env.txt ke .env aman tanpa mencetak isi rahasia
- **Dicatat:** 2026-12-09T18:25:30.279Z

### [Fase 3] PostgreSQL homeserver berjalan aman pada localhost 5432 tanpa hak superuser CREATE EXTENSION pgcrypto
- **Kategori:** guardrail | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Deployment database PostgreSQL di homeserver Linux melalui Tailscale SSH dengan sudo-rs
- **Perubahan Perilaku AI:** Gunakan fungsi gen_random_uuid bawaan PostgreSQL 17, minta izin sebelum membuat role atau DB, dan pakai terowongan SSH sementara
- **Dicatat:** 2026-12-09T18:25:30.348Z

### [Fase 4] Seluruh modul Al-Quran, Doa, TQN PP Suryalaya, Maulid, Sholat Sunnah, dan CMS Admin terhubung via OpenAPI + TanStack Query dengan fallback IndexedDB
- **Kategori:** architecture | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Tahap 4 integrasi Web PWA ke Rust API dan penghapusan seluruh data dummy
- **Perubahan Perilaku AI:** Pertahankan seluruh panggilan endpoint memakai schema OpenAPI tergenerasi dan tangani empty state resmi tanpa menyisakan mock
- **Dicatat:** 2026-12-09T19:00:22.778Z

### [Fase 5] k6 5940 permintaan membaca API mencapai p95 44.59ms dengan 0% gagal; navigasi langsung #/admin perlu listener hashchange di App.tsx
- **Kategori:** guardrail | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Pengujian SPA hash route #/admin di agent-browser dan k6 load + audit keamanan Tahap 5
- **Perubahan Perilaku AI:** Tambahkan listener hashchange di App.tsx agar navigasi langsung ke #/admin selalu merender Panel Admin tanpa perlu reload penuh
- **Dicatat:** 2026-12-09T19:07:21.829Z

### [Fase 6] Seluruh pipeline Phase 2 selesai (27/27 task): Web PWA, Rust API, PostgreSQL terisi, pengujian E2E/k6, Android APK workflow, dan Docker Compose
- **Kategori:** architecture | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Tahap 6 penyelesaian Capacitor Android APK, Docker Compose homeserver, dan dokumentasi rilis
- **Perubahan Perilaku AI:** Jaga dokumentasi README, docs, GEMINI.md, serta .studio selalu selaras dengan hasil uji otomatis aktual sebelum rilis
- **Dicatat:** 2026-12-09T19:09:44.731Z

### [Fase 5] Fungsi formatClockHHmm memakai jam lokal OS sehingga uji jadwal sholat Indonesia gagal di runner CI bertipe UTC
- **Kategori:** mistake | **Cakupan:** global | **Supermemory:** Lokal
- **Pemicu:** Tadzkira CI gagal di ubuntu-latest (UTC) pada prayerSchedule.test.ts web-pwa dan browser-extension
- **Perubahan Perilaku AI:** Petakan zona waktu WIB/WITA/WIT dari kode kota Kemenag via Intl.DateTimeFormat di apps/web dan set TZ Asia/Jakarta di CI
- **Dicatat:** 2026-12-10T01:58:00.000Z

### [Fase 6] Action setup-android@v3 gagal dan memakai Node 20 deprecated, padahal runner ubuntu-latest sudah menyertakan Android SDK di ANDROID_HOME
- **Kategori:** mistake | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Build Tadzkira Android APK gagal di langkah android-actions/setup-android@v3 pada ubuntu-latest
- **Perubahan Perilaku AI:** Ganti ke actions v5 dan gunakan sdkmanager bawaan runner plus normalisasi CRLF gradlew sebelum assembleDebug
- **Dicatat:** 2026-12-10T01:58:30.000Z

### [Fase 6] Revisi UI/UX menyeluruh memperbaiki kontras mode gelap (--accent-ink), font offline Plus Jakarta Sans, safe-area Android EdgeToEdge, index 114 surah, pemilih 514 kota, step selector/undo Tasbih, dialog Escape/fokus, dan mengganti ikon bawaan Capacitor dengan logo resmi Tadzkira
- **Kategori:** architecture | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Tinjauan menyeluruh /impeccable (dual-agent Assessment A & B) dan ikon launcher Android APK Tadzkira
- **Perubahan Perilaku AI:** Selalu jalankan detektor impeccable serta uji penuh Web PWA + sync Capacitor sebelum membangun ulang Android APK
- **Dicatat:** 2026-12-10T03:05:00.000Z

### [Fase 6] Gabungan viewport-fit=cover + EdgeToEdge membuat Capacitor 9 SystemBars me-nol-kan padding DecorView di WebView>=140 sementara label tab bawah 2 kata terpotong
- **Kategori:** mistake | **Cakupan:** project | **Supermemory:** Lokal
- **Pemicu:** Uji perangkat Android nyata: WebView bertabrakan dengan jam/baterai atas dan tombol navigasi bawah, plus integrasi komponen shadcn/ui
- **Perubahan Perilaku AI:** Hapus viewport-fit=cover, set SystemBars insetsHandling=native + sync tema di Android, gunakan 1-kata tab seluler, dan pasang komponen Radix/shadcn/ui (Sheet, Tabs, Accordion, Dialog, Slider, Switch, Sonner)
- **Dicatat:** 2026-12-11T05:05:00.000Z
