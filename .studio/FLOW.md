# Alur Sistem & Pengguna

> Auto-generated from `.studio/flow.json` | Visual interaktif: `.studio/board.html`

## Alur Arsitektur Sistem Tadzkira (System Flow)
Gambaran lengkap perjalanan permintaan dari antarmuka pengguna Web PWA maupun Ekstensi Browser hingga penyimpanan lokal perangkat dan database PostgreSQL 17.

```mermaid
flowchart LR
    web_pwa["Web PWA & Android APK\n(React 19 + Capacitor)"]
    browser_ext["Ekstensi Browser (Tahap 1)\n(Chrome / Edge MV3)"]
    https_proxy["Reverse Proxy HTTPS\n(Domain Kustom Homeserver)"]
    local_idb["Penyimpanan Lokal Perangkat\n(IndexedDB tadzkira-web-db)"]
    axum_api["Server Backend Rust Axum\n(apps/api · REST + OpenAPI 3.1)"]
    myquran_sync["Sinkronisasi Jadwal Sholat\n(MyQuran Kemenag RI + Adhan Offline)"]
    security_guard["Penjaga Keamanan & Otoritas\n(Argon2id + CSRF + Trigger PP Suryalaya)"]
    public_endpoints["Endpoint Konten Publik\n(/api/v1/quran, /duas, /tqn, /maulid, /sunnah)"]
    admin_cms_api["Endpoint CMS Admin Tunggal\n(/api/v1/admin/* + Audit Revisi)"]
    postgres_db["Database PostgreSQL 17\n(114 Surah, 6236 Ayat, 108 Doa, TQN & Revisi)"]
    static_assets["Aset Offline & Audio\n(Font LPMQ, 10k Hadits JSON, Audio Adzan)"]
    web_pwa -->|"HTTPS"| https_proxy
    web_pwa -->|"Simpan Lokal"| local_idb
    web_pwa -->|"Jadwal"| myquran_sync
    browser_ext -->|"Alarm"| myquran_sync
    browser_ext -->|"Font & Audio"| static_assets
    https_proxy -->|"Teruskan"| axum_api
    axum_api -->|"Validasi"| security_guard
    security_guard -->|"Baca"| public_endpoints
    security_guard -->|"Sesi Admin"| admin_cms_api
    public_endpoints -->|"Query Baca"| postgres_db
    admin_cms_api -->|"Transaksi + Audit"| postgres_db
    web_pwa -->|"Aset Statis"| static_assets
```

