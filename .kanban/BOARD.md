# Kanban Board — Tadzkira

> Auto-generated from `.kanban/tasks.json` | Updated: 2026-12-07T16:54:27.103Z

**Progress:** `[####################] 100% (9/9)`
- **Done:** 9 | **Doing:** 0 | **To Do:** 0 | **Failed:** 0

## Ringkasan Fitur

| Fitur | Status | Progress |
| --- | --- | --- |
| Fondasi Proyek Ekstensi Manifest V3 & Kontrak Data (`fondasi`) | Done | 2/2 |
| Antarmuka Popup Minimalis & Halaman Pengaturan Options (`ui-ekstensi`) | Done | 2/2 |
| Mesin Jadwal Sholat Hibrida, Aturan Tarhiim, & Penyimpanan Lokal (`jadwal-hibrida`) | Done | 1/1 |
| Service Worker Alarms, Offscreen Audio Engine, & Integrasi UI (`alarm-audio`) | Done | 3/3 |
| Pengujian Unit, Audit Manifest V3, & Build Produksi (`verifikasi`) | Done | 1/1 |

## Phase 1 (2/2)

### Layer: infra

- [x] `fondasi/setup-proyek-mv3` — **Setup proyek Vite + React + Tailwind v4 + Manifest V3 & aset awal** (Fondasi Proyek Ekstensi Manifest V3 & Kontrak Data)
- [x] `fondasi/kontrak-tipe-konstanta` — **Buat kontrak tipe data, konstanta, pesan MV3, dan Doa Setelah Adzan** (Fondasi Proyek Ekstensi Manifest V3 & Kontrak Data) *(deps: fondasi/setup-proyek-mv3)*

## Phase 2 (7/7)

### Layer: frontend

- [x] `ui-ekstensi/bangun-popup-minimalis` — **Bangun tampilan Popup minimalis, kontrol audio cepat, & Doa Setelah Adzan** (Antarmuka Popup Minimalis & Halaman Pengaturan Options) *(deps: fondasi/kontrak-tipe-konstanta)*
- [x] `ui-ekstensi/bangun-halaman-pengaturan` — **Bangun halaman Options lokasi, koreksi menit, aturan Tarhiim, & audio** (Antarmuka Popup Minimalis & Halaman Pengaturan Options) *(deps: ui-ekstensi/bangun-popup-minimalis)*

### Layer: backend

- [x] `jadwal-hibrida/mesin-jadwal-storage` — **Implementasikan mesin jadwal hibrida, aturan Tarhiim, & storage lokal** (Mesin Jadwal Sholat Hibrida, Aturan Tarhiim, & Penyimpanan Lokal) *(deps: fondasi/kontrak-tipe-konstanta)*
- [x] `alarm-audio/service-worker-dan-offscreen` — **Implementasikan Service Worker chrome.alarms & Offscreen Audio Engine** (Service Worker Alarms, Offscreen Audio Engine, & Integrasi UI) *(deps: jadwal-hibrida/mesin-jadwal-storage)*
- [x] `alarm-audio/integrasi-ui-nyata` — **Hubungkan Popup & Options ke Service Worker dan IndexedDB nyata** (Service Worker Alarms, Offscreen Audio Engine, & Integrasi UI) *(deps: ui-ekstensi/bangun-popup-minimalis, ui-ekstensi/bangun-halaman-pengaturan, alarm-audio/service-worker-dan-offscreen)*
- [x] `alarm-audio/auto-putar-doa-setelah-adzan` — **Putar otomatis audio Doa Setelah Adzan setelah Adzan selesai** (Service Worker Alarms, Offscreen Audio Engine, & Integrasi UI) *(deps: verifikasi/unit-test-dan-build-mv3)*

### Layer: infra

- [x] `verifikasi/unit-test-dan-build-mv3` — **Tulis unit test Vitest, jalankan typecheck/lint, & verifikasi build dist/** (Pengujian Unit, Audit Manifest V3, & Build Produksi) *(deps: alarm-audio/integrasi-ui-nyata)*
