# ERD & Skema Penyimpanan Data — Tadzkira

Dokumen ini dibagi menjadi dua bagian:
- **Bagian A:** Skema penyimpanan lokal browser untuk **Tahap 1 (Ekstensi Chrome & Edge)** yang 100% berjalan lokal tanpa login dan tanpa database server.
- **Bagian B:** Rancangan **ERD Konseptual untuk Tahap 2 (Aplikasi Fullstack Mobile `.apk`)** yang akan diperhalus saat Tahap 1 sudah stabil.

---

## Bagian A — Skema Penyimpanan Lokal Tahap 1 (Ekstensi Browser)

Tahap 1 menggunakan dua penyimpanan resmi browser:
1. **`chrome.storage.local`** — menyimpan pengaturan ringan, jadwal harian, metadata alarm, dan status pemutaran audio.
2. **`IndexedDB`** — menyimpan file audio biner pribadi (`.mp3`, `.ogg`, `.wav`) milik pengguna karena kapasitas `chrome.storage.local` terbatas untuk berkas media berukuran megabita.

### 1. Diagram Relasi Penyimpanan Lokal (Tahap 1)

```mermaid
erDiagram
    USER_SETTINGS ||--o{ CUSTOM_AUDIO_FILES : "merujuk slot audio"
    USER_SETTINGS ||--|| DAILY_PRAYER_SCHEDULE : "menentukan lokasi & koreksi"
    DAILY_PRAYER_SCHEDULE ||--o{ SCHEDULED_ALARM_META : "menghasilkan jadwal alarm"
    SCHEDULED_ALARM_META ||--o| AUDIO_PLAYBACK_STATE : "memicu pemutaran aktif"
    CUSTOM_AUDIO_FILES ||--o| AUDIO_PLAYBACK_STATE : "diputar jika mode unggah"

    USER_SETTINGS {
        string id PK "Selalu 'default'"
        string city_id "ID kota MyQuran/Kemenag"
        string city_name "Nama kota tampil"
        number latitude "Untuk fallback offline"
        number longitude "Untuk fallback offline"
        json offset_minutes "Koreksi +/- per waktu sholat"
        json tarhiim_rules "Subuh=10, Dzuhur/Ashar/Maghrib=5..10, Isya=off"
        json mute_map "Status mute per waktu sholat"
        number volume "0.0 sampai 1.0"
        json audio_prefs "Sumber lokal/stream/upload per slot"
        string updated_at "ISO timestamp"
    }

    DAILY_PRAYER_SCHEDULE {
        string date_key PK "Format YYYY-MM-DD"
        string city_id "ID kota saat jadwal diambil"
        string hijri_date "Tanggal Hijriah"
        string source "API_MYQURAN | API_KEMENAG | OFFLINE_ADHAN"
        string subuh "HH:mm"
        string dzuhur "HH:mm"
        string ashar "HH:mm"
        string maghrib "HH:mm"
        string isya "HH:mm"
        string fetched_at "ISO timestamp"
    }

    SCHEDULED_ALARM_META {
        string alarm_name PK "Contoh: subuh_tarhiim / subuh_adzan"
        string prayer "subuh | dzuhur | ashar | maghrib | isya"
        string kind "tarhiim | adzan"
        number trigger_at_ms "Epoch milidetik chrome.alarms"
        string date_key FK "YYYY-MM-DD"
    }

    AUDIO_PLAYBACK_STATE {
        string id PK "Selalu 'current'"
        boolean is_playing "Sedang berputar atau tidak"
        string prayer "Waktu sholat terkait atau 'test'"
        string track_slot "tarhiim | adzan_regular | adzan_subuh | doa_adzan"
        string source_type "bundled | custom_idb | stream_https"
        string started_at "ISO timestamp"
    }

    CUSTOM_AUDIO_FILES {
        string slot PK "tarhiim | adzan_regular | adzan_subuh | doa_adzan"
        string file_name "Nama file asli pengguna"
        string mime_type "audio/mpeg | audio/ogg | audio/wav"
        number size_bytes "Ukuran file"
        blob audio_blob "Data biner audio di IndexedDB"
        string uploaded_at "ISO timestamp"
    }
```

### 2. Aturan Default & Validasi Skema Tahap 1
| Entitas | Aturan Bisnis Wajib |
| :--- | :--- |
| `USER_SETTINGS.tarhiim_rules` | `subuh`: selalu aktif dengan jeda tetap `10` menit. `dzuhur`, `ashar`, `maghrib`: aktif/nonaktif dengan rentang `5` sampai `10` menit. `isya`: selalu nonaktif (`0` / `enabled: false`). |
| `USER_SETTINGS.audio_prefs` | Setiap slot (`tarhiim`, `adzan_regular`, `adzan_subuh`, `doa_adzan`) mendukung mode `bundled` (audio bawaan lokal), `stream_https` (URL HTTPS dengan fallback ke `bundled`), atau `custom_idb` (file dari `IndexedDB`). |
| `DAILY_PRAYER_SCHEDULE.source` | Prioritas utama `API_MYQURAN` / `API_KEMENAG`. Jika timeout atau offline, otomatis terisi `OFFLINE_ADHAN` menggunakan metode Kemenag RI. |
| `CUSTOM_AUDIO_FILES.size_bytes` | Dibatasi aman (misal maksimal 15 MB per file) agar performa pembacaan `IndexedDB` tetap ringan. |

