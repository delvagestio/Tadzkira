# PRD — Tadzkira

## 1. Ringkasan Ide (Versi Bahasa Sehari-hari)
- **Masalah yang diselesaikan:** Saat beraktivitas di depan laptop atau ponsel, waktu sholat sering terlewat karena tidak ada pengingat yang khusyuk, tertata sebelum masuk waktu (Tarhiim), dan sesuai dengan bacaan Adzan Subuh yang benar. Di sisi lain, kebutuhan ibadah harian hingga amaliah khusus TQN PP Suryalaya membutuhkan satu aplikasi pribadi yang sumber bacaannya terjaga kemurniannya.
- **Solusi singkat (1–2 kalimat):** Tadzkira adalah ekosistem aplikasi pengingat ibadah pribadi yang dimulai dari **Tahap 1: Ekstensi Browser Chrome & Edge** untuk pengingat jadwal sholat 5 waktu lengkap dengan Sholawat Tarhiim dan Adzan otomatis, lalu dilanjutkan ke **Tahap 2: Aplikasi Fullstack Mobile (.apk)** untuk Al-Qur'an Digital Tajweed, doa harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., dan sholat sunnah amanat Abah Anom.
- **Target pengguna:** Pengguna pribadi (Delva Gestio) pada browser desktop Google Chrome / Microsoft Edge di Tahap 1, serta perangkat Android di Tahap 2.

---

## 2. Peta Jalan 3 Tahap
1. **Tahap 1 — Ekstensi Browser Chrome & Edge (Fokus Saat Ini / MVP):**
   - Pengingat jadwal sholat 5 waktu, pemutar Sholawat Tarhiim sebelum Adzan sesuai aturan khusus tiap waktu, pemutar Adzan Subuh khusus (*Assholatu khoirum minannaum*) dan Adzan Reguler, tampilan popup minimalis, serta Doa Setelah Adzan.
2. **Tahap 2 — Aplikasi Fullstack Mobile Android `.apk` (Dibahas & dibangun setelah Tahap 1 stabil):**
   - Pengingat sholat & Adzan mobile, Al-Qur'an Digital beserta Tajweed, kumpulan doa, Amaliah TQN PP Suryalaya (Dzikir Harian, Dzikir Khataman, Manaqib Tuan Syekh Abdul Qadir Jailani), Tuntunan Maulid Nabi Muhammad S.A.W., serta Tuntunan Sholat Sunnah amanat Guru Mursyid Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom).
   - **Aturan Mutlak Tahap 2:** Seluruh materi yang berkaitan dengan Amaliah TQN PP Suryalaya dan amanat Abah Anom **HANYA** boleh mengambil referensi resmi dari Pondok Pesantren Suryalaya. Dilarang mengambil referensi dari tempat lain.
3. **Tahap 3 — Pengembangan Lanjutan (Belum dikunci):**
   - Penambahan fitur lanjutan pada aplikasi mobile fullstack setelah Tahap 2 berjalan stabil.

---

## 3. Tujuan Versi Pertama (MVP Tahap 1 — Ekstensi Chrome & Edge)
- [ ] Ekstensi berjalan mulus di Google Chrome dan Microsoft Edge menggunakan satu basis kode Manifest V3.
- [ ] Jadwal sholat 5 waktu (Subuh, Dzuhur, Ashar, Maghrib, Isya) selalu tersedia baik saat online (API resmi Kemenag / MyQuran) maupun saat offline (perhitungan lokal standar Kemenag RI).
- [ ] Sholawat Tarhiim berbunyi otomatis sebelum Adzan mengikuti aturan khusus: Subuh tepat 10 menit sebelum Adzan, Dzuhur/Ashar/Maghrib dapat diatur 5–10 menit sebelum Adzan, dan Isya tanpa Tarhiim.
- [ ] Adzan Subuh menggunakan rekaman khusus dengan bacaan *Assholatu khoirum minannaum*, sedangkan Dzuhur, Ashar, Maghrib, dan Isya menggunakan Adzan Reguler yang merdu.
- [ ] Pengguna dapat memakai audio bawaan offline, tautan streaming online, atau mengunggah file MP3/OGG pribadi, mengatur volume, serta menghentikan suara dengan cepat dari popup.

---

## 4. Ruang Lingkup Fitur (In-Scope MVP Tahap 1)

