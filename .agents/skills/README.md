# Agent Skills untuk Proyek Tadzkira

Daftar skill relevan yang digunakan secara *on-demand* saat mengembangkan proyek Tadzkira (lihat indeks di `GEMINI.md`):

- `chrome-extensions` — Standar wajib Manifest V3 (Service Worker stateless, `chrome.alarms`, `chrome.offscreen`, izin minimal, keamanan CSP).
- `frontend-tailwind` — Penataan tampilan modern dengan Tailwind CSS v4 dan token tema yang konsisten.
- `clean-code` — Struktur kode modular, fungsi ringkas, dan pemisahan tanggung jawab.
- `unit-testing` — Pengujian unit deterministik untuk logika jadwal sholat, aturan Tarhiim, dan validasi data.
- `security-basics` — Keamanan validasi input, penanganan URL streaming audio, dan larangan hardcode rahasia.
- `responsive-design` — Tampilan rapi pada jendela popup ekstensi maupun halaman options, serta fondasi UI mobile Tahap 2.
- `local-prd-kanban` — Memecah `docs/PRD.md` menjadi papan tugas bertahap di `.kanban/` saat siap mulai koding.

Jika proyek membutuhkan skill tambahan khusus di kemudian hari, simpan salinan atau definisinya di folder `.agents/skills/` ini.
