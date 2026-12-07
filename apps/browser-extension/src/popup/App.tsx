import { useEffect, useMemo, useState } from "react";
import {
  AUDIO_SLOT_LABELS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  STORAGE_KEYS,
} from "../shared/constants";
import { DOA_SETELAH_ADZAN } from "../shared/doaAdzan";
import { createInitialDashboardState } from "../shared/mockData";
import {
  getDashboardState,
  playTestAudio,
  refreshPrayerSchedule,
  saveExtensionSettings,
  setExtensionVolume,
  stopExtensionAudio,
} from "../shared/runtimeClient";
import type {
  AudioPlaybackState,
  AudioSlot,
  DailyPrayerSchedule,
  DashboardState,
  PrayerName,
  UserSettings,
} from "../shared/types";

function parseTimeToTodayMs(timeStr: string, now: Date): number {
  const [h, m] = timeStr.split(":").map(Number);
  const dt = new Date(now);
  dt.setHours(h || 0, m || 0, 0, 0);
  return dt.getTime();
}

function formatCountdown(diffMs: number): string {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":");
}

function formatCityTitle(name: string): string {
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getPrayerCycle(
  scheduleTimes: Record<PrayerName, string>,
  now: Date
): {
  prayer: PrayerName;
  time: string;
  remainingMs: number;
  isTomorrow: boolean;
  previousPrayer: PrayerName;
  previousTime: string;
  progressPercent: number;
} {
  const nowMs = now.getTime();
  for (let i = 0; i < PRAYER_ORDER.length; i += 1) {
    const prayer = PRAYER_ORDER[i];
    const targetMs = parseTimeToTodayMs(scheduleTimes[prayer], now);
    if (targetMs > nowMs) {
      const prevPrayer =
        i === 0 ? PRAYER_ORDER[PRAYER_ORDER.length - 1] : PRAYER_ORDER[i - 1];
      const prevBaseMs = parseTimeToTodayMs(scheduleTimes[prevPrayer], now);
      const prevMs = i === 0 ? prevBaseMs - 24 * 60 * 60 * 1000 : prevBaseMs;
      const totalSpan = Math.max(1, targetMs - prevMs);
      const elapsed = Math.max(0, nowMs - prevMs);
      const progressPercent = Math.min(
        100,
        Math.max(4, Math.round((elapsed / totalSpan) * 100))
      );
      return {
        prayer,
        time: scheduleTimes[prayer],
        remainingMs: targetMs - nowMs,
        isTomorrow: false,
        previousPrayer: prevPrayer,
        previousTime: scheduleTimes[prevPrayer],
        progressPercent,
      };
    }
  }

  const isyaMs = parseTimeToTodayMs(scheduleTimes.isya, now);
  const subuhTomorrowMs =
    parseTimeToTodayMs(scheduleTimes.subuh, now) + 24 * 60 * 60 * 1000;
  const totalSpan = Math.max(1, subuhTomorrowMs - isyaMs);
  const elapsed = Math.max(0, nowMs - isyaMs);
  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round((elapsed / totalSpan) * 100))
  );

  return {
    prayer: "subuh",
    time: scheduleTimes.subuh,
    remainingMs: subuhTomorrowMs - nowMs,
    isTomorrow: true,
    previousPrayer: "isya",
    previousTime: scheduleTimes.isya,
    progressPercent,
  };
}

