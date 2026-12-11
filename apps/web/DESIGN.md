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
* **Sage Hairline (`#c2d4ca`):** Subtle 1px structural card and input borders.
* **Strong Sage Divider (`#6c8779`):** Focused input outlines, WCAG 1.4.11 (`>= 3.4:1` on surface-muted / `3.9:1` on white) control boundaries, and interactive dividers.
* **Sanctuary Emerald (`#12633d`):** Primary brand accent, active navigation pills, primary CTA buttons, and active mute/toggle fills (`--accent-ink` matches `#12633d` on light soft surfaces).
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
* **Deep Pine Border (`#2c4739`):** Crisp hairline separators in dark mode (`#527d66` `--border-strong` for WCAG `>= 3:1` control boundaries).
* **Emerald Glow Accent (`#2ea06c`):** Primary filled buttons paired with `#0b1410` dark contrast text (`#38b57c` hover, `#173a29` soft wash).
* **Emerald Soft-Wash Ink (`#6ee7b7` `--accent-ink`):** High-contrast dark-mode emerald text/icon ink rendered on dark `#173a29` soft-wash badges and pills (`>= 7:1` WCAG AA/AAA).
* **Warm Lantern Gold (`#e9c46a`):** Dark-mode Heritage Gold text and PP Suryalaya citation icon (`#2e240e` warm dark badge surface).
* **Deep Hero Pine (`#103725`):** Calm deep forest hero countdown card surface paired with `#f1f7f3` hero text.

### Harmonized Calm Tajweed Color System
Designed to remain clearly distinguishable and accessible without harsh neon saturation:
* **Ghunnah / Nasalization:** Warm Terracotta Ochre (`#b45309` light / `#f59e0b` dark)
* **Idgham Bighunnah & Ikhfa:** Royal Deep Plum (`#7e22ce` light / `#c084fc` dark)
* **Iqlab:** Calm Sapphire Indigo (`#1d4ed8` light / `#60a5fa` dark)
* **Qalqalah:** Deep Teal Cerulean (`#0f766e` light / `#2dd4bf` dark)
* **Mad Wajib & Jaiz:** Muted Crimson Rose (`#be123c` light / `#fb7185` dark)
* **Idgham Bilaghunnah & Silent Letters:** Soft Slate Charcoal (`#475569` light / `#94a3b8` dark)

## 3. Typography Rules
* **UI & Latin Transliteration Font:** Self-hosted variable **Plus Jakarta Sans** (`400`–`700`, normal & italic `.woff2` under `apps/web/public/fonts/`)—bold weight (700) for hero countdowns and screen titles, semi-bold (600) for section headers and button labels, and regular (400) for Indonesian translations and helper copy. All digital prayer clocks, countdown timers, and Tasbih counters enforce `tabular-nums` so digits never jitter as seconds tick.
* **Sacred Arabic Mushaf Font:** Official Kemenag RI **LPMQ Isep Misbah** (`LPMQ-Isep-Misbah.woff2`, bundled offline), right-to-left (`dir="rtl"`), Arabic ligatures enabled (`"liga" 1, "calt" 1`), generous `2.2` line height and spacious vertical padding so diacritics (harakat), Tajweed colors, and verse markers never clip or collide.
* **Reader Accessibility Scale:** User-adjustable compact `36px` `rounded-xl` `A-` / `A+` typography scale (`ReaderScaleControl`, preserving `44px` expanded touch targets) backed by fluid `rem`-based Mushaf text sizes (scaling cleanly up to 200% OS zoom) persisted locally for Al-Qur'an, Doa Harian, Amaliah TQN, Maulid, and Sholat Sunnah.

