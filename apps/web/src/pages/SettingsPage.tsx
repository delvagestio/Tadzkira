import {
  Lock,
  MapPin,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { useMemo, useState, type ChangeEvent } from "react";
import { PrayerPhaseIcon } from "../components/PrayerIcons";
import { validateCustomAudioFile, validateHttpsAudioUrl } from "../core/audioEngine";
import { AUDIO_SLOT_LABELS, PRAYER_LABELS, PRAYER_ORDER } from "../core/constants";
import { INDONESIA_CITIES } from "../core/indonesiaCities";
import { getRuntimePlatform } from "../core/nativeBridge";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  DailyPrayerSchedule,
  ThemePreference,
  UserPreferences,
} from "../core/types";
import { deleteCustomAudio, saveCustomAudio } from "../core/webDb";

export interface SettingsPageProps {
  prefs: UserPreferences;
  schedule: DailyPrayerSchedule;
  playback: AudioPlaybackState;
  isRefreshingLocation: boolean;
  onRefreshLocation: () => void;
  onSelectCity: (latitude: number, longitude: number) => void;
  onSavePreferences: (next: UserPreferences) => Promise<void>;
  onVolumeChange: (volume: number) => void;
  onPlaySlot: (slot: AudioSlot) => void;
  onStopAudio: () => void;
  onOpenAdmin: () => void;
}

const SLOTS: readonly AudioSlot[] = [
  "tarhiim",
  "adzan_regular",
  "adzan_subuh",
  "doa_adzan",
];

