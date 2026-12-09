# Design System: Tadzkira
**Project ID:** 5610926580528398291

## 1. Visual Theme & Atmosphere
Tadzkira embodies a serene, manuscript-inspired Islamic sanctuary aesthetic carried directly from the Phase 1 browser extension into a unified mobile-first Web PWA, Capacitor Android application, and focused desktop governance portal. Every surface prioritizes spiritual calm, visual breathing room, and effortless readability—balancing crisp botanical sage-tinted neutrals, deep sanctuary emerald anchors, warm parchment highlights for sacred Arabic mushaf passages, and dignified zero-clutter data density. Decorative brand emblems and prayer phase markers feel gently alive yet remain strictly calm and non-distracting.

## 2. Color Palette & Roles

### Light Mode (Default Sanctuary Theme)
* **Soft Mint Mist (`#f4f7f5`):** Global page canvas background that reduces glare during pre-dawn Subuh and late Isya reading.
* **Crisp Ivory White (`#ffffff`):** Primary elevated card and modal container surface.
* **Pale Sage Tint (`#ebf1ec`):** Secondary surface for inactive filter pills, progress tracks, search inputs, and compact list wells.
* **Warm Alabaster Green (`#fbfdfb`):** Dedicated reading card backdrop for extended Al-Qur'an, Doa, Maulid, and Amaliah passages.
* **Deep Forest Ink (`#10241b`):** Primary high-contrast body copy, headings, and tabular prayer times.
* **Soft Pine Slate (`#4a6156`):** Secondary muted labels, Hijri dates, helper captions, and source subtitles.
* **Sage Hairline (`#d1ded6`):** Subtle 1px structural card and input borders.
* **Strong Sage Divider (`#b3c7bc`):** Focused input outlines, modal dividers, and interactive boundary edges.
* **Sanctuary Emerald (`#12633d`):** Primary brand accent, active bottom navigation items, primary CTA buttons, and active mute/toggle states.
* **Deep Hover Emerald (`#0d4e2f`):** Pressed and hover states for primary Sanctuary Emerald actions.
* **Soft Emerald Wash (`#e2f1e8`):** Active row highlights, positive status badges, and subtle selected chip fills.
* **Heritage Ochre Gold (`#8c5f0d`):** Spiritual heritage accent used for Pondok Pesantren Suryalaya attribution icons, active prayer badges, and manuscript flourishes.
* **Warm Parchment Gold (`#f8f1e1`):** Warm tinted badge and mushaf reading banner fill pairing with Heritage Ochre Gold text.
* **Deep Sanctuary Pine (`#115736`):** Rich hero countdown banner background anchoring the top of the Prayer Dashboard.
* **Warm Mist Hero Text (`#f7fbf8`):** Crisp light text rendered inside the Deep Sanctuary Pine hero countdown banner.
* **Countdown Gold Highlight (`#f0c352`):** Prayer cycle progress rail fill and subtle active indicator inside the hero countdown card.
* **Crimson Alert (`#b42318`):** Immediate audio stop button, destructive reset confirmation, and validation errors.
* **Soft Blush Tint (`#fee4e2`):** Subtle alert banner and error pill backdrop.

### Dark Mode (`prefers-color-scheme: dark` & Manual Toggle)
* **Night Forest Canvas (`#0b1410`):** Deep restful night canvas preventing harsh screen brightness during tahajud or Subuh sessions.
* **Deep Forest Surface (`#122019`):** Primary elevated dark card and drawer background.
* **Muted Pine Surface (`#182b22`):** Secondary pill, input well, and grouped list surface.
* **Elevated Pine Surface (`#16261e`):** Elevated mushaf reading pane and modal container background.
* **Soft Parchment Ink (`#edf4ef`):** Primary readable light text on dark surfaces.
* **Muted Sage Ink (`#9eb3a7`):** Secondary metadata, Hijri dates, and captions in dark mode.
* **Deep Pine Border (`#253d31`):** Crisp hairline separators in dark mode (`#365746` for active borders).
* **Emerald Glow Accent (`#2ea06c`):** Primary interactive buttons and active states (`#38b57c` hover, `#173a29` soft wash).
* **Warm Lantern Gold (`#e9c46a`):** Dark-mode Heritage Gold text and PP Suryalaya citation icon (`#2e240e` warm dark badge surface).
* **Deep Hero Pine (`#103725`):** Calm deep forest hero countdown card surface paired with `#f1f7f3` hero text.

### Harmonized Calm Tajweed Color System
Designed to remain clearly distinguishable and accessible without harsh neon saturation:
* **Ghunnah / Nasalization:** Warm Terracotta Ochre (`#b45309` light / `#f59e0b` dark)
* **Idgham Bighunnah & Ikhfa:** Royal Deep Plum (`#7e22ce` light / `#c084fc` dark)
* **Iqlab:** Calm Sapphire Indigo (`#1d4ed8` light / `#60a5fa` dark)
* **Qalqalah:** Deep Teal Cerulean (`#0f766e` light / `#2dd4bf` dark)
* **Mad Wajib & Jaiz:** Muted Crimson Rose (`#be123c` light / `#fb7185` dark)
* **Idgham Bilaghunnah & Silent Letters:** Soft Stone Gray (`#64748b` light / `#94a3b8` dark)

