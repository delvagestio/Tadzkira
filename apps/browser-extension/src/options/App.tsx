import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  deleteCustomAudioFile,
  saveCustomAudioFile,
  validateHttpsAudioUrl,
} from "../core/audioStorage";
import { requestBrowserGeolocation } from "../core/location";
import {
  AUDIO_SLOT_LABELS,
  MAX_TARHIIM_FLEX_MINUTES,
  MIN_TARHIIM_FLEX_MINUTES,
  PRAYER_LABELS,
  PRAYER_ORDER,
  STORAGE_KEYS,
  createDefaultSettings,
} from "../shared/constants";
import { RefreshSyncIcon } from "../shared/ActionIcons";
import { TadzkiraLogo } from "../shared/TadzkiraLogo";
import {
  getDashboardState,
  playTestAudio,
  refreshPrayerSchedule,
  saveExtensionSettings,
  setExtensionVolume,
  stopExtensionAudio,
  syncDeviceLocation,
} from "../shared/runtimeClient";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  DailyPrayerSchedule,
  LocationSource,
  PrayerName,
  UserSettings,
} from "../shared/types";

const AUDIO_SLOTS: readonly AudioSlot[] = [
  "tarhiim",
  "adzan_regular",
  "adzan_subuh",
  "doa_adzan",
];

const AUDIO_SLOT_SUBTITLES: Record<AudioSlot, string> = {
  tarhiim: "Sebelum Subuh, Dzuhur, Ashar, dan Maghrib",
  adzan_regular: "Untuk Dzuhur, Ashar, Maghrib, dan Isya",
  adzan_subuh: "Lafaz Assholatu khoirum minannaum",
  doa_adzan: "Diputar otomatis setelah setiap Adzan selesai",
};

