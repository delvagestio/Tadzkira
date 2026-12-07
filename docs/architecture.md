# Arsitektur Teknis — Tadzkira (Tahap 1: Ekstensi Chrome & Edge)

## 1. Tech Stack Terkunci (Tahap 1)
| Lapisan | Pilihan Teknologi | Alasan |
| :--- | :--- | :--- |
| **Standar Ekstensi** | Manifest V3 (Chromium) | Berjalan di Google Chrome dan Microsoft Edge dari satu basis kode. |
| **Bahasa & UI** | TypeScript + React + Tailwind CSS v4 | Aman dari error tipe data, komponen bersih, dan tata letak popup rapi. |
| **Build Tool** | Vite (multi-entry MV3 build) | Menghasilkan bundle terpisah untuk `popup`, `options`, `background`, dan `offscreen`. |
| **Jadwal Sholat** | API Kemenag / MyQuran + `adhan` (fallback lokal) | Jadwal resmi saat online dan tetap akurat 100% saat offline. |
| **Penyimpanan** | `chrome.storage.local` + `IndexedDB` | `chrome.storage.local` untuk konfigurasi/jadwal; `IndexedDB` untuk file audio unggahan. |
| **Pengujian** | Vitest | Menguji logika aturan Tarhiim, konversi jadwal, dan fallback offline tanpa browser. |

---

## 2. Struktur Folder Kode (`apps/browser-extension/`)
```text
apps/browser-extension/
├── public/
│   ├── icons/                # icon-16.png, icon-48.png, icon-128.png
│   └── audio/                # tarhiim.mp3, adzan-regular.mp3, adzan-subuh.mp3
├── src/
│   ├── background/           # Service Worker: listener chrome.alarms, runtime.onMessage, sync jadwal
│   ├── offscreen/            # offscreen.html + offscreen.ts: pemutar audio HTMLAudioElement
│   ├── popup/                # popup.html + App.tsx: jadwal, hitung mundur, kontrol audio, Doa Setelah Adzan
│   ├── options/              # options.html + App.tsx: kota/koordinat, koreksi menit, aturan Tarhiim, audio
│   ├── core/                 # prayerSchedule.ts, tarhiimRules.ts, alarmScheduler.ts, audioStorage.ts
│   └── shared/               # types.ts, constants.ts, messages.ts, doaAdzan.ts
├── manifest.json             # Konfigurasi Manifest V3
└── package.json
```

---

## 3. Alur Kerja Service Worker & Offscreen Audio (Manifest V3)

Pada Manifest V3, Service Worker tidak memiliki DOM (`Audio`/`HTMLAudioElement`) dan akan otomatis tidur setelah tidak aktif sekitar 30 detik. Karena itu, pemutaran suara Sholawat Tarhiim dan Adzan dipisahkan ke **Offscreen Document**.

```mermaid
sequenceDiagram
    participant AL as "chrome.alarms"
    participant SW as "Service Worker (background)"
    participant ST as "chrome.storage.local"
    participant OF as "Offscreen Document"
    participant IDB as "IndexedDB (Audio Pribadi)"
    participant POP as "Popup UI"

    AL->>SW: "Alarm berbunyi (contoh: subuh_tarhiim)"
    SW->>ST: "Baca UserSettings & status mute"
    alt "Waktu sholat di-mute"
        SW-->>SW: "Lewati pemutaran & jadwalkan alarm berikutnya"
    else "Aktif"
        SW->>OF: "Pastikan Offscreen Document ada (chrome.offscreen.createDocument)"
        SW->>OF: "Kirim pesan PLAY_AUDIO (slot, source_type, url, volume)"
        alt "source_type == custom_idb"
            OF->>IDB: "Ambil Blob audio pribadi"
        else "source_type == stream_https"
            OF-->>OF: "Coba putar URL HTTPS; jika gagal, fallback ke audio lokal"
        else "source_type == bundled"
            OF-->>OF: "Putar file dari public/audio/"
        end
        OF-->>SW: "Kirim status PLAYING"
        SW->>ST: "Simpan AudioPlaybackState (is_playing = true)"
        OF-->>SW: "Jika Adzan selesai alami -> kirim OFFSCREEN_AUDIO_ENDED"
        SW->>OF: "Otomatis kirim PLAY_AUDIO (slot = doa_adzan)"
    end
    POP->>SW: "Pengguna klik tombol Hentikan Suara"
    SW->>OF: "Kirim pesan STOP_AUDIO"
    OF-->>SW: "Audio berhenti & status IDLE"
    SW->>ST: "Simpan AudioPlaybackState (is_playing = false)"
```

---

## 4. Matriks Izin Minimal (`manifest.json`)
| Izin / Konfigurasi | Tujuan Spesifik | Status |
| :--- | :--- | :--- |
| `"alarms"` | Menjadwalkan Tarhiim dan Adzan secara tepat waktu di latar belakang. | Wajib |
| `"storage"` | Menyimpan pengaturan lokasi, aturan Tarhiim, cache jadwal, dan status audio. | Wajib |
| `"offscreen"` | Membuat halaman tersembunyi untuk memutar audio Tarhiim dan Adzan. | Wajib |
| `"host_permissions"` | Dibatasi hanya pada domain resmi API jadwal sholat (mis. `https://api.myquran.com/*`). | Terbatas |
| `"notifications"` / `"tabs"` / `"<all_urls>"` | **TIDAK DIGUNAKAN** karena Tahap 1 tidak memakai notifikasi desktop maupun script di web lain. | Ditolak |

---

## 5. Keamanan, Reliabilitas & Privasi
- **Tanpa Secret & Tanpa Server Pribadi di Tahap 1:** Tidak ada API key, password, atau pengiriman data pribadi pengguna ke server pihak ketiga selain permintaan jadwal sholat berdasarkan kota.
- **Anti-Tumpuk Audio (Single Playback Lock):** Sebelum memutar Adzan, `Offscreen Document` selalu menghentikan audio Tarhiim atau uji suara yang masih berjalan agar suara tidak pernah bertumpuk.
- **Recovery Otomatis saat Browser Baru Dibuka:** Pada `chrome.runtime.onStartup` dan `chrome.runtime.onInstalled`, Service Worker langsung memuat ulang jadwal hari ini dari `chrome.storage.local` (atau fetch/hitung baru jika hari berganti) dan menyinkronkan ulang seluruh `chrome.alarms`.
- **Kompatibilitas Chrome & Edge:** Seluruh API yang dipakai (`chrome.alarms`, `chrome.storage`, `chrome.offscreen`, `chrome.runtime`) tersedia identik pada Chromium modern di Google Chrome dan Microsoft Edge.
