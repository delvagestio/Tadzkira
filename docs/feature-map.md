# Feature Map & Flow Diagram — Tadzkira (Tahap 1)

> Peta visual 3 elemen sebelum mulai koding: **Modul Fitur**, **Entitas Data**, dan **Integrasi Eksternal**.

## 1. Alur Relasi Aplikasi (Modul, Entitas, Integrasi)

```mermaid
graph TD
    classDef modul fill:#E8F5E9,stroke:#2E7D32,color:#1B5E20,stroke-width:2px
    classDef entitas fill:#E3F2FD,stroke:#1565C0,color:#0D47A1,stroke-width:2px
    classDef integrasi fill:#FFF3E0,stroke:#EF6C00,color:#E65100,stroke-width:2px

    U["Pengguna (Chrome / Edge)"]

    M_POP["Modul: Popup Minimalis & Doa Setelah Adzan"]:::modul
    M_OPT["Modul: Pengaturan (Lokasi, Tarhiim, Audio)"]:::modul
    M_SCH["Modul: Mesin Jadwal Sholat Hibrida"]:::modul
    M_ALM["Modul: Penjadwal Alarm (Service Worker)"]:::modul
    M_AUD["Modul: Pemutar Audio Latar Belakang (Offscreen)"]:::modul

    E_SET["Entitas: UserSettings (chrome.storage.local)"]:::entitas
    E_DAY["Entitas: DailyPrayerSchedule (chrome.storage.local)"]:::entitas
    E_META["Entitas: ScheduledAlarmMeta (chrome.storage.local)"]:::entitas
    E_PLAY["Entitas: AudioPlaybackState (chrome.storage.local)"]:::entitas
    E_FILE["Entitas: CustomAudioFiles (IndexedDB)"]:::entitas

    I_API["Integrasi: API Jadwal Sholat (Kemenag / MyQuran)"]:::integrasi
    I_OFFCALC["Integrasi: Kalkulator Lokal Offline (adhan Kemenag RI)"]:::integrasi
    I_STREAM["Integrasi: Audio Streaming HTTPS Opsional"]:::integrasi
    I_LOCAL["Integrasi: Paket Audio Bawaan Ekstensi"]:::integrasi

    U -->|"membuka"| M_POP
    U -->|"mengatur"| M_OPT

    M_OPT -->|"menyimpan di"| E_SET
    M_OPT -->|"menyimpan di"| E_FILE
    M_OPT -->|"memicu uji suara"| M_AUD
    M_OPT -->|"memicu hitung ulang"| M_SCH

    M_POP -->|"membaca dari"| E_DAY
    M_POP -->|"membaca dari"| E_SET
    M_POP -->|"membaca dari"| E_PLAY
    M_POP -->|"memicu hentikan / ubah volume"| M_AUD

    M_SCH -->|"membaca dari"| E_SET
    M_SCH -->|"memakai utama"| I_API
    M_SCH -->|"cadangan ke"| I_OFFCALC
    M_SCH -->|"menyimpan di"| E_DAY

    M_ALM -->|"membaca dari"| E_DAY
    M_ALM -->|"membaca dari"| E_SET
    M_ALM -->|"menyimpan di"| E_META
    M_ALM -->|"memicu"| M_AUD

    M_AUD -->|"membaca dari"| E_SET
    M_AUD -->|"membaca dari"| E_FILE
    M_AUD -->|"memakai jika stream"| I_STREAM
    M_AUD -->|"cadangan ke"| I_LOCAL
    M_AUD -->|"menyimpan di"| E_PLAY
```

### Legenda Node
- **Hijau (`Modul`)**: Bagian fungsi atau tampilan yang berinteraksi dengan pengguna maupun sistem browser.
- **Biru (`Entitas`)**: Data yang disimpan secara lokal di browser (`chrome.storage.local` dan `IndexedDB`).
- **Oranye (`Integrasi`)**: Sumber data jadwal atau sumber suara (layanan luar maupun mesin lokal cadangan).

---

## 2. Daftar 3 Elemen Inti (Tahap 1)