const LOCATION_SOURCE_LABELS: Record<LocationSource, string> = {
  geolocation: "Lokasi perangkat aktif",
  cached: "Koordinat terakhir tersimpan",
  default: "Lokasi bawaan Jakarta",
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function formatUpdatedTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

export function OptionsApp() {
  const formId = useId();
  const baseId = useId();
  const volumeInputId = `${baseId}-volume`;

  const [settings, setSettings] = useState<UserSettings>(() => createDefaultSettings());
  const [isRefreshingLocation, setIsRefreshingLocation] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const isDirtyRef = useRef<boolean>(false);
  const lastNonZeroVolumeRef = useRef<number>(0.8);
  const urlInputRefs = useRef<Partial<Record<AudioSlot, HTMLInputElement | null>>>({});
  const [playback, setPlayback] = useState<AudioPlaybackState | null>(null);
  const [schedule, setSchedule] = useState<DailyPrayerSchedule | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [slotErrors, setSlotErrors] = useState<Partial<Record<AudioSlot, string>>>({});

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const state = await getDashboardState();
        if (mounted) {
          setSettings(state.settings);
          setPlayback(state.playback);
          setSchedule(state.schedule);
          if (state.settings.volume > 0) {
            lastNonZeroVolumeRef.current = state.settings.volume;
          }
          setIsDirty(false);
        }
      } catch (err) {
        if (mounted) {
          setErrorMessage(
            err instanceof Error ? err.message : "Gagal memuat pengaturan."
          );
        }
      }
    })();

    const hasStorageEvents =
      typeof chrome !== "undefined" && Boolean(chrome.storage?.onChanged);
    const handleStorageChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== "local") return;
      if (changes[STORAGE_KEYS.PLAYBACK]?.newValue) {
        setPlayback(changes[STORAGE_KEYS.PLAYBACK].newValue as AudioPlaybackState);
      }
      if (changes[STORAGE_KEYS.SCHEDULE]?.newValue) {
        setSchedule(changes[STORAGE_KEYS.SCHEDULE].newValue as DailyPrayerSchedule);
      }
      if (changes[STORAGE_KEYS.SETTINGS]?.newValue) {
        const nextStored = changes[STORAGE_KEYS.SETTINGS].newValue as UserSettings;
        if (nextStored.volume > 0) {
          lastNonZeroVolumeRef.current = nextStored.volume;
        }
        if (!isDirtyRef.current) {
          setSettings(nextStored);
        } else {
          setSettings((prev) => ({
            ...prev,
            location: nextStored.location,
          }));
        }
      }
    };
    if (hasStorageEvents) {
      chrome.storage.onChanged.addListener(handleStorageChanged);
    }

    return () => {
      mounted = false;
      if (hasStorageEvents) {
        chrome.storage.onChanged.removeListener(handleStorageChanged);
      }
    };
  }, []);

  const activeTarhiimCount = useMemo(
    () =>
      PRAYER_ORDER.filter(
        (prayer) => settings.tarhiimRules[prayer].enabled && !settings.muteMap[prayer]
      ).length,
    [settings.muteMap, settings.tarhiimRules]
  );

  const clearSlotError = (slot: AudioSlot) => {
    setSlotErrors((prev) => {
      if (!prev[slot]) return prev;
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const handleRefreshSchedule = async () => {
    setErrorMessage("");
    setIsRefreshing(true);
    try {
      const state = await refreshPrayerSchedule();
      if (!isDirty) {
        setSettings(state.settings);
      }
      setPlayback(state.playback);
      setSchedule(state.schedule);
      setStatusMessage(
        state.schedule.source === "KEMENAG_ONLINE"
          ? "Jadwal sholat disinkronkan online dari MyQuran (data Bimas Islam Kemenag RI)."
          : "Sinkron online Kemenag RI gagal, jadwal memakai cadangan offline Kemenag RI."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyegarkan jadwal sholat."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRefreshLocation = async () => {
    setErrorMessage("");
    setStatusMessage("");
    setIsRefreshingLocation(true);
    try {
      let state;
      try {
        const coords = await requestBrowserGeolocation();
        state = await syncDeviceLocation({ forceRecalculate: true, coords });
      } catch (geoErr) {
        const geoMessage =
          geoErr instanceof Error ? geoErr.message : "Gagal membaca lokasi perangkat.";
        state = await syncDeviceLocation({ forceRecalculate: false, error: geoMessage });
      }
      setSettings((prev) => ({
        ...prev,
        location: state.settings.location,
      }));
      setPlayback(state.playback);
      setSchedule(state.schedule);
      if (state.settings.location.lastError) {
        setErrorMessage(state.settings.location.lastError);
      } else {
        setStatusMessage(
          `Lokasi perangkat diperbarui: ${state.settings.location.displayLabel}.`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal memperbarui lokasi perangkat."
      );
    } finally {
      setIsRefreshingLocation(false);
    }
  };

  const handleTarhiimToggle = (prayer: PrayerName, enabled: boolean) => {
    if (prayer === "subuh" || prayer === "isya") return;
    setSettings((prev) => ({
      ...prev,
      tarhiimRules: {
        ...prev.tarhiimRules,
        [prayer]: {
          ...prev.tarhiimRules[prayer],
          enabled,
        },
      },
    }));
    setIsDirty(true);
  };

  const handleTarhiimMinutes = (prayer: PrayerName, minutes: number) => {
    if (prayer === "subuh" || prayer === "isya") return;
    const safeMin = clamp(
      Math.round(minutes),
      MIN_TARHIIM_FLEX_MINUTES,
      MAX_TARHIIM_FLEX_MINUTES
    );
    setSettings((prev) => ({
      ...prev,
      tarhiimRules: {
        ...prev.tarhiimRules,
        [prayer]: {
          ...prev.tarhiimRules[prayer],
          minutesBefore: safeMin,
        },
      },
    }));
    setIsDirty(true);
  };

  const handleMuteToggle = (prayer: PrayerName, muted: boolean) => {
    setSettings((prev) => ({
      ...prev,
      muteMap: {
        ...prev.muteMap,
        [prayer]: muted,
      },
    }));
    setIsDirty(true);
  };

  const handleAudioSourceChange = (slot: AudioSlot, sourceType: AudioSourceType) => {
    setSettings((prev) => ({
      ...prev,
      audioPrefs: {
        ...prev.audioPrefs,
        [slot]: {
          ...prev.audioPrefs[slot],
          sourceType,
        },
      },
    }));
    clearSlotError(slot);
    setIsDirty(true);
  };

  const handleStreamUrlChange = (slot: AudioSlot, streamUrl: string) => {
    setSettings((prev) => ({
      ...prev,
      audioPrefs: {
        ...prev.audioPrefs,
        [slot]: {
          ...prev.audioPrefs[slot],
          streamUrl,
        },
      },
    }));
    clearSlotError(slot);
    setIsDirty(true);
  };

  const handleStreamUrlBlur = (slot: AudioSlot) => {
    const pref = settings.audioPrefs[slot];
    if (pref.sourceType !== "stream_https" || !pref.streamUrl.trim()) {
      return;
    }
    const check = validateHttpsAudioUrl(pref.streamUrl);
    if (!check.valid) {
      setSlotErrors((prev) => ({ ...prev, [slot]: check.reason }));
    } else {
      clearSlotError(slot);
    }
  };

  const handleFileUpload = async (
    slot: AudioSlot,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    setErrorMessage("");
    setStatusMessage("");
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const metadata = await saveCustomAudioFile(slot, file);
      const nextSettings: UserSettings = {
        ...settings,
        audioPrefs: {
          ...settings.audioPrefs,
          [slot]: {
            ...settings.audioPrefs[slot],
            sourceType: "custom_idb",
            customFileName: metadata.fileName,
          },
        },
      };
      setSettings(nextSettings);
      await saveExtensionSettings(nextSettings);
      clearSlotError(slot);
      setIsDirty(false);
      setStatusMessage(
        `File ${metadata.fileName} berhasil disimpan ke IndexedDB untuk ${AUDIO_SLOT_LABELS[slot]}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyimpan file audio pribadi."
      );
    }
  };

  const handleDeleteCustomFile = async (slot: AudioSlot) => {
    setErrorMessage("");
    try {
      await deleteCustomAudioFile(slot);
      const nextSettings: UserSettings = {
        ...settings,
        audioPrefs: {
          ...settings.audioPrefs,
          [slot]: {
            ...settings.audioPrefs[slot],
            sourceType: "bundled",
            customFileName: undefined,
          },
        },
      };
      setSettings(nextSettings);
      await saveExtensionSettings(nextSettings);
      clearSlotError(slot);
      setIsDirty(false);
      setStatusMessage(
        `File pribadi ${AUDIO_SLOT_LABELS[slot]} dihapus; kembali ke audio bawaan.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal menghapus file audio.");
    }
  };

  const handleVolumeChange = async (nextVolume: number) => {
    if (nextVolume > 0) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
    setSettings((prev) => ({ ...prev, volume: nextVolume }));
    try {
      const updated = await setExtensionVolume(nextVolume);
      setSettings(updated);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal mengubah volume.");
    }
  };

  const handleToggleSpeakerMute = async () => {
    const isCurrentlyMuted = settings.volume <= 0;
    const targetVolume = isCurrentlyMuted
      ? Math.max(0.2, lastNonZeroVolumeRef.current || 0.8)
      : 0;
    await handleVolumeChange(targetVolume);
    setStatusMessage(isCurrentlyMuted ? "Volume audio dipulihkan." : "Volume audio dibisukan.");
  };

  const handleTestPlayback = async (slot: AudioSlot) => {
    setErrorMessage("");
    const isPlayingThis = Boolean(playback?.isPlaying && playback.trackSlot === slot);

    try {
      if (isPlayingThis) {
        const stopped = await stopExtensionAudio();
        setPlayback(stopped);
        return;
      }

      if (settings.audioPrefs[slot].sourceType === "stream_https") {
        const check = validateHttpsAudioUrl(settings.audioPrefs[slot].streamUrl);
        if (!check.valid) {
          setSlotErrors((prev) => ({ ...prev, [slot]: check.reason }));
          setErrorMessage(`${AUDIO_SLOT_LABELS[slot]}: ${check.reason}`);
          urlInputRefs.current[slot]?.focus();
          return;
        }
      }

      clearSlotError(slot);
      await saveExtensionSettings(settings);
      const nextPlayback = await playTestAudio(slot);
      setPlayback(nextPlayback);
      if (nextPlayback.errorMessage) {
        setStatusMessage(nextPlayback.errorMessage);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal memutar uji audio.");
    }
  };

  const handleSave = async () => {
    setErrorMessage("");
    setStatusMessage("");

    const nextSlotErrors: Partial<Record<AudioSlot, string>> = {};
    for (const slot of AUDIO_SLOTS) {
      const pref = settings.audioPrefs[slot];
      if (pref.sourceType === "stream_https") {
        const check = validateHttpsAudioUrl(pref.streamUrl);
        if (!check.valid) {
          nextSlotErrors[slot] = check.reason;
        }
      }
    }

    const firstInvalidSlot = AUDIO_SLOTS.find((slot) => nextSlotErrors[slot]);
    if (firstInvalidSlot) {
      setSlotErrors(nextSlotErrors);
      setErrorMessage(
        `${AUDIO_SLOT_LABELS[firstInvalidSlot]}: ${nextSlotErrors[firstInvalidSlot]}`
      );
      urlInputRefs.current[firstInvalidSlot]?.focus();
      return;
    }

    setSlotErrors({});
    setIsSaving(true);
    try {
      const state = await saveExtensionSettings(settings);
      setSettings(state.settings);
      setSchedule(state.schedule);
      setIsDirty(false);
      setStatusMessage(
        `Pengaturan tersimpan dan ${state.alarms.length} alarm hari ini disinkronkan (${
          state.schedule.source === "KEMENAG_ONLINE"
            ? "MyQuran Online"
            : "Cadangan Offline Kemenag RI"
        }).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSave();
  };

  const volumePercent = Math.round(settings.volume * 100);
  const hasGeoActive =
    settings.location.source === "geolocation" && !settings.location.lastError;

  return (
    <main className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-10 border-b border-border bg-bg/95 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-[880px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 md:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <TadzkiraLogo className="h-9 w-9 rounded-[10px]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id="options-page-title"
                  className="text-[17px] font-bold leading-tight tracking-tight text-text"
                >
                  Pengaturan Tadzkira
                </h1>
                {isDirty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
                    />
                    <span>Belum disimpan</span>
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted">
                <span>{settings.location.displayLabel} · Volume </span>
                <span className="font-mono tabular-nums">{volumePercent}%</span>
                <span> · {activeTarhiimCount} Tarhiim aktif</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefreshSchedule()}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              className="tadzkira-press tadzkira-control group inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text hover:border-accent/45 hover:bg-accent-soft/70 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <RefreshSyncIcon
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isRefreshing ? "animate-spin" : "group-hover:rotate-45"
                }`}
              />
              <span>{isRefreshing ? "Menyegarkan..." : "Refresh jadwal"}</span>
            </button>
            <button
              type="submit"
              form={formId}
              disabled={isSaving || !isDirty}
              className="tadzkira-press tadzkira-control inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent bg-accent px-3.5 text-xs font-semibold text-accent-contrast hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <span>
                {isSaving
                  ? "Menyimpan..."
                  : isDirty
                    ? "Simpan pengaturan"
                    : "Tersimpan"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <form
        id={formId}
        aria-labelledby="options-page-title"
        onSubmit={handleFormSubmit}
        noValidate
        className="tadzkira-enter mx-auto flex w-full max-w-[880px] flex-col gap-3.5 px-4 py-4 md:px-5"
      >
        {statusMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-accent/45 bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent"
          >
            {statusMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        <section
          aria-labelledby="options-location-title"
          className="tadzkira-focus-scroll rounded-2xl border border-border bg-surface p-3.5 shadow-xs md:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1 basis-[260px]">
              <h2
                id="options-location-title"
                className="text-[15px] font-bold tracking-tight text-text"
              >
                Lokasi Perangkat Otomatis
              </h2>
              <p className="mt-0.5 max-w-[65ch] text-[11.5px] leading-snug text-muted">
                Sumber MyQuran (data Bimas Islam Kemenag RI) · sinkron online otomatis saat popup dibuka dan tiap 60 menit.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleRefreshLocation()}
              disabled={isRefreshingLocation}
              aria-busy={isRefreshingLocation}
              className="tadzkira-press tadzkira-control inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-accent/35 bg-accent-soft px-3 text-xs font-semibold text-accent hover:border-accent hover:bg-accent hover:text-accent-contrast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <RefreshSyncIcon
                className={`h-3.5 w-3.5 shrink-0 ${isRefreshingLocation ? "animate-spin" : ""}`}
              />
              <span>{isRefreshingLocation ? "Memperbarui..." : "Perbarui lokasi"}</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-bg sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-3 py-2">
              <p className="text-[11px] font-medium text-muted">Wilayah tampilan</p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-text">
                {settings.location.displayLabel}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-accent">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    hasGeoActive ? "bg-accent" : "bg-gold"
                  }`}
                />
                <span className="truncate">{LOCATION_SOURCE_LABELS[settings.location.source]}</span>
              </p>
            </div>

            <div className="px-3 py-2">
              <p className="text-[11px] font-medium text-muted">Koordinat aktif</p>
              <p className="mt-0.5 font-mono text-[13px] font-semibold text-text tabular-nums">
                {settings.location.latitude.toFixed(4)}, {settings.location.longitude.toFixed(4)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                ±{settings.location.distanceKm.toFixed(1)} km dari pusat kota terdekat
              </p>
            </div>

            <div className="px-3 py-2">
              <p className="text-[11px] font-medium text-muted">Pembaruan terakhir</p>
              <p className="mt-0.5 text-[13px] font-semibold text-text tabular-nums">
                {formatUpdatedTime(settings.location.updatedAt)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {schedule?.source === "KEMENAG_ONLINE"
                  ? "Sumber MyQuran (Online)"
                  : "Cadangan Offline Kemenag RI"}
              </p>
            </div>
          </div>

          {settings.location.lastError ? (
            <div
              role="status"
              className="mt-2.5 rounded-lg border border-gold/40 bg-gold-soft px-3 py-2 text-[11.5px] text-text"
            >
              <span className="font-semibold">Peringatan lokasi: </span>
              <span>{settings.location.lastError}</span>
            </div>
          ) : null}
        </section>

        <section
          aria-labelledby="options-tarhiim-title"
          className="tadzkira-focus-scroll rounded-2xl border border-border bg-surface p-3.5 shadow-xs md:p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="options-tarhiim-title"
                className="text-[15px] font-bold tracking-tight text-text"
              >
                Aturan Sholawat Tarhiim
              </h2>
              <p className="mt-0.5 max-w-[65ch] text-[11.5px] leading-snug text-muted">
                Subuh terkunci 10 menit sebelum Adzan Subuh; Dzuhur, Ashar, dan Maghrib fleksibel 5 sampai 10 menit; Doa otomatis setelah Adzan selesai.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-muted tabular-nums">
              {activeTarhiimCount} Tarhiim aktif
            </span>
          </div>

          <div className="mt-3 border-t border-border">
            <div
              aria-hidden="true"
              className="hidden border-b border-border py-1.5 text-[11px] font-semibold text-muted sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_auto] sm:gap-3"
            >
              <span>Waktu Sholat</span>
              <span>Sholawat Tarhiim</span>
              <span>Audio</span>
            </div>

            <div className="divide-y divide-border">
              {PRAYER_ORDER.map((prayer) => {
                const rule = settings.tarhiimRules[prayer];
                const isSubuh = prayer === "subuh";
                const isIsya = prayer === "isya";
                const isMuted = settings.muteMap[prayer];
                const enableId = `${baseId}-tarhiim-${prayer}`;
                const minutesId = `${baseId}-minutes-${prayer}`;
                const muteId = `${baseId}-mute-${prayer}`;

                return (
                  <div
                    key={prayer}
                    className={`grid grid-cols-1 items-center gap-2 py-2 transition-colors sm:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_auto] sm:gap-3 ${
                      isMuted ? "opacity-75" : "hover:bg-surface-elevated/70"
                    }`}
                  >
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="text-[13.5px] font-bold text-text">
                        {PRAYER_LABELS[prayer]}
                      </span>
                      <span className="truncate text-[11px] text-muted">
                        {isSubuh ? "Adzan Subuh" : "Adzan Reguler"}
                      </span>
                    </div>

                    <div className="min-w-0">
                      {isSubuh ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0"
                          >
                            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                          <span>Terkunci 10 menit sebelum Adzan</span>
                        </span>
                      ) : isIsya ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                          <span aria-hidden="true">—</span>
                          <span>Tanpa Sholawat Tarhiim</span>
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <label
                            htmlFor={enableId}
                            className="tadzkira-control-sm inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-text"
                          >
                            <input
                              id={enableId}
                              type="checkbox"
                              checked={rule.enabled}
                              onChange={(e) => handleTarhiimToggle(prayer, e.target.checked)}
                              className="tadzkira-focus-scroll h-4 w-4 shrink-0 cursor-pointer accent-accent"
                            />
                            <span>Aktifkan</span>
                          </label>
                          {rule.enabled ? (
                            <>
                              <label htmlFor={minutesId} className="sr-only">
                                Jeda Tarhiim {PRAYER_LABELS[prayer]}
                              </label>
                              <select
                                id={minutesId}
                                value={rule.minutesBefore}
                                onChange={(e) =>
                                  handleTarhiimMinutes(prayer, Number(e.target.value))
                                }
                                className="tadzkira-focus-scroll tadzkira-control-sm tadzkira-field w-auto min-w-[108px] rounded-md border border-border bg-bg px-2.5 py-1 text-xs font-semibold text-text tabular-nums focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                              >
                                {[5, 6, 7, 8, 9, 10].map((m) => (
                                  <option key={m} value={m}>
                                    {m} menit
                                  </option>
                                ))}
                              </select>
                            </>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <label
                      htmlFor={muteId}
                      className={`tadzkira-control-sm inline-flex cursor-pointer items-center gap-2 text-xs font-medium ${
                        isMuted ? "text-danger" : "text-text"
                      }`}
                    >
                      <input
                        id={muteId}
                        type="checkbox"
                        checked={isMuted}
                        onChange={(e) => handleMuteToggle(prayer, e.target.checked)}
                        className="tadzkira-focus-scroll h-4 w-4 shrink-0 cursor-pointer accent-accent"
                      />
                      <span>Bisukan</span>
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="options-audio-title"
          className="tadzkira-focus-scroll rounded-2xl border border-border bg-surface p-3.5 shadow-xs md:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 basis-[250px]">
              <h2
                id="options-audio-title"
                className="text-[15px] font-bold tracking-tight text-text"
              >
                Sumber Audio & Volume Global
              </h2>
              <p className="mt-0.5 max-w-[65ch] text-[11.5px] leading-snug text-muted">
                Audio bawaan offline, URL streaming HTTPS, atau file pribadi maksimal 15 MB.
              </p>
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void handleToggleSpeakerMute()}
                aria-label={
                  volumePercent === 0 ? "Pulihkan volume audio" : "Bisukan volume audio"
                }
                aria-pressed={volumePercent === 0}
                title={volumePercent === 0 ? "Pulihkan volume" : "Bisukan cepat"}
                className="tadzkira-press tadzkira-control-sm inline-flex w-8 shrink-0 items-center justify-center rounded-md border border-border bg-bg text-muted hover:border-border-strong hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {volumePercent === 0 ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-danger"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <line x1="22" x2="16" y1="9" y2="15" />
                    <line x1="16" x2="22" y1="9" y2="15" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  </svg>
                )}
              </button>
              <label htmlFor={volumeInputId} className="sr-only">
                Volume global audio
              </label>
              <input
                id={volumeInputId}
                type="range"
                min={0}
                max={100}
                value={volumePercent}
                onChange={(e) => void handleVolumeChange(Number(e.target.value) / 100)}
                style={{
                  background: `linear-gradient(to right, var(--accent) ${volumePercent}%, var(--surface-muted) ${volumePercent}%)`,
                }}
                className="tadzkira-slider tadzkira-focus-scroll w-32 sm:w-36"
              />
              <span className="w-9 text-right font-mono text-xs font-semibold text-text tabular-nums">
                {volumePercent}%
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {AUDIO_SLOTS.map((slot) => {
              const pref = settings.audioPrefs[slot];
              const isPlayingThis = Boolean(
                playback?.isPlaying && playback.trackSlot === slot
              );
              const slotError = slotErrors[slot] || "";
              const urlId = `${baseId}-url-${slot}`;
              const urlErrorId = `${baseId}-url-error-${slot}`;
              const uploadId = `${baseId}-upload-${slot}`;

              return (
                <article
                  key={slot}
                  className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-border bg-bg/65 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13px] font-bold leading-snug text-text">
                        {AUDIO_SLOT_LABELS[slot]}
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted">
                        {AUDIO_SLOT_SUBTITLES[slot]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleTestPlayback(slot)}
                      aria-pressed={isPlayingThis}
                      aria-label={
                        isPlayingThis
                          ? `Hentikan uji ${AUDIO_SLOT_LABELS[slot]}`
                          : `Uji putar ${AUDIO_SLOT_LABELS[slot]}`
                      }
                      className={`tadzkira-press tadzkira-control-sm inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 text-[11.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isPlayingThis
                          ? "border-danger bg-danger text-danger-contrast hover:opacity-90 focus-visible:outline-danger"
                          : "border-border bg-surface text-text hover:border-accent/45 hover:bg-accent-soft/60 hover:text-accent focus-visible:outline-accent"
                      }`}
                    >
                      {isPlayingThis ? (
                        <svg
                          viewBox="0 0 12 12"
                          fill="currentColor"
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0"
                        >
                          <rect x="2" y="2" width="8" height="8" rx="1.5" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 12 12"
                          fill="currentColor"
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0"
                        >
                          <path d="M3 2.2L10 6L3 9.8V2.2Z" />
                        </svg>
                      )}
                      <span>{isPlayingThis ? "Hentikan" : "Uji putar"}</span>
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label={`Sumber audio ${AUDIO_SLOT_LABELS[slot]}`}
                    className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface p-0.5"
                  >
                    {(
                      [
                        { id: "bundled", label: "Bawaan" },
                        { id: "stream_https", label: "HTTPS" },
                        { id: "custom_idb", label: "Unggah" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={pref.sourceType === opt.id}
                        onClick={() => handleAudioSourceChange(slot, opt.id)}
                        className={`tadzkira-focus-scroll tadzkira-control-sm inline-flex items-center justify-center rounded-md px-2 text-[11.5px] font-semibold transition-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                          pref.sourceType === opt.id
                            ? "bg-accent text-accent-contrast shadow-xs"
                            : "text-muted hover:bg-surface-muted hover:text-text"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {pref.sourceType === "stream_https" ? (
                    <div className="flex flex-col gap-1">
                      <label htmlFor={urlId} className="sr-only">
                        URL streaming {AUDIO_SLOT_LABELS[slot]}
                      </label>
                      <input
                        ref={(node) => {
                          urlInputRefs.current[slot] = node;
                        }}
                        id={urlId}
                        type="url"
                        value={pref.streamUrl}
                        autoComplete="url"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="done"
                        aria-invalid={slotError ? "true" : "false"}
                        aria-describedby={slotError ? urlErrorId : undefined}
                        onChange={(e) => handleStreamUrlChange(slot, e.target.value)}
                        onBlur={() => handleStreamUrlBlur(slot)}
                        placeholder="https://contoh-domain.com/audio/adzan.mp3"
                        className={`tadzkira-focus-scroll tadzkira-control tadzkira-field w-full rounded-lg border px-2.5 py-1.5 text-xs text-text focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                          slotError
                            ? "border-danger bg-danger-soft"
                            : "border-border bg-surface"
                        }`}
                      />
                      {slotError ? (
                        <p id={urlErrorId} className="text-[11px] font-medium text-danger">
                          {slotError}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {pref.sourceType === "custom_idb" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={uploadId}
                        className="tadzkira-press tadzkira-control-sm tadzkira-focus-scroll relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border-strong bg-surface px-2.5 text-[11.5px] font-semibold text-text hover:border-accent hover:bg-surface-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" x2="12" y1="3" y2="15" />
                        </svg>
                        <span>
                          {pref.customFileName ? "Ganti file" : "Pilih file audio"}
                        </span>
                        <input
                          id={uploadId}
                          type="file"
                          accept=".mp3,.ogg,.wav,.webm,audio/*"
                          onChange={(e) => void handleFileUpload(slot, e)}
                          className="sr-only"
                        />
                      </label>

                      {pref.customFileName ? (
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="max-w-[180px] truncate text-[11.5px] font-semibold text-accent">
                            {pref.customFileName}
                          </span>
                          <button
                            type="button"
                            aria-label={`Hapus file ${AUDIO_SLOT_LABELS[slot]}`}
                            onClick={() => void handleDeleteCustomFile(slot)}
                            className="tadzkira-press tadzkira-control-sm inline-flex items-center justify-center rounded-md border border-danger/50 bg-surface px-2.5 text-[11.5px] font-semibold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                          >
                            Hapus
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </form>
    </main>
  );
}
