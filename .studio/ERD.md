# Desain ERD & Pilihan RDBMS

> Auto-generated from `.studio/erd.json` | Visual interaktif: `.studio/board.html`

- **RDBMS Pilihan:** PostgreSQL 17
- **Alasan Pemilihan:** Dipilih sebagai RDBMS utama karena menjamin integritas relasi sumber rujukan resmi Pondok Pesantren Suryalaya lewat foreign key ON DELETE RESTRICT dan trigger database, mendukung pencarian teks Bahasa Indonesia pada 6.236 ayat Al-Qur'an, serta menyimpan rentang Tajweed dan snapshot revisi dalam kolom JSONB.

```mermaid
erDiagram
    admin_accounts ||--o{ admin_sessions : "memiliki sesi"
    admin_accounts ||--o{ content_revisions : "mencatat audit"
    reference_sources ||--o{ daily_duas : "memverifikasi doa"
    reference_sources ||--o{ tqn_amaliah_contents : "mengunci PP_SURYALAYA"
    tqn_amaliah_categories ||--o{ tqn_amaliah_contents : "mengelompokkan"
    reference_sources ||--o{ maulid_guides : "memverifikasi maulid"
    reference_sources ||--o{ sunnah_prayer_guides : "mengunci PP_SURYALAYA"
    quran_surahs ||--o{ quran_ayahs : "memuat ayat"
    admin_accounts {
        uuid id PK
        text email UK
        text password_hash
        text display_name
        timestamptz created_at
        timestamptz updated_at
    }
    reference_sources {
        uuid id PK
        text authority_code
        text title
        text author_or_mursyid
        text citation_details
        text verification_note
        boolean is_verified
        timestamptz created_at
    }
    tqn_amaliah_categories {
        text id PK
        text name
        text schedule_cycle
        integer sort_order
    }
    admin_sessions {
        uuid id PK
        uuid admin_id FK
        text token_hash UK
        text ip_address
        text user_agent
        timestamptz expires_at
        timestamptz created_at
    }
    content_revisions {
        uuid id PK
        uuid admin_id FK
        text entity_type
        uuid entity_id
        text action
        text summary
        jsonb snapshot_before
        jsonb snapshot_after
        timestamptz created_at
    }
    sunnah_prayer_guides {
        uuid id PK
        uuid reference_source_id FK
        integer sort_order
        text prayer_name
        integer rakaat_count
        text recommended_time
        text niat_arabic
        text niat_latin
        text niat_translation_id
        jsonb procedure_steps
        text status
        timestamptz updated_at
    }
    daily_duas {
        uuid id PK
        uuid reference_source_id FK
        text category
        integer sort_order
        text title
        text text_arabic
        text transliteration_id
        text translation_id
        text benefit_note
        text status
        timestamptz updated_at
    }
    tqn_amaliah_contents {
        uuid id PK
        text category_id FK
        uuid reference_source_id FK
        integer step_order
        text title
        text text_arabic
        text transliteration_id
        text translation_id
        integer default_repeat_count
        text status
        timestamptz updated_at
    }
    maulid_guides {
        uuid id PK
        uuid reference_source_id FK
        text book_name
        integer section_order
        text title
        text text_arabic
        text transliteration_id
        text translation_id
        text status
        timestamptz updated_at
    }
    quran_surahs {
        integer id PK
        text name_arabic
        text name_latin
        text name_translation_id
        text revelation_place
        integer total_ayahs
    }
    quran_ayahs {
        integer id PK
        integer surah_id FK
        integer ayah_number
        text text_arabic
        text text_arabic_plain
        jsonb tajweed_spans
        text transliteration_id
        text translation_id
        text audio_url
    }
```