export function PopupApp() {
  const [dashboard, setDashboard] = useState<DashboardState>(() =>
    createInitialDashboardState()
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [showDoa, setShowDoa] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const state = await getDashboardState();
        if (mounted) {
          setDashboard(state);
          setLoadError("");
        }
      } catch (err) {
        if (mounted) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat jadwal sholat."
          );
        }
      }
    })();

    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    const hasStorageEvents =
      typeof chrome !== "undefined" && Boolean(chrome.storage?.onChanged);
    const handleStorageChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== "local") return;
      setDashboard((prev) => ({
        ...prev,
        settings: changes[STORAGE_KEYS.SETTINGS]?.newValue
          ? (changes[STORAGE_KEYS.SETTINGS].newValue as UserSettings)
          : prev.settings,
        schedule: changes[STORAGE_KEYS.SCHEDULE]?.newValue
          ? (changes[STORAGE_KEYS.SCHEDULE].newValue as DailyPrayerSchedule)
          : prev.schedule,
        playback: changes[STORAGE_KEYS.PLAYBACK]?.newValue
          ? (changes[STORAGE_KEYS.PLAYBACK].newValue as AudioPlaybackState)
          : prev.playback,
      }));
    };

    if (hasStorageEvents) {
      chrome.storage.onChanged.addListener(handleStorageChanged);
    }

    return () => {
      mounted = false;
      window.clearInterval(timer);
      if (hasStorageEvents) {
        chrome.storage.onChanged.removeListener(handleStorageChanged);
      }
    };
  }, []);

  const nextPrayer = useMemo(
    () => getPrayerCycle(dashboard.schedule.times, now),
    [dashboard.schedule.times, now]
  );

  const masehiDate = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(now),
    [now]
  );

  const handleOpenOptions = () => {
    if (typeof chrome !== "undefined" && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setLoadError("");
    try {
      const state = await refreshPrayerSchedule();
      setDashboard(state);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal menyegarkan jadwal."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleVolumeChange = async (nextVolume: number) => {
    setDashboard((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        volume: nextVolume,
      },
    }));
    try {
      const updated = await setExtensionVolume(nextVolume);
      setDashboard((prev) => ({ ...prev, settings: updated }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal mengubah volume.");
    }
  };

  const handleStopAudio = async () => {
    try {
      const playback = await stopExtensionAudio();
      setDashboard((prev) => ({ ...prev, playback }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal menghentikan audio.");
    }
  };

  const handleTogglePreview = async (slot: Extract<AudioSlot, "adzan_regular" | "doa_adzan">) => {
    setLoadError("");
    const isPlayingThis = Boolean(
      dashboard.playback.isPlaying && dashboard.playback.trackSlot === slot
    );
    try {
      if (isPlayingThis) {
        const stopped = await stopExtensionAudio();
        setDashboard((prev) => ({ ...prev, playback: stopped }));
        return;
      }
      if (slot === "doa_adzan") {
        setShowDoa(true);
      }
      const nextPlayback = await playTestAudio(slot);
      setDashboard((prev) => ({ ...prev, playback: nextPlayback }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memutar audio.");
    }
  };

  const handleToggleMute = async (prayer: PrayerName) => {
    const nextMuted = !dashboard.settings.muteMap[prayer];
    const nextSettings: UserSettings = {
      ...dashboard.settings,
      muteMap: {
        ...dashboard.settings.muteMap,
        [prayer]: nextMuted,
      },
    };
    setDashboard((prev) => ({ ...prev, settings: nextSettings }));
    try {
      const state = await saveExtensionSettings(nextSettings);
      setDashboard(state);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memperbarui status bisu sholat."
      );
    }
  };

  const { settings, schedule, playback } = dashboard;
  const volumePercent = Math.round(settings.volume * 100);
  const isOnline = schedule.source === "API_MYQURAN";
  const isPlayingDoa = Boolean(playback.isPlaying && playback.trackSlot === "doa_adzan");
  const isPlayingAdzan = Boolean(
    playback.isPlaying && playback.trackSlot === "adzan_regular"
  );
  const isDoaExpanded = showDoa || isPlayingDoa;

  const upcomingTarhiimRule = settings.tarhiimRules[nextPrayer.prayer];
  const upcomingRuleText = settings.muteMap[nextPrayer.prayer]
    ? `Pengingat ${PRAYER_LABELS[nextPrayer.prayer]} sedang dibisukan`
    : nextPrayer.prayer === "isya"
      ? "Tanpa Tarhiim sebelum Adzan Isya"
      : nextPrayer.prayer === "subuh"
        ? `Tarhiim ${upcomingTarhiimRule.minutesBefore} menit sebelum Adzan Subuh`
        : upcomingTarhiimRule.enabled
          ? `Tarhiim ${upcomingTarhiimRule.minutesBefore} menit sebelum Adzan ${PRAYER_LABELS[nextPrayer.prayer]}`
          : `Tarhiim nonaktif untuk ${PRAYER_LABELS[nextPrayer.prayer]}`;

  return (
    <main className="min-h-[520px] w-full bg-bg p-3.5 text-text">
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <img
                src="/icons/icon-16.svg"
                alt=""
                aria-hidden="true"
                className="h-7 w-7 shrink-0 rounded-lg"
              />
              <h1 className="text-lg font-bold tracking-tight text-text">
                Tadzkira
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  isOnline ? "text-accent" : "text-gold"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isOnline ? "bg-accent" : "bg-gold"
                  }`}
                />
                <span>{isOnline ? "MyQuran" : "Offline Kemenag RI"}</span>
              </span>
            </div>

            <p className="mt-1 truncate text-xs font-medium text-muted">
              {formatCityTitle(schedule.cityName)} · {masehiDate}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              aria-label="Segarkan jadwal"
              title="Segarkan jadwal"
              className="tadzkira-press inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              >
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={handleOpenOptions}
              aria-label="Buka pengaturan"
              title="Buka pengaturan"
              className="tadzkira-press inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-4 w-4"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </header>

        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
          >
            {loadError}
          </div>
        ) : null}

        <section
          aria-label="Hitung mundur sholat berikutnya"
          className="tadzkira-enter rounded-2xl border border-border bg-surface p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">
                Menuju {PRAYER_LABELS[nextPrayer.prayer]}
                {nextPrayer.isTomorrow ? " (Besok)" : ""}
              </p>
              <p className="mt-1 font-mono text-3xl font-bold leading-none tracking-tight text-accent tabular-nums">
                {formatCountdown(nextPrayer.remainingMs)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium text-muted">Waktu Masuk</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-text tabular-nums">
                {nextPrayer.time}
              </p>
            </div>
          </div>

          <div className="mt-3">
            <div
              role="progressbar"
              aria-label={`Progres menuju ${PRAYER_LABELS[nextPrayer.prayer]}`}
              aria-valuenow={nextPrayer.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${nextPrayer.progressPercent}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-muted tabular-nums">
              <span>
                {PRAYER_LABELS[nextPrayer.previousPrayer]} {nextPrayer.previousTime}
              </span>
              <span>
                {PRAYER_LABELS[nextPrayer.prayer]} {nextPrayer.time}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-border pt-2.5 text-xs font-medium text-muted">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-accent"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span className="truncate">{upcomingRuleText}</span>
          </div>
        </section>

        <section aria-label="Jadwal sholat hari ini">
          <h2 className="mb-2 text-xs font-semibold text-muted">
            Jadwal Sholat Hari Ini
          </h2>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface divide-y divide-border">
            {PRAYER_ORDER.map((prayer) => {
              const isNext = nextPrayer.prayer === prayer && !nextPrayer.isTomorrow;
              const isMuted = settings.muteMap[prayer];
              const tarhiim = settings.tarhiimRules[prayer];

              const ruleLabel =
                prayer === "isya"
                  ? "Tanpa Tarhiim"
                  : prayer === "subuh"
                    ? `Tarhiim ${tarhiim.minutesBefore} mnt terkunci · Adzan Subuh`
                    : tarhiim.enabled
                      ? `Tarhiim ${tarhiim.minutesBefore} mnt`
                      : "Tarhiim nonaktif";

              return (
                <article
                  key={prayer}
                  className={`flex items-center justify-between gap-2 px-3 py-2 ${
                    isMuted
                      ? "bg-surface-muted"
                      : isNext
                        ? "bg-accent-soft shadow-[inset_3px_0_0_var(--accent)]"
                        : "bg-surface"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-text">
                        {PRAYER_LABELS[prayer]}
                      </span>
                      {isNext ? (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                        />
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">{ruleLabel}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isMuted
                          ? "text-muted line-through"
                          : isNext
                            ? "text-accent"
                            : "text-text"
                      }`}
                    >
                      {schedule.times[prayer]}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleMute(prayer)}
                      aria-pressed={isMuted}
                      aria-label={
                        isMuted
                          ? `Bunyikan ${PRAYER_LABELS[prayer]}`
                          : `Bisukan ${PRAYER_LABELS[prayer]}`
                      }
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-none active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isMuted
                          ? "border-danger bg-danger-soft text-danger"
                          : "border-border bg-surface-elevated text-muted hover:border-border-strong hover:bg-surface-muted hover:text-text"
                      }`}
                    >
                      {isMuted ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-4 w-4"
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
                          className="h-4 w-4"
                        >
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        </svg>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Kontrol audio cepat"
          className="rounded-2xl border border-border bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-text">
                {playback.isPlaying && playback.trackSlot
                  ? `Sedang diputar: ${AUDIO_SLOT_LABELS[playback.trackSlot]}`
                  : "Kontrol Audio Cepat"}
              </p>
              {playback.errorMessage ? (
                <p className="mt-0.5 truncate text-xs text-danger">
                  {playback.errorMessage}
                </p>
              ) : null}
            </div>

            {playback.isPlaying ? (
              <button
                type="button"
                onClick={() => void handleStopAudio()}
                className="tadzkira-press inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-danger px-3 text-xs font-semibold text-danger-contrast hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
              >
                <span>Hentikan audio</span>
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTogglePreview("adzan_regular")}
              aria-pressed={isPlayingAdzan}
              className={`tadzkira-press inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isPlayingAdzan
                  ? "border-accent bg-accent text-accent-contrast hover:bg-accent-hover"
                  : "border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted"
              }`}
            >
              <span>{isPlayingAdzan ? "Hentikan adzan" : "Uji adzan"}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleTogglePreview("doa_adzan")}
              aria-pressed={isPlayingDoa}
              className={`tadzkira-press inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isPlayingDoa
                  ? "border-accent bg-accent text-accent-contrast hover:bg-accent-hover"
                  : "border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted"
              }`}
            >
              <span>{isPlayingDoa ? "Hentikan doa" : "Putar doa"}</span>
            </button>
          </div>

          <label className="mt-2.5 flex min-h-11 items-center gap-3 px-1 text-xs font-semibold text-muted">
            <span className="shrink-0">Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={volumePercent}
              onChange={(e) => void handleVolumeChange(Number(e.target.value) / 100)}
              className="h-6 w-full min-w-0 flex-1 cursor-pointer accent-accent"
              aria-label="Volume audio"
            />
            <span className="w-10 shrink-0 text-right font-mono text-xs font-semibold text-text tabular-nums">
              {volumePercent}%
            </span>
          </label>
        </section>

        <section
          aria-label="Doa Setelah Adzan"
          className="rounded-2xl border border-border bg-surface"
        >
          <button
            type="button"
            onClick={() => setShowDoa((prev) => !prev)}
            aria-expanded={isDoaExpanded}
            className="tadzkira-press flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left text-xs font-semibold text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="flex items-center gap-2">
              <span>{DOA_SETELAH_ADZAN.title}</span>
              {isPlayingDoa ? (
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
              ) : null}
            </span>
            <span className="text-muted">
              {isDoaExpanded ? "Tutup doa" : "Baca doa"}
            </span>
          </button>

          {isDoaExpanded ? (
            <div className="border-t border-border p-4">
              <p
                dir="rtl"
                lang="ar"
                className="mb-3 text-right text-lg leading-loose text-text"
              >
                {DOA_SETELAH_ADZAN.arabic}
              </p>
              <p className="mb-2 max-w-[65ch] text-xs italic leading-relaxed text-muted">
                {DOA_SETELAH_ADZAN.latin}
              </p>
              <p className="max-w-[65ch] text-xs leading-relaxed text-text">
                {DOA_SETELAH_ADZAN.translation}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