export function SettingsPage({
  prefs,
  schedule,
  playback,
  isRefreshingLocation,
  onRefreshLocation,
  onSelectCity,
  onSavePreferences,
  onVolumeChange,
  onPlaySlot,
  onStopAudio,
  onOpenAdmin,
}: SettingsPageProps) {
  const [slotErrors, setSlotErrors] = useState<Partial<Record<AudioSlot, string>>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const platform = getRuntimePlatform();

  const matchingCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const list = q
      ? INDONESIA_CITIES.filter(([name]) => name.toLowerCase().includes(q))
      : INDONESIA_CITIES;
    return list.slice(0, 12);
  }, [cityQuery]);

  async function updateTheme(theme: ThemePreference) {
    await onSavePreferences({
      ...prefs,
      theme,
      updatedAt: new Date().toISOString(),
    });
  }

  async function toggleFlexTarhiim(prayer: "dzuhur" | "ashar" | "maghrib") {
    const current = prefs.tarhiimRules[prayer];
    await onSavePreferences({
      ...prefs,
      tarhiimRules: {
        ...prefs.tarhiimRules,
        [prayer]: { ...current, enabled: !current.enabled },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function changeFlexMinutes(prayer: "dzuhur" | "ashar" | "maghrib", minutes: number) {
    const clamped = Math.min(10, Math.max(5, minutes));
    const current = prefs.tarhiimRules[prayer];
    await onSavePreferences({
      ...prefs,
      tarhiimRules: {
        ...prefs.tarhiimRules,
        [prayer]: { ...current, minutesBefore: clamped },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function updateAudioSource(slot: AudioSlot, sourceType: AudioSourceType) {
    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
    await onSavePreferences({
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          sourceType,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function updateStreamUrl(slot: AudioSlot, rawUrl: string) {
    const nextPrefs = {
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          streamUrl: rawUrl,
        },
      },
      updatedAt: new Date().toISOString(),
    };
    const check = validateHttpsAudioUrl(rawUrl);
    setSlotErrors((prev) => ({
      ...prev,
      [slot]: rawUrl.trim() && !check.valid ? check.reason : undefined,
    }));
    await onSavePreferences(nextPrefs);
  }

  async function handleFileUpload(slot: AudioSlot, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const validation = validateCustomAudioFile(file);
    if (!validation.valid) {
      setSlotErrors((prev) => ({ ...prev, [slot]: validation.reason }));
      return;
    }

    try {
      await saveCustomAudio({
        slot,
        fileName: file.name,
        mimeType: file.type || "audio/mpeg",
        sizeBytes: file.size,
        audioBlob: file,
        uploadedAt: new Date().toISOString(),
      });

      setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
      setStatusMessage(`Audio kustom "${file.name}" tersimpan lokal di perangkat.`);
      await onSavePreferences({
        ...prefs,
        audioPrefs: {
          ...prefs.audioPrefs,
          [slot]: {
            ...prefs.audioPrefs[slot],
            sourceType: "custom_idb",
            customFileName: file.name,
          },
        },
        updatedAt: new Date().toISOString(),
      });
    } catch {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: "Gagal menyimpan berkas audio ke penyimpanan lokal.",
      }));
    }
  }

  async function handleRemoveCustomAudio(slot: AudioSlot) {
    await deleteCustomAudio(slot);
    await onSavePreferences({
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          sourceType: "bundled",
          customFileName: undefined,
        },
      },
      updatedAt: new Date().toISOString(),
    });
    setStatusMessage("Audio kustom dihapus dan kembali ke audio bawaan.");
  }

  return (
    <div className="tadzkira-enter space-y-4">
      {statusMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs font-semibold text-accent-ink"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Tutup pemberitahuan"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Runtime Audio / Notification Guidance */}
      <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-xs text-gold">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            {platform === "android"
              ? "Info Alarm Sholat Android"
              : "Info Pemutaran Adzan Latar Belakang"}
          </p>
          <p className="mt-1 leading-relaxed">
            {platform === "android"
              ? "Pastikan izin notifikasi dan alarm akurat tetap aktif pada pengaturan sistem Android agar pengingat Tarhiim dan Adzan berbunyi tepat waktu saat layar mati."
              : "Di peramban web, audio Tarhiim dan Adzan berjalan saat tab Tadzkira aktif. Untuk alarm otomatis saat layar ponsel mati, pasang paket aplikasi Android Tadzkira."}
          </p>
        </div>
      </div>

      {/* Location Status + Searchable 514-City Manual Selector */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Lokasi &amp; Jadwal Kemenag RI</h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-accent-ink">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{prefs.location.displayLabel}</span>
            </p>
            <p className="mt-1 font-mono text-xs text-muted tabular-nums">
              {prefs.location.latitude.toFixed(4)}, {prefs.location.longitude.toFixed(4)} •{" "}
              {schedule.source === "KEMENAG_ONLINE" ? "MyQuran Kemenag RI" : "Offline Kemenag RI"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCityPickerOpen((prev) => !prev)}
              aria-expanded={cityPickerOpen}
              className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent"
            >
              Pilih Kota Manual
            </button>
            <button
              type="button"
              onClick={onRefreshLocation}
              disabled={isRefreshingLocation}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-contrast disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Deteksi GPS</span>
            </button>
          </div>
        </div>

        {cityPickerOpen && (
          <div className="mt-4 space-y-2.5 border-t border-border pt-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                aria-label="Cari kota atau kabupaten di Indonesia"
                placeholder="Ketik nama kota atau kabupaten (mis. Tasikmalaya, Bandung)..."
                className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
              />
            </div>

            <div className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {matchingCities.map(([cityName, lat, lon, cityId]) => (
                <button
                  key={cityId}
                  type="button"
                  onClick={() => {
                    onSelectCity(lat, lon);
                    setCityPickerOpen(false);
                    setCityQuery("");
                    setStatusMessage(`Lokasi diatur ke sekitar ${cityName}.`);
                  }}
                  className="tadzkira-press flex min-h-[44px] items-center justify-between rounded-xl border border-border bg-surface-elevated px-3 text-left text-xs font-semibold text-text hover:border-accent hover:bg-accent-soft"
                >
                  <span className="truncate">{cityName}</span>
                  <span className="ml-2 shrink-0 font-mono text-[11px] text-muted">{cityId}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Theme Mode Selector */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Tema Tampilan</h2>
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
          {(
            [
              { id: "system", label: "Ikuti Sistem" },
              { id: "light", label: "Terang" },
              { id: "dark", label: "Gelap" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={prefs.theme === item.id}
              onClick={() => updateTheme(item.id)}
              className={`tadzkira-press min-h-[44px] rounded-lg text-xs font-semibold ${
                prefs.theme === item.id
                  ? "bg-accent text-accent-contrast shadow-xs"
                  : "text-muted hover:text-text"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Deterministic Tarhiim Rules */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Aturan Sholawat Tarhiim</h2>
        <p className="mt-1 text-xs text-muted">
          Subuh terkunci 10 menit sebelum Adzan Subuh, sedangkan Isya tanpa Tarhiim.
        </p>

        <div className="mt-3 divide-y divide-border rounded-xl border border-border">
          {PRAYER_ORDER.map((prayer) => {
            const rule = prefs.tarhiimRules[prayer];
            const isFlex = prayer === "dzuhur" || prayer === "ashar" || prayer === "maghrib";
            return (
              <div key={prayer} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent-ink">
                    <PrayerPhaseIcon prayer={prayer} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-text">{PRAYER_LABELS[prayer]}</p>
                    <p className="text-xs text-muted">
                      {prayer === "subuh"
                        ? "Terkunci aktif 10 menit"
                        : prayer === "isya"
                          ? "Terkunci nonaktif"
                          : rule.enabled
                            ? `Aktif ${rule.minutesBefore} menit sebelum Adzan`
                            : "Nonaktif"}
                    </p>
                  </div>
                </div>

                {rule.locked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1.5 text-xs font-semibold text-muted">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{prayer === "subuh" ? "10 menit" : "OFF"}</span>
                  </span>
                ) : isFlex ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-border bg-surface-muted p-0.5">
                      <button
                        type="button"
                        disabled={!rule.enabled || rule.minutesBefore <= 5}
                        onClick={() => void changeFlexMinutes(prayer, rule.minutesBefore - 1)}
                        aria-label={`Kurangi menit Tarhiim ${PRAYER_LABELS[prayer]}`}
                        className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-text hover:bg-surface disabled:opacity-45"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-[54px] text-center font-mono text-xs font-bold tabular-nums text-text">
                        {rule.minutesBefore} mnt
                      </span>
                      <button
                        type="button"
                        disabled={!rule.enabled || rule.minutesBefore >= 10}
                        onClick={() => void changeFlexMinutes(prayer, rule.minutesBefore + 1)}
                        aria-label={`Tambah menit Tarhiim ${PRAYER_LABELS[prayer]}`}
                        className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-text hover:bg-surface disabled:opacity-45"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFlexTarhiim(prayer)}
                      aria-pressed={rule.enabled}
                      aria-label={`Tarhiim ${PRAYER_LABELS[prayer]}: ${rule.enabled ? "Aktif" : "Mati"}`}
                      className={`tadzkira-press min-h-[44px] rounded-full px-4 text-xs font-semibold ${
                        rule.enabled
                          ? "bg-accent text-accent-contrast"
                          : "border border-border bg-surface-muted text-muted"
                      }`}
                    >
                      {rule.enabled ? "Aktif" : "Mati"}
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Slot Hybrid Audio Settings */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-text">Sumber Audio 4 Slot</h2>
            <p className="mt-1 text-xs text-muted">
              Unggah rekaman pribadi hingga 15 MB secara lokal atau pakai URL streaming HTTPS.
            </p>
          </div>
          {playback.isPlaying && (
            <button
              type="button"
              onClick={onStopAudio}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-danger px-4 text-xs font-semibold text-danger-contrast"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Hentikan Uji Audio</span>
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-3">
          <Volume2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(prefs.volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label="Volume utama audio pengingat"
            className="tadzkira-slider w-full"
          />
          <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-muted">
            {Math.round(prefs.volume * 100)}%
          </span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {SLOTS.map((slot) => {
            const pref = prefs.audioPrefs[slot];
            const err = slotErrors[slot];
            const slotPlaying = playback.isPlaying && playback.trackSlot === slot;
            return (
              <div key={slot} className="rounded-xl border border-border bg-surface-elevated p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-text">{AUDIO_SLOT_LABELS[slot]}</p>
                  <button
                    type="button"
                    onClick={() => (slotPlaying ? onStopAudio() : onPlaySlot(slot))}
                    aria-label={
                      slotPlaying
                        ? `Hentikan ${AUDIO_SLOT_LABELS[slot]}`
                        : `Uji putar ${AUDIO_SLOT_LABELS[slot]}`
                    }
                    className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full ${
                      slotPlaying
                        ? "bg-danger text-danger-contrast"
                        : "bg-accent-soft text-accent-ink hover:bg-accent hover:text-accent-contrast"
                    }`}
                  >
                    {slotPlaying ? (
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "bundled", label: "Bawaan" },
                      { id: "custom_idb", label: "Unggah" },
                      { id: "stream_https", label: "HTTPS" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={pref.sourceType === mode.id}
                      onClick={() => updateAudioSource(slot, mode.id)}
                      className={`tadzkira-press min-h-[44px] rounded-full px-3 text-xs font-semibold ${
                        pref.sourceType === mode.id
                          ? "bg-accent text-accent-contrast"
                          : "border border-border bg-surface text-muted"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {pref.sourceType === "custom_idb" && (
                  <div className="mt-3 space-y-2">
                    <label className="tadzkira-press flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-border-strong bg-surface px-3 text-xs font-semibold text-accent-ink hover:bg-accent-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-ink">
                      <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 truncate">
                        {pref.customFileName || "Pilih file MP3/OGG/WAV/WebM"}
                      </span>
                      <input
                        type="file"
                        accept=".mp3,.ogg,.wav,.webm,audio/*"
                        onChange={(e) => handleFileUpload(slot, e)}
                        className="sr-only"
                      />
                    </label>
                    {pref.customFileName && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomAudio(slot)}
                        className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus audio kustom</span>
                      </button>
                    )}
                  </div>
                )}

                {pref.sourceType === "stream_https" && (
                  <div className="mt-3">
                    <input
                      type="url"
                      value={pref.streamUrl}
                      onChange={(e) => updateStreamUrl(slot, e.target.value)}
                      aria-label={`URL streaming HTTPS untuk ${AUDIO_SLOT_LABELS[slot]}`}
                      aria-invalid={Boolean(err)}
                      aria-describedby={err ? `audio-err-${slot}` : undefined}
                      placeholder="https://contoh.domain/adzan.mp3"
                      className="min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-xs"
                    />
                  </div>
                )}

                {err && (
                  <p id={`audio-err-${slot}`} role="alert" className="mt-2 text-xs font-medium text-danger">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Pengelola Naskah Resmi</h2>
            <p className="text-xs text-muted">
              Akses panel admin khusus pemilik untuk memverifikasi naskah PP Suryalaya dan Maulid.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent"
          >
            Buka Panel Admin
          </button>
        </div>
      </section>
    </div>
  );
}