## 4. Component Stylings
* **Buttons & shadcn/ui Primitives (`apps/web/src/components/ui/`):** Reusable Radix UI + Tailwind v4 components (`Button`, `Card`, `Badge`, `Tabs`, `Accordion`, `Dialog`, `AlertDialog`, `Sheet`, `Slider`, `Switch`, `Separator`, `Skeleton`, `Toaster`) themed natively to Sanctuary Emerald, Heritage Ochre Gold, and Sage Hairline tokens. All interactive targets enforce a minimum `44px` touch height with `:focus-visible` outlines, `aria-current`/`aria-pressed` semantics, and crisp tactile press feedback (`scale(0.97)` on active tap).
* **Accessible Modals & Native Bottom Sheets (`Dialog`, `AlertDialog`, `Sheet`):** Center modals (`Hadits Lengkap`), confirmation alerts (`Reset Tasbih`), and mobile bottom sheets (`114-Surah Index`, `514-City Picker`, Admin Revision Drawer) leverage Radix UI focus traps, `Escape` dismissal, and portal rendering.
* **Mobile Header, Bottom Navigation, & Android `SystemBars` Insets:** Proportionate sticky header pairing a `44px` (`h-11 w-11`) Tadzkira emblem (`rounded-[12px]`) and 2-line brand/location block (`Tadzkira` + city label) with matching `44px` `rounded-xl` theme and Settings buttons on the right. Calm fixed 5-item bottom tab bar with crisp 1-word mobile labels (`Jadwal`, `Al-Qur'an`, `Doa`, `TQN`, `Ibadahku`), `18px` icons, comfortable `py-1.5` breathing room, and full labels on desktop. Android APK launches via AndroidX `Theme.SplashScreen` (`windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`, `postSplashScreenTheme: @style/AppTheme.NoActionBar`) and `SplashScreen.installSplashScreen(this)` before `EdgeToEdge.enable(this)` (plus `SystemBars.insetsHandling: "native"` without `viewport-fit=cover`, with legacy Capacitor `splash.png` drawables removed), guaranteeing zero ActionBar `Tadz...` header collision or Capacitor splash drawable leakage.
* **Official Tadzkira Brand & Android Adaptive Icons:** Android APK (`ic_launcher`, `ic_launcher_round`, adaptive `ic_launcher_foreground` + Android 13 monochrome vector, mipmaps `mdpi`–`xxxhdpi`) and PWA manifest (`192px`, `512px`, `maskable`, `apple-touch-icon`) use the official emerald-gold dome, mihrab, crescent moon, and twin acoustic wave emblem.
* **Mushaf Reading Cards:** Warm Alabaster Green or Crisp Ivory surfaces (with flat inline mode inside accordions) pairing spacious RTL LPMQ Arabic text at the top, optional muted Latin transliteration below, and clear Indonesian translation with guarded Copy and Bookmark jump actions.
* **PP Suryalaya Verification Badge:** Pill-shaped Warm Parchment Gold badge with Heritage Ochre Gold border and verification icon reading official Pondok Pesantren Suryalaya citation metadata on every TQN Amaliah and Sholat Sunnah (*Abah Anom*) screen.
* **Interactive Tasbih Counter:** Ergonomic centered circular Sanctuary Emerald tap ring allowing step-item selection, standalone `33`/`99`/`165` presets, `-1` undo correction, large `tabular-nums` current count / target cycle, round completion indicator, and guarded Reset `alertdialog`.
* **Decorative Non-Clickable Emblems & Motion Pause Toggle:** The Tadzkira geometric lantern logo and per-prayer phase icons use `cursor: default`, zero press scaling, and calm animations guarded by both `prefers-reduced-motion` and a persistent **Kurangi Animasi** toggle in Settings (satisfying WCAG / R-39 pause control for >5s decorative motion).
* **Native Android Alarm Diagnostics, Back Navigation, Haptics, & Offline Guidance:** Settings displays live Android notification and exact-alarm permission checks with 1-tap actions (`Aktifkan` / `Buka Pengaturan Alarm`), rolling 7-day scheduled counts across 3 dedicated audio channels (`tarhiim.wav`, `adzan_subuh.wav`, `adzan_regular.wav`), and offline APK API diagnostics. Al-Qur'an surfaces a quick **Terakhir Dibaca** resume card, Tasbih supports toggleable tactile haptics, and Ibadahku exports JSON backups via the native Android share sheet.

