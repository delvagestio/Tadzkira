# Design System: Tadzkira
**Project ID:** 5610926580528398291

## 1. Visual Theme, Atmosphere & Business Purpose
Tadzkira embodies a serene, manuscript-inspired Islamic sanctuary aesthetic carried from the Phase 1 browser extension into a unified mobile-first Web PWA, Capacitor Android application, and focused desktop governance portal. Every surface builds user trust and calm operational focus for daily worship routines: five-time prayer tracking, Digital Al-Qur'an Tajweed reading, Doa Harian, Amaliah TQN Pondok Pesantren Suryalaya, Maulid Nabi, and Sholat Sunnah (Abah Anom) without clutter or intrusive account walls. Crisp botanical sage neutrals, deep sanctuary emerald anchors, and warm parchment citations communicate textual authenticity and spiritual focus across light and dark reading sessions.

## 2. Color Palette & Functional Roles

### Light Mode (Default Sanctuary Theme)
- **Soft Mint Mist** (`#f4f7f5`): Global page canvas background that reduces glare during pre-dawn Subuh and late Isya reading.
- **Crisp Ivory White** (`#ffffff`): Primary elevated card and modal container surface.
- **Pale Sage Tint** (`#ebf1ec`): Secondary pale well for inactive filter pills, progress tracks, search inputs, and compact list wells.
- **Warm Alabaster Green** (`#fbfdfb`): Dedicated reading backdrop for extended Al-Qur'an, Doa, Maulid, and Amaliah passages.
- **Deep Forest Ink** (`#10241b`): Primary high-contrast body copy, headings, and tabular prayer times (WCAG AAA >= 14.7:1 on `#f4f7f5` and `#ffffff`).
- **Soft Pine Slate** (`#4a6156`): Secondary muted labels, Hijri dates, helper captions, and source subtitles (WCAG AA >= 6.0:1 on `#f4f7f5` and `#ffffff`).
- **Sage Hairline** (`#c2d4ca`): Subtle 1px structural divider borders.
- **Strong Sage Divider** (`#6c8779`): Focused input outlines, WCAG 1.4.11 (`>= 3.4:1` on pale wells and `3.9:1` on white) control boundaries, and interactive dividers.
- **Sanctuary Emerald** (`#12633d`): Primary brand accent ink, active navigation pills, primary CTA fills, and active toggle indicators (WCAG AA >= 6.9:1 on `#f4f7f5` and `#ffffff`).
- **Deep Hover Emerald** (`#0d4e2f`): Pressed and hover fill states for primary Sanctuary Emerald actions.
- **Soft Emerald Wash** (`#e2f1e8`): Active row highlights, positive status badges, and selected chip fills.
- **Heritage Ochre Gold** (`#8c5f0d`): Spiritual heritage accent ink for Pondok Pesantren Suryalaya attribution icons, active prayer badges, and manuscript flourishes (WCAG AA >= 4.8:1 on `#f4f7f5` and `#ffffff`).
- **Warm Parchment Gold** (`#f8f1e1`): Warm tinted badge and mushaf reading banner fill pairing with Heritage Ochre Gold.
- **Deep Sanctuary Pine** (`#115736`): Rich hero countdown banner background anchoring the top of the Prayer Dashboard.
- **Warm Mist Hero Pair** (`#f7fbf8`): Crisp light lettering rendered inside the Deep Sanctuary Pine hero card (`#115736`, WCAG AAA >= 8.4:1).
- **Countdown Gold Highlight** (`#f0c352`): Prayer cycle progress rail fill and active indicator inside the hero countdown card.
- **Crimson Alert** (`#b42318`): Immediate audio stop button, destructive reset confirmation, and validation error ink (WCAG AA >= 5.2:1 on `#f4f7f5` and `#ffffff`).
- **Soft Blush Tint** (`#fee4e2`): Subtle alert banner and error pill backdrop.

### Dark Mode (`prefers-color-scheme: dark` & Manual Toggle)
- **Night Forest Canvas** (`#0b1410`): Deep restful night canvas preventing harsh screen brightness during tahajud or Subuh sessions.
- **Deep Forest Surface** (`#122019`): Primary elevated dark card and drawer background.
- **Muted Pine Surface** (`#182b22`): Secondary pill, input well, and grouped list surface.
- **Elevated Pine Surface** (`#16261e`): Elevated mushaf reading pane and modal container background.
- **Soft Parchment On-Dark** (`#edf4ef`): Primary readable light pairing on dark surface `#122019` (WCAG AAA >= 13.8:1).
- **Muted Sage On-Dark** (`#9eb3a7`): Secondary metadata, Hijri dates, and captions on dark surface `#122019` (WCAG AA >= 7.1:1).
- **Deep Pine Border** (`#2c4739`): Crisp hairline separators in dark mode (`#527d66` `--border-strong` for WCAG `>= 3:1` control boundaries).
- **Emerald Glow Accent** (`#2ea06c`): Primary filled buttons on dark surface `#0b1410` (`#38b57c` hover, `#173a29` soft wash).
- **Emerald Soft-Wash Pair** (`#6ee7b7`): High-contrast dark-mode emerald accents rendered on dark surface `#173a29` (`>= 7:1` WCAG AA/AAA).
- **Warm Lantern Gold** (`#e9c46a`): Dark-mode Heritage Gold badge and PP Suryalaya citation accent on dark surface `#2e240e`.
- **Deep Hero Pine** (`#103725`): Calm deep forest hero countdown card surface paired with `#f1f7f3` hero lettering.