### Tabel `admin_accounts` — Akun Pengelola Tunggal
Menyimpan satu akun admin pengelola CMS yang disinkronkan dari environment server tanpa registrasi publik.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Nomor identitas unik akun pengelola. |
| `email` | `text` | Unique | Alamat email admin pengelola dari variabel lingkungan ADMIN_EMAIL. |
| `password_hash` | `text` | - | Hash kata sandi Argon2id yang aman tanpa pernah menyimpan sandi polos. |
| `display_name` | `text` | - | Nama tampilan admin pengelola pada catatan audit revisi. |
| `created_at` | `timestamptz` | - | Waktu akun admin pertama kali dibuat. |
| `updated_at` | `timestamptz` | - | Waktu pembaruan terakhir data akun admin. |

### Tabel `reference_sources` — Sumber Rujukan Resmi
Daftar sumber kitab dan otoritas resmi (PP_SURYALAYA, KEMENAG_RI, OFFICIAL_VERIFIED) yang tidak bisa dihapus selama masih dipakai konten.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik sumber rujukan kitab atau dataset. |
| `authority_code` | `text` | - | Kode otoritas baku: PP_SURYALAYA, KEMENAG_RI, atau OFFICIAL_VERIFIED. |
| `title` | `text` | - | Judul kitab, maklumat, atau pustaka resmi rujukan. |
| `author_or_mursyid` | `text` | - | Nama pengarang, mursyid, atau lembaga penerbit resmi. |
| `citation_details` | `text` | - | Rincian halaman, bab, atau informasi sitasi kitab rujukan. |
| `verification_note` | `text` | - | Catatan verifikasi keaslian sumber rujukan. |
| `is_verified` | `boolean` | - | Penanda apakah sumber rujukan sudah terverifikasi. |
| `created_at` | `timestamptz` | - | Waktu sumber rujukan dicatat di database. |

### Tabel `tqn_amaliah_categories` — Kategori Siklus TQN
Kategori siklus amaliah resmi TQN PP Suryalaya: Dzikir Harian (DAILY), Dzikir Khataman (WEEKLY), dan Manaqib (MONTHLY).

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `text` | PK | Kode siklus baku: DAILY, WEEKLY, atau MONTHLY. |
| `name` | `text` | - | Nama resmi siklus amaliah yang tampil di aplikasi. |
| `schedule_cycle` | `text` | - | Penanda jadwal pelaksanaan: daily, weekly, atau monthly. |
| `sort_order` | `integer` | - | Urutan tampilan kategori di antarmuka web. |

### Tabel `admin_sessions` — Sesi Login Admin
Menyimpan hash token sesi cookie HttpOnly milik admin pengelola dengan masa kedaluwarsa otomatis.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik sesi login admin. |
| `admin_id` | `uuid` | FK -> admin_accounts.id | Penghubung ke akun admin pemilik sesi. |
| `token_hash` | `text` | Unique | Hash SHA-256 dari token cookie sehingga token mentah tidak pernah disimpan di database. |
| `ip_address` | `text` | - | Alamat IP asal saat admin masuk untuk audit keamanan. |
| `user_agent` | `text` | - | Informasi browser atau perangkat saat sesi dibuat. |
| `expires_at` | `timestamptz` | - | Batas waktu berakhirnya sesi login. |
| `created_at` | `timestamptz` | - | Waktu sesi login dibuat. |

### Tabel `content_revisions` — Riwayat Audit Revisi
Log audit permanen yang mencatat setiap penambahan, perubahan, atau penerbitan konten oleh admin beserta data sebelum dan sesudah.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Nomor identitas unik catatan revisi. |
| `admin_id` | `uuid` | FK -> admin_accounts.id | Penghubung ke akun admin pelaku perubahan. |
| `entity_type` | `text` | - | Jenis konten yang diubah: reference_source, tqn, maulid, sunnah, atau dua. |
| `entity_id` | `uuid` | - | Identitas baris konten yang mengalami perubahan. |
| `action` | `text` | - | Jenis aksi: create, update, publish, atau archive. |
| `summary` | `text` | - | Ringkasan singkat perubahan yang dilakukan admin. |
| `snapshot_before` | `jsonb` | - | Salinan data JSON sebelum perubahan bila tersedia. |
| `snapshot_after` | `jsonb` | - | Salinan data JSON sesudah perubahan untuk pelacakan audit. |
| `created_at` | `timestamptz` | - | Waktu perubahan dicatat. |