### Fitur 1: Jadwal Sholat 5 Waktu Hibrida & Lokasi
- **Alur pengguna:** Pengguna membuka halaman pengaturan (`Options`) → memilih kota/kabupaten di Indonesia atau mengisi koordinat lokasi serta koreksi menit (+/-) → sistem mengambil jadwal resmi dari API online (Kemenag / MyQuran) dan menyimpannya di cache lokal → jika internet terputus, sistem otomatis menghitung jadwal lokal standar Kemenag RI.
- **Acceptance Criteria:**
  - [ ] Menampilkan 5 waktu sholat harian (Subuh, Dzuhur, Ashar, Maghrib, Isya) beserta tanggal Masehi dan Hijriah.
  - [ ] Mode online mengambil jadwal dari API dan menyimpan cache harian di `chrome.storage.local`.
  - [ ] Saat offline atau API gagal, sistem otomatis memakai kalkulator lokal Kemenag RI tanpa menampilkan layar error kosong.
  - [ ] Mendukung koreksi manual per waktu sholat dalam rentang `-15` sampai `+15` menit.

### Fitur 2: Penjadwalan Otomatis Sholawat Tarhiim & Adzan
- **Alur pengguna:** Setiap pergantian hari atau perubahan pengaturan, Service Worker menyusun alarm di `chrome.alarms` → saat alarm Tarhiim atau Adzan berbunyi, Service Worker memastikan `Offscreen Document` aktif lalu mengirim perintah putar audio → pemutaran berjalan di latar belakang meski popup tidak dibuka.
- **Acceptance Criteria:**
  - [ ] **Subuh:** Tarhiim berbunyi tepat **10 menit** sebelum Adzan Subuh (durasi jeda tidak boleh melanggar aturan 10 menit). Saat masuk waktu Subuh, memutar **Adzan Subuh khusus** (*Assholatu khoirum minannaum*).
  - [ ] **Dzuhur, Ashar, Maghrib:** Tarhiim dapat diatur aktif/nonaktif dengan jeda antara **5 sampai 10 menit** sebelum Adzan. Saat masuk waktu, memutar **Adzan Reguler**.
  - [ ] **Isya:** **Tidak pernah** memutar Sholawat Tarhiim; langsung memutar **Adzan Reguler** tepat pada waktu Isya.
  - [ ] Jika Tarhiim sedang berputar mendekati waktu Adzan, audio Tarhiim berhenti bersih sebelum Adzan dimulai agar suara tidak bertumpuk.
  - [ ] Setelah Adzan (Subuh maupun Reguler) selesai berkumandang secara alami, sistem langsung memutar audio Doa Setelah Adzan secara otomatis.
  - [ ] Mendukung toggle bisukan (*mute*) per waktu sholat (misal saat rapat) tanpa menghapus jadwal.

### Fitur 3: Mesin Audio Hibrida (Offline, Online, Unggah Pribadi) & Kontrol Cepat
- **Alur pengguna:** Pengguna membuka halaman `Options` → memilih sumber audio per kategori (Tarhiim, Adzan Reguler, Adzan Subuh) antara bawaan lokal ekstensi, tautan streaming online, atau unggah file audio pribadi dari komputer → menguji suara dengan tombol **Uji Putar** → saat suara berbunyi, pengguna dapat mengatur volume atau menekan **Hentikan Suara** langsung dari popup.
- **Acceptance Criteria:**
  - [ ] Menyediakan 4 paket audio bawaan lokal offline di dalam ekstensi (Tarhiim, Adzan Reguler, Adzan Subuh, dan Doa Setelah Adzan).
  - [ ] Mendukung unggah file audio pribadi (`.mp3`, `.ogg`, `.wav`, batas aman ukuran per file misalnya <= 15 MB) yang disimpan di `IndexedDB`.
  - [ ] Mendukung URL streaming online (validasi HTTPS) dengan fallback otomatis ke audio bawaan lokal apabila streaming gagal atau terputus dalam batas waktu singkat.
  - [ ] Slider volume global (0–100%) langsung memengaruhi pemutaran aktif maupun berikutnya.
  - [ ] Tombol **Hentikan** di popup langsung menghentikan audio yang sedang berjalan di `Offscreen Document`.

### Fitur 4: Popup Minimalis & Doa Setelah Adzan
- **Alur pengguna:** Pengguna mengklik ikon Tadzkira di toolbar browser → melihat kartu jadwal 5 waktu hari ini (waktu berikutnya ditandai jelas), hitung mundur ke sholat berikutnya, kontrol audio cepat (volume, hentikan jika sedang berputar, tombol buka pengaturan) → dapat membuka panel/accordion **Doa Setelah Adzan** (teks Arab, latin, dan arti bahasa Indonesia).
- **Acceptance Criteria:**
  - [ ] Popup terbuka ringan dan menampilkan 5 waktu sholat hari ini + hitung mundur real-time (saat popup terbuka).
  - [ ] Status audio aktif tampil di popup sehingga pengguna tahu jika Tarhiim/Adzan sedang berputar dan bisa menghentikannya dengan 1 klik.
  - [ ] Bagian **Doa Setelah Adzan** mudah dibaca di dalam popup (teks Arab, transliterasi, dan terjemahan).