### Harmonized Calm Tajweed Color System
Designed to remain clearly distinguishable and accessible without harsh neon saturation:
- **Ghunnah / Nasalization** (`#b45309`): Warm Terracotta Ochre in light mode (`#f59e0b` on dark surface `#16261e`).
- **Idgham Bighunnah & Ikhfa** (`#7e22ce`): Royal Deep Plum in light mode (`#c084fc` on dark surface `#16261e`).
- **Iqlab** (`#1d4ed8`): Calm Sapphire Indigo in light mode (`#60a5fa` on dark surface `#16261e`).
- **Qalqalah** (`#0f766e`): Deep Teal Cerulean in light mode (`#2dd4bf` on dark surface `#16261e`).
- **Mad Wajib & Jaiz** (`#be123c`): Muted Crimson Rose in light mode (`#fb7185` on dark surface `#16261e`).
- **Idgham Bilaghunnah & Silent Letters** (`#475569`): Soft Slate Charcoal in light mode (`#94a3b8` on dark surface `#16261e`).

## 3. Typography Rules
- **UI & Latin Transliteration Font:** Self-hosted variable **Plus Jakarta Sans** (`400`-`700`, normal & italic `.woff2` under `apps/web/public/fonts/`), using bold weight (700) for hero countdowns and screen titles, semi-bold (600) for section headers and button labels, and regular (400) for Indonesian translations and helper copy. All digital prayer clocks, countdown timers, and Tasbih counters enforce `tabular-nums` so digits never jitter as seconds tick.
- **Sacred Arabic Mushaf Font:** Official Kemenag RI **LPMQ Isep Misbah** (`LPMQ-Isep-Misbah.woff2`, bundled offline), right-to-left (`dir="rtl"`), Arabic ligatures enabled (`"liga" 1, "calt" 1`), generous `2.2` line height and spacious vertical padding so diacritics (harakat), Tajweed colors, and verse markers never clip or collide.
- **Reader Accessibility Scale:** User-adjustable compact `36px` `rounded-xl` `A-` / `A+` typography scale (`ReaderScaleControl`, preserving `44px` expanded touch targets) backed by fluid `rem`-based Mushaf text sizes (scaling cleanly up to 200% OS zoom) persisted locally for Al-Qur'an, Doa Harian, Amaliah TQN, Maulid, and Sholat Sunnah.