### Tabel `sunnah_prayer_guides` — Panduan Sholat Sunnah Abah Anom
Menyimpan tuntunan Sholat Sunnah berdasarkan rujukan Abah Anom yang dijaga trigger database agar selalu memakai sumber PP_SURYALAYA.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik panduan sholat sunnah. |
| `reference_source_id` | `uuid` | FK -> reference_sources.id | Wajib merujuk sumber dengan authority_code PP_SURYALAYA lewat trigger database. |
| `sort_order` | `integer` | - | Urutan tampil sholat sunnah di daftar panduan. |
| `prayer_name` | `text` | - | Nama sholat sunnah seperti Sholat Taubat, Dhuha, Tahajud, atau Lidaf'il Bala. |
| `rakaat_count` | `integer` | - | Jumlah rakaat yang dianjurkan. |
| `recommended_time` | `text` | - | Keterangan waktu pelaksanaan sholat sunnah. |
| `niat_arabic` | `text` | - | Teks niat berbahasa Arab dengan harakat lengkap. |
| `niat_latin` | `text` | - | Transliterasi bacaan niat dalam huruf Latin. |
| `niat_translation_id` | `text` | - | Arti bacaan niat dalam Bahasa Indonesia. |
| `procedure_steps` | `jsonb` | - | Daftar langkah tata cara bacaan surat tiap rakaat dalam format JSON. |
| `status` | `text` | - | Status publikasi: draft atau published. |
| `updated_at` | `timestamptz` | - | Waktu pembaruan terakhir panduan sholat sunnah. |

### Tabel `daily_duas` — Kumpulan Doa Harian
Menyimpan 108 doa harian terverifikasi dari Kemenag RI / MyQuran lengkap dengan Arab, Latin, terjemahan, dan kategori.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik setiap bacaan doa harian. |
| `reference_source_id` | `uuid` | FK -> reference_sources.id | Penghubung ke sumber rujukan resmi doa. |
| `category` | `text` | - | Kategori doa seperti Al-Qur'an, Hadits, Doa Harian, atau Doa Ibadah. |
| `sort_order` | `integer` | - | Nomor urut penampilan doa di daftar. |
| `title` | `text` | - | Judul doa yang mudah dicari oleh pengguna. |
| `text_arabic` | `text` | - | Teks doa berbahasa Arab berharakat lengkap. |
| `transliteration_id` | `text` | - | Teks bacaan Latin berbahasa Indonesia. |
| `translation_id` | `text` | - | Terjemahan arti doa dalam Bahasa Indonesia. |
| `benefit_note` | `text` | - | Catatan keutamaan atau keterangan ayat sumber bila ada. |
| `status` | `text` | - | Status publikasi: draft atau published. |
| `updated_at` | `timestamptz` | - | Waktu pembaruan terakhir entri doa. |

### Tabel `tqn_amaliah_contents` — Konten Amaliah TQN PP Suryalaya
Urutan bacaan Dzikir Harian, Khataman, dan Manaqib yang dijaga trigger database agar hanya bersumber dari PP_SURYALAYA.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik langkah bacaan amaliah TQN. |
| `category_id` | `text` | FK -> tqn_amaliah_categories.id | Penghubung ke kategori siklus DAILY, WEEKLY, atau MONTHLY. |
| `reference_source_id` | `uuid` | FK -> reference_sources.id | Wajib merujuk sumber PP_SURYALAYA yang divalidasi trigger database. |
| `step_order` | `integer` | - | Nomor urutan langkah bacaan dalam satu rangkaian dzikir. |
| `title` | `text` | - | Judul bagian bacaan amaliah atau shalawat. |
| `text_arabic` | `text` | - | Teks bacaan Arab resmi amaliah PP Suryalaya. |
| `transliteration_id` | `text` | - | Panduan bacaan Latin berbahasa Indonesia. |
| `translation_id` | `text` | - | Terjemahan atau makna bacaan dalam Bahasa Indonesia. |
| `default_repeat_count` | `integer` | - | Jumlah ulangan bacaan bawaan untuk penghitung tasbih. |
| `status` | `text` | - | Status publikasi: draft atau published. |
| `updated_at` | `timestamptz` | - | Waktu pembaruan terakhir langkah amaliah. |

