import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  deleteCustomAudioFile,
  saveCustomAudioFile,
  validateHttpsAudioUrl,
} from "../core/audioStorage";
import {
  AUDIO_SLOT_LABELS,
  MAX_OFFSET_MINUTES,
  MAX_TARHIIM_FLEX_MINUTES,
  MIN_OFFSET_MINUTES,
  MIN_TARHIIM_FLEX_MINUTES,
  PRAYER_LABELS,
  PRAYER_ORDER,
  PRESET_INDONESIA_CITIES,
  STORAGE_KEYS,
  createDefaultSettings,
} from "../shared/constants";
import { RefreshSyncIcon, SettingsGearIcon } from "../shared/ActionIcons";
import {
  getDashboardState,
  playTestAudio,
  refreshPrayerSchedule,
  saveExtensionSettings,
  searchCities,
  setExtensionVolume,
  stopExtensionAudio,
} from "../shared/runtimeClient";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  CitySearchResult,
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

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function formatCityTitle(name: string): string {
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function OptionsApp() {
  const [settings, setSettings] = useState<UserSettings>(() => createDefaultSettings());
  const [cityQuery, setCityQuery] = useState<string>("");
  const [cityResults, setCityResults] = useState<CitySearchResult[]>(() => [
    ...PRESET_INDONESIA_CITIES,
  ]);
  const [isSearchingCity, setIsSearchingCity] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [playback, setPlayback] = useState<AudioPlaybackState | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [slotErrors, setSlotErrors] = useState<Partial<Record<AudioSlot, string>>>({});

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const state = await getDashboardState();
        if (mounted) {
          setSettings(state.settings);
          setPlayback(state.playback);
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
      setStatusMessage(
        `Jadwal sholat disegarkan (${state.schedule.source === "API_MYQURAN" ? "Online MyQuran" : "Cadangan Offline Kemenag RI"}).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyegarkan jadwal sholat."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCitySearch = async () => {
    setErrorMessage("");
    setIsSearchingCity(true);
    try {
      const results = await searchCities(cityQuery);
      setCityResults(results);
      if (results.length === 0) {
        setStatusMessage("Kota tidak ditemukan. Silakan coba kata kunci lain.");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal mencari kota.");
    } finally {
      setIsSearchingCity(false);
    }
  };

  const handleSelectCity = (city: CitySearchResult) => {
    setSettings((prev) => ({
      ...prev,
      location: {
        cityId: city.id,
        cityName: city.name,
        latitude: city.latitude ?? prev.location.latitude,
        longitude: city.longitude ?? prev.location.longitude,
      },
    }));
    setIsDirty(true);
    setErrorMessage("");
    setStatusMessage(
      `Kota dipilih: ${formatCityTitle(city.name)}. Klik Simpan pengaturan untuk menerapkan.`
    );
  };

  const handleOffsetChange = (prayer: PrayerName, rawValue: number) => {
    const safeVal = clamp(Math.round(rawValue || 0), MIN_OFFSET_MINUTES, MAX_OFFSET_MINUTES);
    setSettings((prev) => ({
      ...prev,
      offsetMinutes: {
        ...prev.offsetMinutes,
        [prayer]: safeVal,
      },
    }));
    setIsDirty(true);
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
    setSettings((prev) => ({ ...prev, volume: nextVolume }));
    try {
      const updated = await setExtensionVolume(nextVolume);
      setSettings(updated);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Gagal mengubah volume.");
    }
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
      return;
    }

    setSlotErrors({});
    setIsSaving(true);
    try {
      const state = await saveExtensionSettings(settings);
      setSettings(state.settings);
      setIsDirty(false);
      setStatusMessage(
        `Pengaturan tersimpan dan ${state.alarms.length} alarm hari ini disinkronkan (${state.schedule.source === "API_MYQURAN" ? "Online MyQuran" : "Cadangan Offline Kemenag RI"}).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const volumePercent = Math.round(settings.volume * 100);

  return (
    <main className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-10 border-b border-border bg-bg">
        <div className="mx-auto flex w-full max-w-[960px] flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icons/icon-16.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <SettingsGearIcon className="h-4 w-4" />
                </span>
                <h1 className="text-xl font-bold tracking-tight text-text">
                  Pengaturan Tadzkira
                </h1>
                {isDirty ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-gold"
                    />
                    <span>Belum disimpan</span>
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-xs font-medium text-muted">
                <span>{formatCityTitle(settings.location.cityName)} · Volume </span>
                <span className="font-mono tabular-nums">{volumePercent}%</span>
                <span> · {activeTarhiimCount} waktu Tarhiim aktif</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefreshSchedule()}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              title="Refresh jadwal sholat"
              className="tadzkira-press group inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-text hover:border-accent/45 hover:bg-accent-soft/70 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <RefreshSyncIcon
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isRefreshing ? "animate-spin" : "group-hover:rotate-45"
                }`}
              />
              <span>{isRefreshing ? "Menyegarkan..." : "Refresh"}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving || !isDirty}
              className="tadzkira-press inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-accent bg-accent px-4 text-xs font-semibold text-accent-contrast hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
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

      <div className="tadzkira-enter mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-5 md:px-6">
        {statusMessage ? (
          <div
            role="status"
            className="rounded-xl border border-accent bg-accent-soft px-4 py-3 text-sm font-medium text-accent"
          >
            {statusMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        <section
          aria-labelledby="options-location-title"
          className="tadzkira-focus-scroll rounded-[20px] border border-border bg-surface p-4 shadow-xs md:p-6"
        >
          <h2
            id="options-location-title"
            className="text-lg font-bold tracking-tight text-text"
          >
            Lokasi dan Koordinat Cadangan Offline
          </h2>
          <p className="mt-1 text-xs text-muted">
            <span>Kota aktif: </span>
            <span className="font-semibold text-text">
              {formatCityTitle(settings.location.cityName)}
            </span>
            <span> · ID </span>
            <span className="font-mono tabular-nums">{settings.location.cityId}</span>
          </p>

          <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-center">
            <label htmlFor="city-search-input" className="sr-only">
              Cari nama kota atau kabupaten
            </label>
            <input
              id="city-search-input"
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  void handleCitySearch();
                }
              }}
              placeholder="Cari nama kota atau kabupaten (mis. Bandung, Tasikmalaya)"
              className="tadzkira-focus-scroll min-h-11 w-full min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 py-2 text-base text-text focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            />
            <button
              type="button"
              onClick={() => void handleCitySearch()}
              disabled={isSearchingCity}
              className="tadzkira-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-text hover:border-border-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              {isSearchingCity ? "Mencari..." : "Cari kota"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {cityResults.map((city) => {
              const selected = settings.location.cityId === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectCity(city)}
                  className={`tadzkira-focus-scroll inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-none active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selected
                      ? "border-accent bg-accent text-accent-contrast"
                      : "border-border bg-bg text-text hover:border-border-strong hover:bg-surface-muted"
                  }`}
                >
                  {selected ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : null}
                  <span>{formatCityTitle(city.name)}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              <span>Lintang (Latitude) untuk cadangan offline</span>
              <input
                type="number"
                step="0.0001"
                value={settings.location.latitude}
                onChange={(e) => {
                  setSettings((prev) => ({
                    ...prev,
                    location: { ...prev.location, latitude: Number(e.target.value) },
                  }));
                  setIsDirty(true);
                }}
                className="tadzkira-focus-scroll min-h-11 w-full rounded-lg border border-border bg-bg px-3 py-2 font-mono text-base text-text tabular-nums focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              <span>Bujur (Longitude) untuk cadangan offline</span>
              <input
                type="number"
                step="0.0001"
                value={settings.location.longitude}
                onChange={(e) => {
                  setSettings((prev) => ({
                    ...prev,
                    location: { ...prev.location, longitude: Number(e.target.value) },
                  }));
                  setIsDirty(true);
                }}
                className="tadzkira-focus-scroll min-h-11 w-full rounded-lg border border-border bg-bg px-3 py-2 font-mono text-base text-text tabular-nums focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              />
            </label>
          </div>
        </section>

        <section
          aria-labelledby="options-tarhiim-title"
          className="tadzkira-focus-scroll rounded-[20px] border border-border bg-surface p-4 shadow-xs md:p-6"
        >
          <h2
            id="options-tarhiim-title"
            className="text-lg font-bold tracking-tight text-text"
          >
            Aturan Sholawat Tarhiim dan Koreksi Waktu
          </h2>
          <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-muted">
            Subuh terkunci 10 menit sebelum Adzan Subuh khusus. Dzuhur, Ashar, dan Maghrib fleksibel 5 sampai 10 menit. Isya tanpa Tarhiim, dan Doa Setelah Adzan diputar otomatis setelah Adzan selesai.
          </p>

          <div className="mt-4 border-t border-border">
            <div
              aria-hidden="true"
              className="hidden border-b border-border pb-2 pt-3 text-xs font-semibold text-muted lg:grid lg:grid-cols-[1.15fr_2fr_1.1fr_0.75fr] lg:gap-4"
            >
              <span>Waktu Sholat</span>
              <span>Sholawat Tarhiim</span>
              <span>Koreksi Jadwal</span>
              <span>Audio</span>
            </div>

            <div className="divide-y divide-border">
              {PRAYER_ORDER.map((prayer) => {
                const rule = settings.tarhiimRules[prayer];
                const isSubuh = prayer === "subuh";
                const isIsya = prayer === "isya";

                return (
                  <div
                    key={prayer}
                    className="grid grid-cols-1 items-center gap-3 py-3 lg:grid-cols-[1.15fr_2fr_1.1fr_0.75fr] lg:gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-text">
                        {PRAYER_LABELS[prayer]}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {isSubuh ? "Adzan Subuh Khusus" : "Adzan Reguler"}
                      </p>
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
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-text">
                            <input
                              type="checkbox"
                              checked={rule.enabled}
                              onChange={(e) => handleTarhiimToggle(prayer, e.target.checked)}
                              className="tadzkira-focus-scroll h-5 w-5 shrink-0 cursor-pointer accent-accent"
                            />
                            <span>Aktifkan</span>
                          </label>
                          {rule.enabled ? (
                            <select
                              value={rule.minutesBefore}
                              onChange={(e) =>
                                handleTarhiimMinutes(prayer, Number(e.target.value))
                              }
                              aria-label={`Jeda Tarhiim ${PRAYER_LABELS[prayer]}`}
                              className="tadzkira-focus-scroll min-h-11 w-auto min-w-[124px] rounded-lg border border-border bg-bg px-3 py-2 text-base text-text focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                            >
                              {[5, 6, 7, 8, 9, 10].map((m) => (
                                <option key={m} value={m}>
                                  {m} menit
                                </option>
                              ))}
                            </select>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-muted">
                      <span>Koreksi</span>
                      <input
                        type="number"
                        min={MIN_OFFSET_MINUTES}
                        max={MAX_OFFSET_MINUTES}
                        value={settings.offsetMinutes[prayer]}
                        onChange={(e) => handleOffsetChange(prayer, Number(e.target.value))}
                        className="tadzkira-focus-scroll min-h-11 w-20 rounded-lg border border-border bg-bg px-2 py-2 text-center font-mono text-base text-text tabular-nums focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                      />
                      <span>mnt</span>
                    </label>

                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-text">
                      <input
                        type="checkbox"
                        checked={settings.muteMap[prayer]}
                        onChange={(e) => handleMuteToggle(prayer, e.target.checked)}
                        className="tadzkira-focus-scroll h-5 w-5 shrink-0 cursor-pointer accent-accent"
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
          className="tadzkira-focus-scroll"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 flex-1 basis-[280px]">
              <h2
                id="options-audio-title"
                className="text-lg font-bold tracking-tight text-text"
              >
                Sumber Audio Hibrida dan Volume Global
              </h2>
              <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-muted">
                Pilih audio bawaan offline, URL streaming HTTPS, atau unggah file audio pribadi maksimal 15 MB.
              </p>
            </div>

            <label className="flex min-h-11 min-w-0 items-center gap-3 text-xs font-semibold text-muted">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={volumePercent}
                onChange={(e) => void handleVolumeChange(Number(e.target.value) / 100)}
                aria-label="Volume global audio"
                className="tadzkira-focus-scroll h-6 w-36 flex-1 cursor-pointer accent-accent"
              />
              <span className="w-10 text-right font-mono text-xs font-semibold text-text tabular-nums">
                {volumePercent}%
              </span>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {AUDIO_SLOTS.map((slot) => {
              const pref = settings.audioPrefs[slot];
              const isPlayingThis = Boolean(
                playback?.isPlaying && playback.trackSlot === slot
              );
              const slotError = slotErrors[slot] || "";

              return (
                <article
                  key={slot}
                  className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 basis-[180px]">
                      <h3 className="text-sm font-bold text-text">
                        {AUDIO_SLOT_LABELS[slot]}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {AUDIO_SLOT_SUBTITLES[slot]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleTestPlayback(slot)}
                      className={`tadzkira-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isPlayingThis
                          ? "border-danger bg-danger text-danger-contrast hover:opacity-90 focus-visible:outline-danger"
                          : "border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted focus-visible:outline-accent"
                      }`}
                    >
                      {isPlayingThis ? "Hentikan uji" : "Uji putar"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "bundled", label: "Bawaan Lokal" },
                        { id: "stream_https", label: "Streaming HTTPS" },
                        { id: "custom_idb", label: "Unggah Pribadi" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={pref.sourceType === opt.id}
                        onClick={() => handleAudioSourceChange(slot, opt.id)}
                        className={`tadzkira-focus-scroll inline-flex min-h-11 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-none active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          pref.sourceType === opt.id
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-bg text-muted hover:border-border-strong hover:bg-surface-muted hover:text-text"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {pref.sourceType === "stream_https" ? (
                    <div className="flex flex-col gap-1">
                      <input
                        type="url"
                        value={pref.streamUrl}
                        aria-invalid={slotError ? "true" : "false"}
                        aria-label={`URL streaming ${AUDIO_SLOT_LABELS[slot]}`}
                        onChange={(e) => handleStreamUrlChange(slot, e.target.value)}
                        placeholder="https://contoh-domain.com/audio/adzan.mp3"
                        className={`tadzkira-focus-scroll min-h-11 w-full rounded-lg border px-3 py-2 text-base text-text focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                          slotError
                            ? "border-danger bg-danger-soft"
                            : "border-border bg-bg"
                        }`}
                      />
                      {slotError ? (
                        <p className="text-xs font-medium text-danger">{slotError}</p>
                      ) : null}
                    </div>
                  ) : null}

                  {pref.sourceType === "custom_idb" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="tadzkira-press tadzkira-focus-scroll relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-bg px-3 text-xs font-semibold text-text hover:border-accent hover:bg-surface-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" x2="12" y1="3" y2="15" />
                        </svg>
                        <span>
                          {pref.customFileName ? "Ganti file audio" : "Pilih file audio"}
                        </span>
                        <input
                          type="file"
                          accept=".mp3,.ogg,.wav,.webm,audio/*"
                          aria-label={`Unggah file audio ${AUDIO_SLOT_LABELS[slot]}`}
                          onChange={(e) => void handleFileUpload(slot, e)}
                          className="sr-only"
                        />
                      </label>

                      {pref.customFileName ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-accent">
                            {pref.customFileName}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCustomFile(slot)}
                            className="tadzkira-press inline-flex min-h-11 items-center justify-center rounded-lg border border-danger bg-surface px-3 text-xs font-semibold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                          >
                            Hapus file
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
      </div>
    </main>
  );
}