## 4. Component Stylings & Interactive States
- **Buttons & shadcn/ui Primitives (`apps/web/src/components/ui/`):** Reusable Radix UI + Tailwind v4 components (`Button`, `Card`, `Badge`, `Tabs`, `Accordion`, `Dialog`, `AlertDialog`, `Sheet`, `Slider`, `Switch`, `Separator`, `Skeleton`, `Toaster`) themed natively to Sanctuary Emerald, Heritage Ochre Gold, and Sage Hairline tokens. All interactive targets enforce a minimum `44px` touch height with `:focus-visible` outlines, `aria-current`/`aria-pressed` semantics, and crisp tactile press feedback.
- **Accessible Modals & Native Bottom Sheets (`Dialog`, `AlertDialog`, `Sheet`):** Center modals (`Hadits Lengkap`), confirmation alerts (`Reset Tasbih`), and mobile bottom sheets (`114-Surah Index`, `514-City Picker`, Admin Revision Drawer) leverage Radix UI focus traps, `Escape` dismissal, and portal rendering.
- **Mobile Header, Bottom Navigation & Android `SystemBars` Insets:** Proportionate sticky header pairing a `44px` (`h-11 w-11`) Tadzkira emblem (`rounded-[12px]`) and 2-line brand/location block (`Tadzkira` + city label) with matching `44px` `rounded-xl` theme and Settings buttons on the right. Calm fixed 5-item bottom tab bar with crisp 1-word mobile labels (`Jadwal`, `Al-Qur'an`, `Doa`, `TQN`, `Ibadahku`), `18px` icons, comfortable `py-1.5` breathing room, and full labels on desktop. Android APK launches via AndroidX `Theme.SplashScreen` (`windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`, `postSplashScreenTheme: @style/AppTheme.NoActionBar`) and `SplashScreen.installSplashScreen(this)` before `EdgeToEdge.enable(this)` (plus `SystemBars.insetsHandling: "native"` without `viewport-fit=cover`, with legacy Capacitor `splash.png` drawables removed), guaranteeing zero ActionBar header collision or Capacitor splash leakage.
- **Official Tadzkira Brand & Android Adaptive Icons:** Android APK (`ic_launcher`, `ic_launcher_round`, adaptive `ic_launcher_foreground` + Android 13 monochrome vector, mipmaps `mdpi`-`xxxhdpi`) and PWA manifest (`192px`, `512px`, `maskable`, `apple-touch-icon`) use the official emerald-gold dome, mihrab, crescent moon, and twin acoustic wave emblem.
- **Mushaf Reading Cards:** Warm Alabaster Green or Crisp Ivory cards (with flat inline mode inside accordions) pairing spacious RTL LPMQ Arabic calligraphy at the top, optional muted Latin transliteration below, and clear Indonesian translation with guarded Copy and Bookmark jump actions.
- **PP Suryalaya Verification Badge:** Pill-shaped Warm Parchment Gold badge with Heritage Ochre Gold border and verification icon reading official Pondok Pesantren Suryalaya citation metadata on every TQN Amaliah and Sholat Sunnah (*Abah Anom*) screen.
- **Interactive Tasbih Counter:** Ergonomic centered circular Sanctuary Emerald tap ring allowing step-item selection, standalone `33`/`99`/`165` presets, `-1` undo correction, large `tabular-nums` current count / target cycle, round completion indicator, and guarded Reset `alertdialog`.
- **Native Android Alarm Diagnostics, Back Navigation, Haptics & Offline Guidance:** Settings displays live Android notification and exact-alarm permission checks with 1-tap actions (`Aktifkan` / `Buka Pengaturan Alarm`), rolling 7-day scheduled counts across 3 dedicated audio channels (`tarhiim.wav`, `adzan_subuh.wav`, `adzan_regular.wav`), and offline APK API diagnostics. Al-Qur'an surfaces a quick **Terakhir Dibaca** resume card, and Ibadahku exports JSON backups via the native Android share sheet.

## 5. Layout, Rhythm & Mobile Responsiveness
- **Mobile Worship Viewport (`390px` baseline, `< 768px` reflow up to tablet/desktop):** Single-column calm reading rhythm with consistent `16px` horizontal gutters, comfortable `12px`-`16px` vertical card gaps, sticky compact headers with quick font-size and search controls, and `44px` minimum interactive touch targets across all phone widths (`360px`-`430px`).
- **Desktop Admin Governance Viewport (`/admin`, `1440px` baseline):** Clean two-column administrative workspace with a fixed `240px` left navigation sidebar (Sources, Amaliah TQN, Maulid, Sholat Sunnah, Doa, Revisions), central structured Arabic/Latin/Indonesian form paired with a live LPMQ mushaf preview pane, and slide-over audit history drawer.
- **Zero Horizontal Overflow:** All horizontal tab strips, Tajweed toggle + Ayah jump bars, and Tarhiim 2-tier steppers wrap or compress cleanly inside narrow mobile viewports with zero horizontal scrollbars.

## 6. Motion & Micro-Interactions
- **WCAG Motion Pause & Reduced-Motion Control:** Decorative animations exceeding 5 seconds (gentle breathing glow on the Tadzkira lantern emblem and subtle prayer-phase icon motion) are strictly bound to both `@media (prefers-reduced-motion: reduce)` and a persistent **Kurangi Animasi** toggle in Settings (`data-reduce-motion="true"` on `<html>`), allowing users to pause all decorative motion with one tap.
- **Non-Interactive Emblem Rule:** Decorative animated emblems (`TadzkiraLogo` and per-prayer phase icons) keep `cursor: default`, zero `onClick` handlers, and zero hover/press scaling so users never mistake decorative symbols for clickable buttons.
- **Tactile Press & Haptic Feedback:** Interactive buttons apply a subtle `scale(0.97)` active press transition (`120ms ease-out`), while the Tasbih tap ring supports toggleable Capacitor Haptics (`ImpactStyle.Light` per count and `NotificationType.Success` on round completion).
- **Gentle Transitions:** Screen view switches (`tadzkira-enter`) and Radix UI dialogs/sheets use short fade-and-slide transitions (`<= 200ms`) that gracefully collapse to instant transitions when **Kurangi Animasi** or OS reduced-motion is active.