### A. Modul Fitur
| Modul | Tugas Utama (Bahasa Sederhana) | Prioritas |
| :--- | :--- | :--- |
| `Popup Minimalis` | Menampilkan jadwal 5 waktu hari ini, hitung mundur ke sholat berikutnya, tombol hentikan suara, pengatur volume cepat, dan teks Doa Setelah Adzan. | MVP |
| `Halaman Options` | Mengatur kota/koordinat, koreksi menit (+/-), jeda Tarhiim (5–10 menit Dzuhur/Ashar/Maghrib; tetap 10 menit Subuh; mati untuk Isya), dan sumber audio. | MVP |
| `Mesin Jadwal Hibrida` | Mengambil jadwal resmi dari API online dan otomatis beralih ke kalkulator lokal Kemenag RI saat offline. | MVP |
| `Penjadwal Alarm (SW)` | Menjaga jadwal tetap akurat memakai `chrome.alarms` tanpa menyimpan state di variabel sementara. | MVP |
| `Pemutar Audio (Offscreen)` | Memutar Sholawat Tarhiim, Adzan Reguler, Adzan Subuh, dan Doa Setelah Adzan otomatis setelah Adzan selesai dari file bawaan, unggahan pribadi, atau URL streaming. | MVP |

### B. Entitas Data (Penyimpanan Lokal Browser)
| Entitas | Lokasi Simpan | Menyimpan Apa? | Atribut Kunci |
| :--- | :--- | :--- | :--- |
| `UserSettings` | `chrome.storage.local` | Kota/koordinat, koreksi menit, aturan Tarhiim per waktu, volume, pilihan sumber audio. | `location`, `tarhiim_rules`, `audio_prefs`, `mute_map` |
| `DailyPrayerSchedule` | `chrome.storage.local` | Jadwal 5 waktu sholat harian hasil API atau hitung lokal beserta sumber asalnya. | `date_key`, `times`, `source`, `fetched_at` |
| `ScheduledAlarmMeta` | `chrome.storage.local` | Daftar alarm aktif (`Tarhiim` dan `Adzan`) agar sinkron saat browser dibuka ulang. | `alarm_name`, `prayer`, `type`, `trigger_at` |
| `AudioPlaybackState` | `chrome.storage.local` | Status apakah audio sedang berputar, jenisnya, dan asal sumbernya. | `is_playing`, `track_type`, `prayer`, `started_at` |
| `CustomAudioFiles` | `IndexedDB` | File audio pribadi (`.mp3`/`.ogg`/`.wav`) yang diunggah pengguna. | `id`, `slot`, `file_name`, `mime_type`, `blob` |

> Detail skema tipe data dan rancangan ERD Tahap 2 tersedia di [docs/ERD.md](./ERD.md).

### C. Integrasi Eksternal & Sumber Lokal
| Layanan / Sumber | Dipakai Untuk | Kunci Rahasia (`.env`) | Catatan Keamanan |
| :--- | :--- | :--- | :--- |
| `API Jadwal Sholat (Kemenag / MyQuran)` | Mengambil jadwal sholat resmi sesuai kota di Indonesia. | *Tidak ada (API publik tanpa secret)* | Batasi di `host_permissions` manifest hanya untuk domain API resmi. |
| `Kalkulator Lokal (adhan)` | Menghitung jadwal sholat secara offline dengan metode standar Kemenag RI. | *Tidak ada (lokal 100%)* | Menjamin jadwal tidak pernah gagal saat internet mati. |
| `Audio Streaming HTTPS` *(opsional pengguna)* | Memutar rekaman Tarhiim/Adzan dari URL pilihan pengguna. | *Tidak ada* | Wajib HTTPS; otomatis beralih ke audio bawaan jika gagal memuat. |
| `Paket Audio Bawaan Ekstensi` | Sumber audio offline utama (Tarhiim, Adzan Reguler, Adzan Subuh). | *Tidak ada (aset lokal)* | Disimpan di `public/audio/` dan dijamin bebas putus koneksi. |
