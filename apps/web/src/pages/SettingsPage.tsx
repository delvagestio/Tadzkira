import {
  Lock,
  MapPin,
  Play,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { PrayerPhaseIcon } from "../components/PrayerIcons";
import { validateCustomAudioFile, validateHttpsAudioUrl } from "../core/audioEngine";
import { AUDIO_SLOT_LABELS, PRAYER_LABELS, PRAYER_ORDER } from "../core/constants";
import type {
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
  isRefreshingLocation: boolean;
  onRefreshLocation: () => void;
  onSavePreferences: (next: UserPreferences) => Promise<void>;
  onPlaySlot: (slot: AudioSlot) => void;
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
  isRefreshingLocation,
  onRefreshLocation,
  onSavePreferences,
  onPlaySlot,
  onOpenAdmin,
}: SettingsPageProps) {
  const [slotErrors, setSlotErrors] = useState<Partial<Record<AudioSlot, string>>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
    if (!file) return;
    const validation = validateCustomAudioFile(file);
    if (!validation.valid) {
      setSlotErrors((prev) => ({ ...prev, [slot]: validation.reason }));
      return;
    }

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
          className="rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs font-semibold text-accent"
        >
          {statusMessage}
        </div>
      )}

      {/* Browser Background Limitation & Android APK Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-xs text-gold">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">Info Pemutaran Adzan Latar Belakang</p>
          <p className="mt-1 leading-relaxed">
            Di peramban web, audio Tarhiim dan Adzan berjalan saat tab Tadzkira aktif. Untuk alarm
            otomatis saat layar ponsel mati, pasang versi aplikasi Android resmi melalui paket
            Capacitor APK.
          </p>
        </div>
      </div>

      {/* Automatic Geolocation Status Card */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Lokasi Otomatis & Jadwal Kemenag RI</h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-accent">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{prefs.location.displayLabel}</span>
            </p>
            <p className="mt-1 font-mono text-xs text-muted tabular-nums">
              {prefs.location.latitude.toFixed(4)}, {prefs.location.longitude.toFixed(4)} • Sumber:{" "}
              {schedule.source === "KEMENAG_ONLINE" ? "MyQuran Kemenag RI" : "Offline Adhan"}
            </p>
          </div>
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
            <span>Perbarui Lokasi</span>
          </button>
        </div>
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
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent">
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
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={5}
                      max={10}
                      value={rule.minutesBefore}
                      disabled={!rule.enabled}
                      onChange={(e) => changeFlexMinutes(prayer, Number(e.target.value))}
                      aria-label={`Menit Tarhiim ${PRAYER_LABELS[prayer]}`}
                      className="min-h-[44px] w-16 rounded-xl border border-border bg-surface px-2 text-center font-mono text-sm font-semibold tabular-nums text-text disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => toggleFlexTarhiim(prayer)}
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
        <h2 className="text-sm font-semibold text-text">Sumber Audio 4 Slot</h2>
        <p className="mt-1 text-xs text-muted">
          Unggah rekaman pribadi hingga 15 MB secara lokal atau pakai URL streaming HTTPS.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {SLOTS.map((slot) => {
            const pref = prefs.audioPrefs[slot];
            const err = slotErrors[slot];
            return (
              <div key={slot} className="rounded-xl border border-border bg-surface-elevated p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-text">{AUDIO_SLOT_LABELS[slot]}</p>
                  <button
                    type="button"
                    onClick={() => onPlaySlot(slot)}
                    aria-label={`Uji putar ${AUDIO_SLOT_LABELS[slot]}`}
                    className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-accent-soft text-accent hover:bg-accent hover:text-accent-contrast"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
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
                    <label className="tadzkira-press flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface px-3 text-xs font-semibold text-accent hover:bg-accent-soft">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>{pref.customFileName || "Pilih file MP3/OGG/WAV/WebM"}</span>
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
                      placeholder="https://contoh.domain/adzan.mp3"
                      className="min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent focus:outline-none sm:text-xs"
                    />
                  </div>
                )}

                {err && <p className="mt-2 text-xs font-medium text-danger">{err}</p>}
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