### Tabel `maulid_guides` — Bacaan Maulid Nabi S.A.W.
Menyimpan bab dan pasal bacaan Maulid Nabi Muhammad S.A.W. lengkap dengan teks Arab, Latin, terjemahan, dan sumber rujukan resmi.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | Identitas unik pasal bacaan Maulid. |
| `reference_source_id` | `uuid` | FK -> reference_sources.id | Penghubung ke sumber kitab Maulid terverifikasi. |
| `book_name` | `text` | - | Nama kitab Maulid seperti Al-Barzanji, Ad-Diba'i, atau Simthud Durar. |
| `section_order` | `integer` | - | Nomor urut pasal atau rawi di dalam kitab. |
| `title` | `text` | - | Judul bab atau bagian bacaan shalawat. |
| `text_arabic` | `text` | - | Teks Arab syair dan shalawat Maulid. |
| `transliteration_id` | `text` | - | Transliterasi Latin untuk membantu pembacaan. |
| `translation_id` | `text` | - | Terjemahan Bahasa Indonesia tiap bagian Maulid. |
| `status` | `text` | - | Status publikasi: draft atau published. |
| `updated_at` | `timestamptz` | - | Waktu pembaruan terakhir bagian Maulid. |

### Tabel `quran_surahs` — Daftar 114 Surah Al-Qur'an
Menyimpan daftar induk 114 surah Al-Qur'an beserta nama Arab, Latin, arti Bahasa Indonesia, tempat turun, dan jumlah ayat.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `integer` | PK | Nomor urut resmi surah dalam mushaf (1 sampai 114). |
| `name_arabic` | `text` | - | Nama surah dalam tulisan Arab. |
| `name_latin` | `text` | - | Nama surah dalam ejaan Bahasa Indonesia. |
| `name_translation_id` | `text` | - | Arti nama surah dalam Bahasa Indonesia. |
| `revelation_place` | `text` | - | Golongan tempat turunnya wahyu: Makkiyah atau Madaniyah. |
| `total_ayahs` | `integer` | - | Jumlah seluruh ayat di dalam surah ini. |

### Tabel `quran_ayahs` — 6.236 Ayat Al-Qur'an Tajweed
Menyimpan 6.236 ayat Al-Qur'an lengkap dengan rentang warna tajweed JSONB, teks polos pencari, bacaan Latin, terjemahan Kemenag RI, dan tautan audio.

| Kolom | Tipe | Kunci | Penjelasan |
| --- | --- | --- | --- |
| `id` | `integer` | PK | Nomor urut global ayat dalam Al-Qur'an (1 sampai 6236). |
| `surah_id` | `integer` | FK -> quran_surahs.id | Penghubung ke tabel quran_surahs sebagai induk surah. |
| `ayah_number` | `integer` | - | Nomor ayat di dalam surah tersebut. |
| `text_arabic` | `text` | - | Teks Arab Uthmani bersih lengkap dengan harakat. |
| `text_arabic_plain` | `text` | - | Teks Arab tanpa harakat untuk memudahkan pencarian kata Arab. |
| `tajweed_spans` | `jsonb` | - | Daftar rentang posisi karakter UTF-16 dan hukum bacaan tajweed untuk pewarnaan teks. |
| `transliteration_id` | `text` | - | Bacaan Latin Bahasa Indonesia untuk memudahkan pembaca. |
| `translation_id` | `text` | - | Terjemahan resmi Kemenag RI yang terindeks pencarian teks penuh. |
| `audio_url` | `text` | - | Tautan audio murattal per ayat. |