## 3. Typography Rules
* **UI & Latin Transliteration Font:** Plus Jakarta Sans with clean humanist geometry—bold weight (700) for hero countdowns and screen titles, semi-bold (600) for section headers and button labels, and regular (400) for Indonesian translations and helper copy. All digital prayer clocks, countdown timers, and Tasbih counters enforce `tabular-nums` so digits never jitter as seconds tick.
* **Sacred Arabic Mushaf Font:** Official Kemenag RI **LPMQ Isep Misbah** (`LPMQ-Isep-Misbah.woff2`, bundled offline), right-to-left (`dir="rtl"`), Arabic ligatures enabled (`"liga" 1, "calt" 1`), generous `2.2` line height and spacious vertical padding so diacritics (harakat), Tajweed colors, and verse markers never clip or collide.
* **Reader Accessibility Scale:** User-adjustable `A-` / `A+` typography scale persisted locally for Al-Qur'an, Doa Harian, Amaliah TQN, Maulid, and Sholat Sunnah.

## 4. Component Stylings
* **Buttons:** Gently pill-shaped (`9999px`) for quick filters and audio controls, and softly rounded (`12px`) for primary Sanctuary Emerald form actions. All interactive targets enforce a minimum `44px` touch height with crisp tactile press feedback (`scale(0.97)` on active tap).
* **Cards & Containers:** Softly rounded (`16px`) cards framed by a crisp `1px` Sage Hairline border with whisper-soft elevation instead of heavy drop shadows.
* **Inputs & Forms:** Crisp Ivory White fill with `12px` rounded corners, Sage Hairline border, and a clear Sanctuary Emerald focus ring.
* **Mobile Bottom Navigation:** Calm fixed 5-item bottom tab bar (`Jadwal`, `Al-Qur'an`, `Doa & Maulid`, `Amaliah TQN`, `Ibadahku`) with generous touch spacing and top-right Settings icon access.
* **Mushaf Reading Cards:** Warm Alabaster Green or Crisp Ivory surfaces pairing spacious RTL LPMQ Arabic text at the top, optional muted Latin transliteration below, and clear Indonesian translation with quick Copy and Bookmark actions.
* **PP Suryalaya Verification Badge:** Pill-shaped Warm Parchment Gold badge with Heritage Ochre Gold border and verification icon reading official Pondok Pesantren Suryalaya citation metadata on every TQN Amaliah and Sholat Sunnah (*Abah Anom*) screen.
* **Interactive Tasbih Counter:** Ergonomic centered circular Sanctuary Emerald tap ring with large `tabular-nums` current count / target cycle (e.g., 33, 99, 165), subtle ripple feedback, and guarded Reset confirmation.
* **Decorative Non-Clickable Emblems:** The Tadzkira geometric lantern logo and per-prayer phase icons use `cursor: default`, zero press scaling, and calm animations strictly wrapped in `prefers-reduced-motion` guards.

## 5. Layout Principles & UI Hygiene Guardrails
* **Mobile Worship Viewport (`390px` baseline, responsive up to tablet/desktop):** Single-column calm reading rhythm with consistent `16px` horizontal gutters, comfortable `12px–16px` vertical card gaps, and sticky compact headers with quick font-size and search controls.
* **Desktop Admin Governance Viewport (`/admin`, `1440px` baseline):** Clean two-column administrative workspace with a fixed `240px` left navigation sidebar (Sources, Amaliah TQN, Maulid, Sholat Sunnah, Doa, Revisions), central structured Arabic/Latin/Indonesian form paired with a live LPMQ mushaf preview pane, and slide-over audit history drawer.
* **Anti-Clutter Guardrails:**
  * Never display redundant numeric percentage labels alongside the hero prayer cycle progress rail.
  * Never repeat Tarhiim subtitle lines on every prayer row—keep each prayer row balanced with phase icon, prayer name, single schedule time, and compact mute toggle.
  * Display only a concise Hadith summary on the dashboard card with one **Tampilkan semua** action opening the full Arabic, Latin, and Indonesian modal.

## 6. Planned Stitch Prototype Screen Map (`5610926580528398291`)
1. **Home & Prayer Schedule Dashboard (`MOBILE`):** Auto-location pill, Deep Sanctuary Pine countdown hero & clean progress rail, 5 streamlined prayer rows, 5-minute summary-first Shahih Hadith card, quick audio playback bar, and Doa Setelah Adzan card.
2. **Digital Al-Qur'an Tajweed Reader (`MOBILE`):** Surah search & filter header, Tajweed color legend chips, Ayah cards in LPMQ Arabic with Tajweed highlights, Indonesian translation, and local bookmarking.
3. **Amaliah TQN PP Suryalaya Hub & Tasbih Reader (`MOBILE`):** Daily (*Dzikir Harian*), Weekly (*Khataman*), and Monthly (*Manaqib*) selector, Warm Parchment Gold PP Suryalaya citation badge, ordered litany steps, and interactive circular Tasbih counter.
4. **Doa Harian & Maulid Nabi S.A.W. Reader (`MOBILE`):** Categorized Doa & Maulid tabs, search input, `A-/A+` reader controls, and calm mushaf reading cards with Copy action.
5. **Sholat Sunnah (Abah Anom) & Ibadahku Log (`MOBILE`):** PP Suryalaya-verified *Sholat Sunnah* guide cards (*niat*, *rakaat*, procedure) paired with Today's Local Daily Worship Checklist and JSON backup button.
6. **Settings & Audio Manager (`MOBILE`):** Automatic geolocation status card, deterministic Tarhiim rule controls (Subuh 10m locked, Dzuhur/Ashar/Maghrib 5–10m, Isya locked OFF), 4-slot audio grid (`Bundled`, `Upload <= 15 MB`, `HTTPS`), and browser tab-sleep / Android `.apk` notice.
7. **Single-Admin Content Verification CMS (`DESKTOP`):** Fixed sidebar navigation, PP Suryalaya reference source selector lock, structured Arabic/Latin/Indonesian editor with live LPMQ preview, and `content_revisions` audit drawer.