---

## Bagian B — Rancangan ERD Konseptual Tahap 2 (Aplikasi Fullstack Mobile `.apk`)

> Catatan penting: Rancangan di bawah ini adalah **peta konsep awal** untuk fase mobile setelah Tahap 1 stabil. Perubahan terkait skema akun atau autentikasi wajib melalui persetujuan pengguna sebelum implementasi.

### 1. Diagram ERD Konseptual (Tahap 2)

```mermaid
erDiagram
    USERS ||--|| USER_PREFERENCES : "memiliki"
    USERS ||--o{ DAILY_WORSHIP_LOGS : "mencatat"
    QURAN_SURAHS ||--|{ QURAN_AYAHS : "memiliki"
    REFERENCE_SOURCES ||--o{ TQN_AMALIAH_CONTENTS : "memverifikasi"
    REFERENCE_SOURCES ||--o{ MAULID_GUIDES : "memverifikasi"
    REFERENCE_SOURCES ||--o{ SUNNAH_PRAYER_GUIDES : "memverifikasi"
    TQN_AMALIAH_CATEGORIES ||--|{ TQN_AMALIAH_CONTENTS : "mengelompokkan"

    USERS {
        uuid id PK
        string name
        string email UK
        string created_at
    }

    USER_PREFERENCES {
        uuid id PK
        uuid user_id FK
        string city_id
        json tarhiim_rules
        json audio_prefs
        string updated_at
    }

    QURAN_SURAHS {
        int id PK "1..114"
        string name_arabic
        string name_latin
        string revelation_place
        int total_ayahs
    }

    QURAN_AYAHS {
        int id PK
        int surah_id FK
        int ayah_number
        text text_arabic
        json tajweed_spans "Penanda hukum tajweed per segmen"
        text translation_id
        string audio_url
    }

    REFERENCE_SOURCES {
        uuid id PK
        string authority_code "PP_SURYALAYA / RESMI_TERVERIFIKASI"
        string title "Nama kitab / maklumat / sumber resmi"
        string author_or_mursyid "Contoh: Syekh Ahmad Shohibul Wafa Tajul Arifin (Abah Anom)"
        text verification_note
    }

    TQN_AMALIAH_CATEGORIES {
        string id PK "HARIAN | MINGGUAN | BULANAN"
        string name "Dzikir Harian | Dzikir Khataman | Manaqib"
        string schedule_cycle "harian | mingguan | bulanan"
    }

    TQN_AMALIAH_CONTENTS {
        uuid id PK
        string category_id FK
        uuid reference_source_id FK "Wajib merujuk PP_SURYALAYA"
        int step_order
        string title
        text text_arabic
        text transliteration
        text translation_id
        int default_repeat_count
    }

    MAULID_GUIDES {
        uuid id PK
        uuid reference_source_id FK
        int section_order
        string title
        text text_arabic
        text translation_id
    }

    SUNNAH_PRAYER_GUIDES {
        uuid id PK
        uuid reference_source_id FK "Amanat Guru Mursyid Abah Anom - PP Suryalaya"
        string prayer_name
        int rakaat_count
        string recommended_time
        text niat_and_procedure
    }

    DAILY_WORSHIP_LOGS {
        uuid id PK
        uuid user_id FK
        date log_date
        string item_type "SHOLAT | QURAN | DZIKIR_HARIAN | KHATAMAN | MANAQIB | SHOLAT_SUNNAH"
        string item_ref_id
        boolean completed
        string completed_at
    }
```

### 2. Prinsip Integritas Data Tahap 2
- **Validasi Sumber Tunggal TQN PP Suryalaya:** Setiap entri pada `TQN_AMALIAH_CONTENTS` (Dzikir Harian, Dzikir Khataman, Manaqib Tuan Syekh Abdul Qadir Jailani) dan `SUNNAH_PRAYER_GUIDES` amanat Syekh Ahmad Shohibul Wa'fa Tajul Arifin (Abah Anom) **wajib** terhubung ke `REFERENCE_SOURCES` dengan `authority_code = 'PP_SURYALAYA'`.
- **Kompatibilitas Pengaturan:** Struktur `USER_PREFERENCES.tarhiim_rules` dan `audio_prefs` diselaraskan dengan `USER_SETTINGS` dari Tahap 1 agar aturan Tarhiim Subuh, Dzuhur/Ashar/Maghrib, serta Isya tetap konsisten di desktop maupun mobile.