## 7. Anti-Slop Guardrails (Never-Do Rules)
- **No Duplicate Header City Pill:** Never duplicate the active city pill inside the hero countdown card when the sticky header directly above already displays the active location.
- **No Redundant Progress Percentages:** Never display redundant numeric percentage labels alongside the hero prayer cycle progress rail.
- **No Repetitive Row Clutter:** Keep prayer rows optically symmetric (`36px` `rounded-xl` phase icon on the left paired with a matching `36px` `rounded-xl` mute toggle on the right carrying a `44px` expanded touch target) and never repeat Tarhiim subtitle lines on every row.
- **Deterministic Indonesian Hijri Formatting:** Format Hijri dates deterministically in Indonesian (`2 Rajab 1448 H`) using numeric Islamic calendar parts and Julian fallback so Android WebView ICU never renders Gregorian month names or `SM` eras.
- **Single-Row Narrow-Screen Controls:** Keep `360px`-`390px` controls unwrapped: `36px` `rounded-xl` `ReaderScaleControl` alongside section headers, `whitespace-nowrap` 3-column `Tabs` in Amaliah TQN, compact single-row `Tajwid` toggle + Ayah jump form in Al-Qur'an, and structured 2-tier mobile Tarhiim steppers (`Jeda sebelum Adzan` + `- 5 mnt +`) in Settings.
- **Summary-First Hadith Card:** Display only a concise Hadith summary on the dashboard card with one **Tampilkan semua** action opening the full Arabic, Latin, and Indonesian modal.
- **Visual & Copy Hygiene:** Never use pure `#000000`, generic system-default copy cliches, or em-dash punctuation inside Indonesian UI labels or user-facing microcopy.

## 8. Core Screen Inventory & Business Flows (PRD -> Stitch)
1. **Home & Prayer Schedule Dashboard (`MOBILE`):** Proportionate `44px` sticky header (`Tadzkira` + city label, `rounded-xl` theme & Settings buttons), compact Deep Sanctuary Pine countdown hero (Indonesian Hijri + Gregorian date, source pill, sentence-case countdown + `Waktu masuk` time capsule, clean gold progress rail), 5 optically symmetric prayer rows (`Subuh`-`Isya` fully visible without bottom-nav clipping), 5-minute summary-first Shahih Hadith card, quick audio playback bar, and Doa Setelah Adzan card.
2. **Digital Al-Qur'an Tajweed Reader (`MOBILE`):** Compact **Terakhir Dibaca** resume banner card, Surah search & filter header with visible labels and `36px` `A-`/`A+` scale control, single-row `Tajwid: Aktif` toggle + `Ayat` jump form, Tajweed color legend chips, `rem`-scaled LPMQ Ayah cards with `Tandai Terakhir Dibaca`, Indonesian translation, local bookmarking, and empty-state search feedback.
3. **Amaliah TQN PP Suryalaya Hub & Tasbih Reader (`MOBILE`):** Daily (*Dzikir Harian*), Weekly (*Khataman*), and Monthly (*Manaqib*) single-line 3-column tabs, compact `A-`/`A+` scale control, Warm Parchment Gold PP Suryalaya citation badge, ordered litany steps, and interactive circular Tasbih counter.
4. **Doa Harian & Maulid Nabi S.A.W. Reader (`MOBILE`):** Dedicated header row with title + `36px` `A-`/`A+` scale control above full-width rounded `Doa Harian` / `Maulid Nabi SAW` tabs, search input, category filter pills, and calm mushaf reading cards with Copy action.
5. **Sholat Sunnah (Abah Anom) & Ibadahku Log (`MOBILE`):** PP Suryalaya-verified *Sholat Sunnah* guide cards (*niat*, *rakaat*, procedure) paired with Today's Local Daily Worship Checklist and JSON backup button.
6. **Settings & Audio Manager (`MOBILE`):** Interactive Android Alarm & API Connection status card (1-tap notification and exact-alarm permission checks, 7-day scheduled alarm count, offline APK indicator), automatic geolocation status card + 514-city sheet with empty state, Theme selector + **Kurangi Animasi** & **Getar Haptik Tasbih** toggles, structured 2-tier mobile Tarhiim rule steppers (Subuh 10m locked, Dzuhur/Ashar/Maghrib 5-10m with `Jeda sebelum Adzan` label, Isya locked OFF), and 4-slot audio grid (`Bundled`, `Upload <= 15 MB`, labeled `HTTPS`).
7. **Single-Admin Content Verification CMS (`DESKTOP`):** Fixed sidebar navigation, PP Suryalaya reference source selector lock, structured Arabic/Latin/Indonesian editor with live LPMQ preview, and `content_revisions` audit drawer.