## 5. Layout Principles & UI Hygiene Guardrails
* **Mobile Worship Viewport (`390px` baseline, responsive up to tablet/desktop):** Single-column calm reading rhythm with consistent `16px` horizontal gutters, comfortable `12px–16px` vertical card gaps, and sticky compact headers with quick font-size and search controls.
* **Desktop Admin Governance Viewport (`/admin`, `1440px` baseline):** Clean two-column administrative workspace with a fixed `240px` left navigation sidebar (Sources, Amaliah TQN, Maulid, Sholat Sunnah, Doa, Revisions), central structured Arabic/Latin/Indonesian form paired with a live LPMQ mushaf preview pane, and slide-over audit history drawer.
* **Anti-Clutter & Proportionate Mobile Rhythm Guardrails:**
  * Never duplicate the active city pill inside the hero countdown card when the sticky header directly above already displays the active location.
  * Never display redundant numeric percentage labels alongside the hero prayer cycle progress rail.
  * Keep prayer rows optically symmetric (`36px` `rounded-xl` phase icon on the left paired with a matching `36px` `rounded-xl` mute toggle on the right carrying a `44px` expanded touch target) and never repeat Tarhiim subtitle lines on every row.
  * Format Hijri dates deterministically in Indonesian (`<day> <Indonesian Hijri month> <year> H`, e.g., `2 Rajab 1448 H`) using numeric Islamic calendar parts + Julian fallback so Android WebView ICU never renders Gregorian month names or `SM` eras.
  * Keep `360px–390px` narrow-screen controls single-row and unwrapped: `36px` `rounded-xl` `ReaderScaleControl` alongside section headers, `whitespace-nowrap` 3-column `Tabs` in Amaliah TQN, compact single-row `Tajwid` toggle + Ayah jump form in Al-Qur'an, and structured 2-tier mobile Tarhiim steppers (`Jeda sebelum Adzan` + `- 5 mnt +`) in Settings.
  * Display only a concise Hadith summary on the dashboard card with one **Tampilkan semua** action opening the full Arabic, Latin, and Indonesian modal.

## 6. Planned Stitch Prototype Screen Map (`5610926580528398291`)
1. **Home & Prayer Schedule Dashboard (`MOBILE`):** Proportionate `44px` sticky header (`Tadzkira` + city label, `rounded-xl` theme & Settings buttons), compact Deep Sanctuary Pine countdown hero (Indonesian Hijri + Gregorian date, source pill, sentence-case countdown + `Waktu masuk` time capsule, clean gold progress rail), 5 optically symmetric prayer rows (`Subuh`–`Isya` fully visible without bottom-nav clipping), 5-minute summary-first Shahih Hadith card, quick audio playback bar, and Doa Setelah Adzan card.
2. **Digital Al-Qur'an Tajweed Reader (`MOBILE`):** Compact **Terakhir Dibaca** resume banner card, Surah search & filter header with visible labels and `36px` `A-/A+` scale control, single-row `Tajwid: Aktif` toggle + `Ayat` jump form, Tajweed color legend chips, `rem`-scaled LPMQ Ayah cards with `Tandai Terakhir Dibaca`, Indonesian translation, local bookmarking, and empty-state search feedback.
3. **Amaliah TQN PP Suryalaya Hub & Tasbih Reader (`MOBILE`):** Daily (*Dzikir Harian*), Weekly (*Khataman*), and Monthly (*Manaqib*) single-line 3-column tabs, compact `A-/A+` scale control, Warm Parchment Gold PP Suryalaya citation badge, ordered litany steps, and interactive circular Tasbih counter.
4. **Doa Harian & Maulid Nabi S.A.W. Reader (`MOBILE`):** Dedicated header row with title + `36px` `A-/A+` scale control above full-width rounded `Doa Harian` / `Maulid Nabi SAW` tabs, search input, category filter pills, and calm mushaf reading cards with Copy action.
5. **Sholat Sunnah (Abah Anom) & Ibadahku Log (`MOBILE`):** PP Suryalaya-verified *Sholat Sunnah* guide cards (*niat*, *rakaat*, procedure) paired with Today's Local Daily Worship Checklist and JSON backup button.
6. **Settings & Audio Manager (`MOBILE`):** Interactive Android Alarm & API Connection status card (1-tap notification and exact-alarm permission checks, 7-day scheduled alarm count, offline APK indicator), automatic geolocation status card + 514-city sheet with empty state, Theme selector + **Kurangi Animasi** & **Getar Haptik Tasbih** toggles, structured 2-tier mobile Tarhiim rule steppers (Subuh 10m locked, Dzuhur/Ashar/Maghrib 5–10m with `Jeda sebelum Adzan` label, Isya locked OFF), and 4-slot audio grid (`Bundled`, `Upload <= 15 MB`, labeled `HTTPS`).
7. **Single-Admin Content Verification CMS (`DESKTOP`):** Fixed sidebar navigation, PP Suryalaya reference source selector lock, structured Arabic/Latin/Indonesian editor with live LPMQ preview, and `content_revisions` audit drawer.