---

## 5. Alur Utama Ekstensi (Tahap 1)

```mermaid
flowchart TD
    U["Pengguna"] --> POP["Popup Minimalis (Jadwal, Hitung Mundur, Kontrol Audio, Doa Setelah Adzan)"]
    U --> OPT["Halaman Options (Lokasi, Koreksi Menit, Jeda Tarhiim, Sumber Audio)"]
    OPT --> ST["Penyimpanan Lokal (chrome.storage.local & IndexedDB)"]
    SW["Service Worker (chrome.alarms)"] -->|"Membaca pengaturan & jadwal"| ST
    SW -->|"Sinkron jadwal harian"| API["API Jadwal Sholat (Kemenag / MyQuran)"]
    SW -->|"Jika offline / gagal"| CALC["Kalkulator Lokal Kemenag RI"]
    SW -->|"Memicu audio sesuai jadwal"| OFF["Offscreen Document (Pemutar Audio)"]
    OFF -->|"Putar lokal / stream / unggahan"| AUD["Audio Tarhiim, Adzan Reguler, Adzan Subuh"]
```

---

## 6. Non-Goals (Yang Sengaja TIDAK Dibuat di Tahap 1)
> Bagian ini menjaga ekstensi Tahap 1 cepat selesai, ringan, dan bebas *scope creep*.
- ❌ **Tidak membuat notifikasi desktop (`chrome.notifications`)** — pengingat di Tahap 1 murni melalui suara Tarhiim/Adzan dan tampilan saat popup dibuka.
- ❌ **Tidak menampilkan angka badge hitung mundur di ikon toolbar (`chrome.action.setBadgeText`)** — ikon toolbar tetap bersih.
- ❌ **Tidak memasukkan fitur pengingat atau bacaan Dzikir Harian TQN PP Suryalaya di ekstensi** — seluruh fitur Amaliah TQN PP Suryalaya (Dzikir Harian, Khataman, Manaqib), Al-Qur'an Digital Tajweed, Maulid Nabi S.A.W., dan Sholat Sunnah amanat Abah Anom dikhususkan untuk **Tahap 2 Mobile `.apk`**.
- ❌ **Tidak membuat akun login, registrasi, atau server backend** pada Tahap 1 (100% penyimpanan lokal browser).
- ❌ **Tidak menyuntikkan script ke halaman web orang lain (`content_scripts` / `<all_urls>`)** demi keamanan dan kecepatan persetujuan toko ekstensi.

---

## 7. Tech Stack & Lingkungan (Tahap 1)
- **Antarmuka:** TypeScript + React + Tailwind CSS v4 (Popup & Options)
- **Build Tooling:** Vite dengan konfigurasi Manifest V3 (kompatibel Chrome & Edge)
- **Latar Belakang & Audio:** Service Worker (`chrome.alarms`) + Offscreen Document (`chrome.offscreen`)
- **Penyimpanan Lokal:** `chrome.storage.local` (pengaturan & cache jadwal) + `IndexedDB` (file audio unggahan pribadi)
- **Integrasi Eksternal:** API Jadwal Sholat Kemenag / MyQuran (tanpa API key rahasia) + library `adhan` untuk cadangan hitung offline
- **Pengujian:** Vitest (unit test aturan Tarhiim, kalkulasi jadwal, dan fallback offline)

---

## 8. Milestone Checklist Tahap 1
- [ ] **M1 — Fondasi Proyek MV3:** Setup `apps/browser-extension/` (Vite, React, TypeScript, Tailwind CSS v4, `manifest.json`, ikon 16/48/128 px).
- [ ] **M2 — Mesin Jadwal Hibrida:** Implementasi API MyQuran/Kemenag + cache lokal + fallback kalkulator offline Kemenag RI + unit test.
- [ ] **M3 — Penjadwal Alarm & Aturan Tarhiim:** Implementasi aturan Subuh (10 menit + Adzan Subuh), Dzuhur/Ashar/Maghrib (5–10 menit + Adzan Reguler), Isya (tanpa Tarhiim + Adzan Reguler) via `chrome.alarms`.
- [ ] **M4 — Offscreen Audio Engine:** Implementasi pemutar audio bawaan, streaming HTTPS dengan fallback lokal, dan unggah file pribadi ke `IndexedDB`.
- [ ] **M5 — Popup & Options UI:** Implementasi tampilan minimalis, hitung mundur, kontrol hentikan cepat, Doa Setelah Adzan, dan pengaturan lengkap.
- [ ] **M6 — Uji Coba & Stabilisasi Chrome/Edge:** Verifikasi `typecheck`, `lint`, `test`, `build`, serta uji langsung di Chrome dan Edge sebelum membuka diskusi Tahap 2 Mobile.