| Kotak | Komponen | Maksud Sederhana |
| --- | --- | --- |
| Web PWA & Android APK | React 19 + Capacitor | Aplikasi web utama pengguna yang dapat dipasang sebagai PWA di browser serta dibungkus menjadi aplikasi Android melalui Capacitor. |
| Ekstensi Browser (Tahap 1) | Chrome / Edge MV3 | Ekstensi pengingat waktu sholat dan pemutar adzan otomatis di browser desktop yang tetap berjalan terpisah dan utuh. |
| Reverse Proxy HTTPS | Domain Kustom Homeserver | Gerbang pengaman SSL di homeserver Linux yang mengenkripsi seluruh lalu lintas pengguna sebelum masuk ke server API. |
| Penyimpanan Lokal Perangkat | IndexedDB tadzkira-web-db | Brankas lokal di perangkat pengguna untuk menyimpan pengaturan lokasi, audio kustom, bookmark ayat, tasbih, dan catatan ibadah tanpa login. |
| Server Backend Rust Axum | apps/api · REST + OpenAPI 3.1 | Layanan server berkecepatan tinggi berbasis Rust yang melayani konten keagamaan terverifikasi dan panel kurasi admin. |
| Sinkronisasi Jadwal Sholat | MyQuran Kemenag RI + Adhan Offline | Mengambil jadwal sholat resmi Kemenag RI saat online dan otomatis menghitung jadwal secara offline memakai rumus astronomi jika internet terputus. |
| Penjaga Keamanan & Otoritas | Argon2id + CSRF + Trigger PP Suryalaya | Lapisan pemeriksaan kata sandi Argon2id, pembatasan login gagal, verifikasi Origin CSRF, dan penjaga otoritas resmi PP Suryalaya. |
| Endpoint Konten Publik | /api/v1/quran, /duas, /tqn, /maulid, /sunnah | Jalur pembacaan data Al-Qur'an bertajweed, 108 doa harian, amaliah TQN, maulid, dan sholat sunnah Abah Anom tanpa perlu akun pengguna. |
| Endpoint CMS Admin Tunggal | /api/v1/admin/* + Audit Revisi | Jalur khusus admin tunggal untuk menambah, mengedit, atau menerbitkan konten sambil merekam jejak perubahan ke riwayat revisi. |
| Database PostgreSQL 17 | 114 Surah, 6236 Ayat, 108 Doa, TQN & Revisi | Basis data relasional utama di homeserver Linux yang mengunci keutuhan sumber rujukan PP Suryalaya melalui foreign key dan trigger. |
| Aset Offline & Audio | Font LPMQ, 10k Hadits JSON, Audio Adzan | Kumpulan aset statis yang dibundel di perangkat seperti font mushaf Kemenag RI LPMQ Isep Misbah, 10 ribu hadits JSON, dan rekaman tarhiim serta adzan. |

## Alur Pengguna Ibadah Harian (User Flow)
Langkah nyata pengguna membuka Tadzkira Web PWA atau Android APK hingga mencatat ibadah harian tanpa pendaftaran akun.

```mermaid
flowchart LR
    open_tadzkira["Buka Aplikasi Tadzkira\n(Tanpa Daftar / Tanpa Login)"]
    detect_location["Deteksi Lokasi & Jadwal\n(Online Kemenag / Offline Adhan)"]
    worship_dashboard["Dashboard Sholat & Hadits\n(Hitung Mundur, Tarhiim, Adzan)"]
    reading_modules["Modul Al-Qur'an, Doa & TQN\n(Tajweed, 108 Doa, Dzikir & Maulid)"]
    daily_tracker["Catat Ibadah & Tasbih\n(Checklist Harian & Bookmark)"]
    save_local["Simpan Aman di Perangkat\n(100% Lokal IndexedDB)"]
    open_tadzkira -->|"Mulai"| detect_location
    detect_location -->|"Tampil Jadwal"| worship_dashboard
    detect_location -->|"Baca Pustaka"| reading_modules
    worship_dashboard -->|"Checklist"| daily_tracker
    reading_modules -->|"Tandai & Tasbih"| daily_tracker
    daily_tracker -->|"Persistensi"| save_local
```

| Kotak | Komponen | Maksud Sederhana |
| --- | --- | --- |
| Buka Aplikasi Tadzkira | Tanpa Daftar / Tanpa Login | Pengguna langsung memakai seluruh fitur ibadah tanpa membuat akun, tanpa email, dan tanpa pelacakan pribadi. |
| Deteksi Lokasi & Jadwal | Online Kemenag / Offline Adhan | Aplikasi mencocokkan lokasi ke 514 kota Kemenag RI saat online, atau menghitung waktu sholat lokal saat offline. |
| Dashboard Sholat & Hadits | Hitung Mundur, Tarhiim, Adzan | Menampilkan waktu sholat berikutnya, aturan tarhiim deterministik, hadits shahih harian, serta tombol putar atau hentikan audio. |
| Modul Al-Qur'an, Doa & TQN | Tajweed, 108 Doa, Dzikir & Maulid | Pengguna membaca Al-Qur'an berwarna tajweed, mencari doa harian, mengikuti amaliah TQN PP Suryalaya, Maulid, dan Sholat Sunnah. |
| Catat Ibadah & Tasbih | Checklist Harian & Bookmark | Pengguna menandai ibadah harian yang sudah dikerjakan, menghitung dzikir tasbih, dan menandai terakhir baca Al-Qur'an. |
| Simpan Aman di Perangkat | 100% Lokal IndexedDB | Seluruh catatan ibadah dan preferensi tersimpan pribadi di perangkat serta dapat diekspor atau dipulihkan lewat file JSON. |

## Alur Kurasi Admin & Otoritas PP Suryalaya (User Flow)
Alur masuk pengelola tunggal dan verifikasi sumber rujukan resmi sebelum konten amaliah maupun doa diterbitkan ke publik.

```mermaid
flowchart LR
    admin_open["Admin Buka Halaman /admin\n(Pengelola Tunggal)"]
    admin_auth["Verifikasi Login Argon2id\n(Rate Limit + Cookie HttpOnly)"]
    select_source["Validasi Sumber Rujukan\n(Wajib PP_SURYALAYA untuk TQN & Sunnah)"]
    cms_mutation["Simpan & Terbitkan Konten\n(Transaksi SQLx + Snapshot Revisi)"]
    postgres_audit["Tersimpan & Tercatat di Audit\n(Tabel Konten + content_revisions)"]
    admin_open -->|"Kirim Kredensial"| admin_auth
    admin_auth -->|"Sesi Sah"| select_source
    select_source -->|"Sumber Valid"| cms_mutation
    cms_mutation -->|"Commit SQLx"| postgres_audit
```

| Kotak | Komponen | Maksud Sederhana |
| --- | --- | --- |
| Admin Buka Halaman /admin | Pengelola Tunggal | Hanya pengelola resmi yang membuka panel kurasi konten tersembunyi di rute /admin. |
| Verifikasi Login Argon2id | Rate Limit + Cookie HttpOnly | Server memverifikasi email dan sandi hash Argon2id, membatasi percobaan salah, lalu membuat sesi cookie aman. |
| Validasi Sumber Rujukan | Wajib PP_SURYALAYA untuk TQN & Sunnah | Backend dan trigger PostgreSQL menolak otomatis konten TQN atau Sholat Sunnah Abah Anom jika sumbernya bukan PP_SURYALAYA. |
| Simpan & Terbitkan Konten | Transaksi SQLx + Snapshot Revisi | Setiap penambahan atau pembaruan doa, TQN, maulid, atau panduan sholat dijalankan atomik bersama pencatatan audit. |
| Tersimpan & Tercatat di Audit | Tabel Konten + content_revisions | Konten berstatus published langsung terbaca di aplikasi pengguna dan riwayat perubahan tersimpan permanen. |
