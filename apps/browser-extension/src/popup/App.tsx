import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RefreshSyncIcon, SettingsGearIcon } from "../shared/ActionIcons";
import { PrayerMatClockIcon, PrayerPhaseIcon } from "../shared/PrayerIcons";
import { TadzkiraLogo } from "../shared/TadzkiraLogo";
import {
  loadShahihHadithDataset,
  loadShahihHadithDetail,
  selectShahihHadith,
  type HadithDatasetPayload,
  type ShahihHadithDetail,
  type ShahihHadithItem,
} from "../core/hadithShahih";
import { requestBrowserGeolocation } from "../core/location";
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
  saveExtensionSettings,
  setExtensionVolume,
  stopExtensionAudio,
  syncDeviceLocation,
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
  const [largeArabic, setLargeArabic] = useState<boolean>(false);
  const [copiedDoa, setCopiedDoa] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isRetryingLocation, setIsRetryingLocation] = useState<boolean>(false);
  const [refreshFeedback, setRefreshFeedback] = useState<"idle" | "success">("idle");
  const [hadithDataset, setHadithDataset] = useState<HadithDatasetPayload | null>(null);
  const [isHadithExpanded, setIsHadithExpanded] = useState<boolean>(false);
  const [frozenHadith, setFrozenHadith] = useState<ShahihHadithItem | null>(null);
  const [isHadithOverflowing, setIsHadithOverflowing] = useState<boolean>(false);
  const [modalHadith, setModalHadith] = useState<ShahihHadithItem | null>(null);
  const [modalDetail, setModalDetail] = useState<ShahihHadithDetail | null>(null);
  const [modalLoading, setModalLoading] = useState<boolean>(false);
  const [modalLargeArabic, setModalLargeArabic] = useState<boolean>(false);
  const [copiedHadith, setCopiedHadith] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");
  const [loadError, setLoadError] = useState<string>("");

  const refreshTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const copyHadithTimerRef = useRef<number | null>(null);
  const hadithDialogRef = useRef<HTMLDialogElement | null>(null);
  const hadithTextRef = useRef<HTMLParagraphElement | null>(null);
  const lastNonZeroVolumeRef = useRef<number>(0.8);

  const showToast = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage("");
      toastTimerRef.current = null;
    }, 2000);
  };

  const syncPopupGeolocation = async (forceRecalculate: boolean): Promise<DashboardState> => {
    try {
      const coords = await requestBrowserGeolocation();
      return await syncDeviceLocation({ forceRecalculate, coords });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal membaca lokasi perangkat.";
      return await syncDeviceLocation({ forceRecalculate, error: message });
    }
  };

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const state = await getDashboardState();
        if (mounted) {
          setDashboard(state);
          if (state.settings.volume > 0) {
            lastNonZeroVolumeRef.current = state.settings.volume;
          }
          setLoadError("");
        }
        try {
          const synced = await syncPopupGeolocation(false);
          if (mounted) {
            setDashboard(synced);
          }
        } catch {
          // Pertahankan jadwal tersimpan jika sinkronisasi lokasi gagal
        }
      } catch (err) {
        if (mounted) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat jadwal sholat."
          );
        }
      }
    })();

    void (async () => {
      const dataset = await loadShahihHadithDataset();
      if (mounted && dataset) {
        setHadithDataset(dataset);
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
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (copyHadithTimerRef.current !== null) {
        window.clearTimeout(copyHadithTimerRef.current);
      }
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
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    setIsRefreshing(true);
    setRefreshFeedback("idle");
    setLoadError("");
    try {
      const state = await syncPopupGeolocation(true);
      setDashboard(state);
      setRefreshFeedback("success");
      showToast(
        state.settings.location.lastError
          ? "Jadwal disegarkan dari lokasi cadangan"
          : "Lokasi dan jadwal diperbarui"
      );
      refreshTimerRef.current = window.setTimeout(() => {
        setRefreshFeedback("idle");
        refreshTimerRef.current = null;
      }, 1500);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal menyegarkan jadwal."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRetryLocation = async () => {
    setIsRetryingLocation(true);
    setLoadError("");
    try {
      const state = await syncPopupGeolocation(false);
      setDashboard(state);
      if (!state.settings.location.lastError) {
        showToast("Lokasi perangkat diperbarui");
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memperbarui lokasi perangkat."
      );
    } finally {
      setIsRetryingLocation(false);
    }
  };

  const handleVolumeChange = async (nextVolume: number) => {
    if (nextVolume > 0) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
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

  const handleToggleSpeakerMute = async () => {
    const isCurrentlyMuted = dashboard.settings.volume <= 0;
    const targetVolume = isCurrentlyMuted
      ? Math.max(0.2, lastNonZeroVolumeRef.current || 0.8)
      : 0;
    await handleVolumeChange(targetVolume);
    showToast(isCurrentlyMuted ? "Volume dipulihkan" : "Volume audio dibisukan");
  };

  const handleStopAudio = async () => {
    try {
      const playback = await stopExtensionAudio();
      setDashboard((prev) => ({ ...prev, playback }));
      showToast("Audio dihentikan");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal menghentikan audio.");
    }
  };

  const handleTogglePreview = async (slot: AudioSlot) => {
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
      showToast(
        nextMuted
          ? `Pengingat ${PRAYER_LABELS[prayer]} dibisukan`
          : `Pengingat ${PRAYER_LABELS[prayer]} diaktifkan`
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memperbarui status bisu sholat."
      );
    }
  };

  const handleCopyDoa = async () => {
    const text = `${DOA_SETELAH_ADZAN.arabic}\n\n${DOA_SETELAH_ADZAN.latin}\n\nArtinya:\n${DOA_SETELAH_ADZAN.translation}`;
    try {
      await navigator.clipboard.writeText(text);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedDoa(true);
      showToast("Teks doa disalin");
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedDoa(false);
        copyTimerRef.current = null;
      }, 1500);
    } catch {
      setLoadError("Gagal menyalin doa ke papan klip.");
    }
  };

  const { settings, schedule, playback } = dashboard;
  const volumePercent = Math.round(settings.volume * 100);
  const hasGeoActive =
    settings.location.source === "geolocation" && !settings.location.lastError;
  const displayLocationLabel =
    schedule.locationLabel || settings.location.displayLabel;
  const adzanPreviewSlot: AudioSlot =
    nextPrayer.prayer === "subuh" ? "adzan_subuh" : "adzan_regular";
  const isPlayingTarhiim = Boolean(
    playback.isPlaying && playback.trackSlot === "tarhiim"
  );
  const isPlayingAdzan = Boolean(
    playback.isPlaying && playback.trackSlot === adzanPreviewSlot
  );
  const isPlayingDoa = Boolean(
    playback.isPlaying && playback.trackSlot === "doa_adzan"
  );
  const isDoaExpanded = showDoa || isPlayingDoa;
  const nextPrayerIndex = PRAYER_ORDER.indexOf(nextPrayer.prayer);
  const activeCount = PRAYER_ORDER.filter((p) => !settings.muteMap[p]).length;
  const nowMs = now.getTime();
  const currentHadith = useMemo(
    () => selectShahihHadith(hadithDataset, nowMs),
    [hadithDataset, nowMs]
  );
  const displayedHadith =
    isHadithExpanded && frozenHadith ? frozenHadith : currentHadith;

  useLayoutEffect(() => {
    if (isHadithExpanded) {
      return;
    }
    const el = hadithTextRef.current;
    if (!el) return;

    const measure = () => {
      const node = hadithTextRef.current;
      if (!node) return;
      setIsHadithOverflowing(node.scrollHeight > node.clientHeight + 1);
    };

    const rafId = window.requestAnimationFrame(measure);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [displayedHadith.index, displayedHadith.text, isHadithExpanded]);

  const handleExpandHadith = () => {
    setFrozenHadith(currentHadith);
    setIsHadithExpanded(true);
  };

  const handleCollapseHadith = () => {
    setIsHadithExpanded(false);
    setFrozenHadith(null);
  };

  const handleOpenHadithModal = async () => {
    const snapshot = displayedHadith;
    setModalHadith(snapshot);
    setCopiedHadith(false);

    if (snapshot.fullText && snapshot.arabic && snapshot.latin) {
      setModalDetail({
        fullText: snapshot.fullText,
        arabic: snapshot.arabic,
        latin: snapshot.latin,
      });
      setModalLoading(false);
    } else {
      setModalDetail(null);
      setModalLoading(true);
    }

    if (hadithDialogRef.current && !hadithDialogRef.current.open) {
      hadithDialogRef.current.showModal();
    }

    if (!snapshot.fullText || !snapshot.arabic || !snapshot.latin) {
      const detail = await loadShahihHadithDetail(hadithDataset, snapshot.index);
      setModalDetail(detail);
      setModalLoading(false);
    }
  };

  const handleCloseHadithModal = () => {
    if (hadithDialogRef.current?.open) {
      hadithDialogRef.current.close();
    }
    setModalHadith(null);
  };

  const handleCopyHadith = async () => {
    if (!modalHadith) return;
    const parts: string[] = [];
    if (modalDetail?.arabic) parts.push(modalDetail.arabic);
    if (modalDetail?.latin) parts.push(modalDetail.latin);
    parts.push(modalDetail?.fullText || modalHadith.text);
    parts.push(`${modalHadith.narrator} · No. ${modalHadith.number}`);
    try {
      await navigator.clipboard.writeText(parts.join("\n\n"));
      if (copyHadithTimerRef.current !== null) {
        window.clearTimeout(copyHadithTimerRef.current);
      }
      setCopiedHadith(true);
      showToast("Hadits disalin");
      copyHadithTimerRef.current = window.setTimeout(() => {
        setCopiedHadith(false);
        copyHadithTimerRef.current = null;
      }, 1500);
    } catch {
      setLoadError("Gagal menyalin hadits ke papan klip.");
    }
  };

  return (
    <main className="min-h-[540px] w-full bg-bg p-4 text-text">
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
        <header className="space-y-2.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <TadzkiraLogo />
              <div className="min-w-0">
                <h1 className="text-[17px] font-bold leading-tight tracking-tight text-text">
                  Tadzkira
                </h1>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-muted">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      hasGeoActive ? "bg-accent" : "bg-gold"
                    }`}
                  />
                  <span className="truncate">Offline Kemenag RI</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={isRefreshing}
                aria-busy={isRefreshing}
                title="Refresh jadwal sholat"
                className={`tadzkira-press group inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  refreshFeedback === "success"
                    ? "border-accent bg-accent-soft text-accent shadow-xs"
                    : "border-border bg-surface text-text hover:border-accent/45 hover:bg-accent-soft/70 hover:text-accent hover:shadow-xs"
                }`}
              >
                {refreshFeedback === "success" ? (
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-accent"
                  >
                    <path
                      d="M3.2 8.4L6.4 11.4L12.8 4.8"
                      stroke="currentColor"
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <RefreshSyncIcon
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      isRefreshing ? "animate-spin" : "group-hover:rotate-45"
                    }`}
                  />
                )}
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleOpenOptions}
                title="Buka halaman pengaturan"
                className="tadzkira-press group inline-flex items-center gap-1.5 rounded-lg border border-accent/25 bg-accent-soft px-2.5 py-2 text-xs font-semibold text-accent hover:border-accent hover:bg-accent hover:text-accent-contrast hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <SettingsGearIcon className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-45" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenOptions}
            title="Lihat status lokasi otomatis di Settings"
            className="tadzkira-press group flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-left hover:border-accent/40 hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-accent"
                >
                  <path
                    d="M8 14S12.5 9.9 12.5 6.4A4.5 4.5 0 1 0 3.5 6.4C3.5 9.9 8 14 8 14Z"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="8" cy="6.4" r="1.4" fill="currentColor" />
                </svg>
                <span className="truncate text-xs font-semibold text-text">
                  {displayLocationLabel}
                </span>
              </div>
              <p className="mt-0.5 truncate pl-5 text-[11px] text-muted">
                {masehiDate} · {schedule.hijriDate}
              </p>
            </div>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-accent"
            >
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </header>

        {settings.location.lastError ? (
          <div
            role="status"
            className="flex items-start justify-between gap-2.5 rounded-xl border border-gold/40 bg-gold-soft px-3 py-2 text-[11.5px] leading-snug text-text"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-text">
                {settings.location.source === "cached"
                  ? "Lokasi otomatis gagal; memakai lokasi terakhir tersimpan."
                  : "Lokasi otomatis gagal; memakai lokasi bawaan Jakarta."}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {settings.location.lastError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRetryLocation()}
              disabled={isRetryingLocation}
              className="tadzkira-press shrink-0 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-text hover:border-accent hover:text-accent disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isRetryingLocation ? "Memuat..." : "Coba lagi"}
            </button>
          </div>
        ) : null}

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
          className="tadzkira-enter relative overflow-hidden rounded-2xl bg-[var(--hero-bg)] p-4 text-[var(--hero-text)] shadow-xs"
        >
          <svg
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 -right-4 h-28 w-28 opacity-[0.08]"
          >
            <path
              d="M20 105V68C20 42 40 24 60 15C80 24 100 42 100 68V105Z"
              fill="currentColor"
            />
          </svg>

          <div className="relative flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-medium text-[var(--hero-muted)]">
                <span
                  aria-hidden="true"
                  className="tadzkira-pulse h-2 w-2 shrink-0 rounded-full bg-[var(--hero-bar)]"
                />
                <span className="truncate">
                  Menuju {PRAYER_LABELS[nextPrayer.prayer]}
                  {nextPrayer.isTomorrow ? " (Besok)" : ""}
                </span>
              </p>
              <p className="mt-1.5 font-mono text-[32px] font-bold leading-none tracking-tight tabular-nums">
                {formatCountdown(nextPrayer.remainingMs)}
              </p>
            </div>

            <div className="shrink-0 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-surface)] px-3 py-2 text-right">
              <p className="text-[11px] font-medium text-[var(--hero-muted)]">
                Waktu masuk
              </p>
              <p className="mt-0.5 font-mono text-base font-bold leading-tight tabular-nums">
                {nextPrayer.time}
              </p>
            </div>
          </div>

          <div className="relative mt-3.5">
            <div
              role="progressbar"
              aria-label={`Progres menuju ${PRAYER_LABELS[nextPrayer.prayer]}`}
              aria-valuenow={nextPrayer.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--hero-surface)]"
            >
              <div
                className="h-full rounded-full bg-[var(--hero-bar)] transition-[width] duration-300"
                style={{ width: `${nextPrayer.progressPercent}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[var(--hero-muted)] tabular-nums">
              <span>
                {PRAYER_LABELS[nextPrayer.previousPrayer]} {nextPrayer.previousTime}
              </span>
              <span>
                {PRAYER_LABELS[nextPrayer.prayer]} {nextPrayer.time}
              </span>
            </div>
          </div>

          <div
            key={displayedHadith.index}
            title={`${displayedHadith.text} (${displayedHadith.narrator} No. ${displayedHadith.number})`}
            className="tadzkira-hadith-fade relative mt-3 border-t border-[var(--hero-border)] pt-2.5"
          >
            <div className="flex items-start gap-2">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--hero-bar)]"
              >
                <path d="M2.5 3.4C4.2 2.8 6.2 3 8 4.2C9.8 3 11.8 2.8 13.5 3.4V12.6C11.8 12 9.8 12.2 8 13.4C6.2 12.2 4.2 12 2.5 12.6V3.4Z" />
                <path d="M8 4.2V13.4" />
              </svg>
              <div className="min-w-0 flex-1">
                {isHadithExpanded ? (
                  <div className="max-h-[160px] overflow-y-auto scroll-smooth pr-1">
                    <p className="text-[11.5px] leading-relaxed text-[var(--hero-text)]">
                      “{displayedHadith.text}”
                    </p>
                  </div>
                ) : (
                  <p
                    ref={hadithTextRef}
                    className="line-clamp-3 text-[11.5px] leading-relaxed text-[var(--hero-text)]"
                  >
                    “{displayedHadith.text}”
                  </p>
                )}

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[var(--hero-muted)]">
                  <span className="font-semibold text-[var(--hero-bar)]">
                    {displayedHadith.narrator} · No. {displayedHadith.number}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {isHadithExpanded ? (
                      <>
                        <button
                          type="button"
                          onClick={handleCollapseHadith}
                          aria-expanded={true}
                          className="tadzkira-press inline-flex items-center gap-1 rounded-full border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--hero-text)] hover:border-[var(--hero-bar)] hover:text-[var(--hero-bar)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hero-bar)]"
                        >
                          <span>Tutup</span>
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0 rotate-180"
                          >
                            <path
                              d="M4 6L8 10L12 6"
                              stroke="currentColor"
                              strokeWidth={1.75}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleOpenHadithModal()}
                          className="tadzkira-press inline-flex items-center gap-1 rounded-full border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--hero-text)] hover:border-[var(--hero-bar)] hover:text-[var(--hero-bar)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hero-bar)]"
                        >
                          <span>Tampilkan semua</span>
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0"
                          >
                            <path
                              d="M6 3.5L10.5 8L6 12.5"
                              stroke="currentColor"
                              strokeWidth={1.75}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </>
                    ) : isHadithOverflowing ? (
                      <button
                        type="button"
                        onClick={handleExpandHadith}
                        aria-expanded={false}
                        className="tadzkira-press inline-flex items-center gap-1 rounded-full border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--hero-text)] hover:border-[var(--hero-bar)] hover:text-[var(--hero-bar)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hero-bar)]"
                      >
                        <span>Selengkapnya</span>
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0"
                        >
                          <path
                            d="M4 6L8 10L12 6"
                            stroke="currentColor"
                            strokeWidth={1.75}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleOpenHadithModal()}
                        className="tadzkira-press inline-flex items-center gap-1 rounded-full border border-[var(--hero-border)] bg-[var(--hero-surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--hero-text)] hover:border-[var(--hero-bar)] hover:text-[var(--hero-bar)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hero-bar)]"
                      >
                        <span>Tampilkan semua</span>
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0"
                        >
                          <path
                            d="M6 3.5L10.5 8L6 12.5"
                            stroke="currentColor"
                            strokeWidth={1.75}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Jadwal sholat hari ini">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              <PrayerMatClockIcon className="h-4 w-4 shrink-0 text-accent" />
              <span>Jadwal Sholat Hari Ini</span>
            </h2>
            <span className="text-[11px] font-medium text-muted">
              {activeCount === PRAYER_ORDER.length
                ? "Semua pengingat aktif"
                : `${activeCount}/${PRAYER_ORDER.length} aktif`}
            </span>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {PRAYER_ORDER.map((prayer, index) => {
              const isNext =
                nextPrayer.prayer === prayer && !nextPrayer.isTomorrow;
              const isPassed =
                !nextPrayer.isTomorrow && index < nextPrayerIndex;
              const isMuted = settings.muteMap[prayer];

              return (
                <article
                  key={prayer}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors duration-150 ${
                    isMuted
                      ? "bg-surface-muted/70"
                      : isNext
                        ? "bg-accent-soft shadow-[inset_3px_0_0_var(--accent)]"
                        : isPassed
                          ? "bg-surface opacity-75 hover:opacity-100"
                          : "bg-surface hover:bg-surface-elevated"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div
                      aria-hidden="true"
                      className={`prayer-phase-badge flex h-10 w-10 shrink-0 select-none items-center justify-center rounded-full border ${
                        isNext
                          ? "border-accent bg-accent text-accent-contrast shadow-xs"
                          : isMuted
                            ? "border-border bg-surface text-muted"
                            : "border-accent/20 bg-accent-soft/75 text-accent"
                      }`}
                    >
                      <PrayerPhaseIcon prayer={prayer} className="h-5 w-5" />
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="text-[15px] font-bold tracking-tight text-text">
                        {PRAYER_LABELS[prayer]}
                      </span>
                      {isNext ? (
                        <span className="rounded-md bg-accent px-2 py-0.5 text-[10.5px] font-semibold text-accent-contrast">
                          Berikutnya
                        </span>
                      ) : isPassed && !isMuted ? (
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-accent"
                        >
                          <path
                            d="M3.5 8.5L6.5 11.2L12.5 5"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`font-mono text-[15px] font-bold tabular-nums ${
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
                      title={
                        isMuted
                          ? `Aktifkan pengingat ${PRAYER_LABELS[prayer]}`
                          : `Bisukan ${PRAYER_LABELS[prayer]}`
                      }
                      className={`tadzkira-press inline-flex h-9 w-9 items-center justify-center rounded-lg border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isMuted
                          ? "border-danger/40 bg-danger-soft text-danger"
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
          className="rounded-2xl border border-border bg-surface p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {playback.isPlaying ? (
                <span
                  aria-hidden="true"
                  className="flex h-4 w-4 shrink-0 items-end justify-center gap-[2px]"
                >
                  <span className="tadzkira-eq-bar h-3.5 w-[3px] rounded-full bg-accent" />
                  <span
                    className="tadzkira-eq-bar h-3.5 w-[3px] rounded-full bg-accent"
                    style={{ animationDelay: "180ms" }}
                  />
                  <span
                    className="tadzkira-eq-bar h-3.5 w-[3px] rounded-full bg-accent"
                    style={{ animationDelay: "340ms" }}
                  />
                </span>
              ) : (
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-accent"
                >
                  <path
                    d="M2.5 6.3H5.1L8.5 3.4V12.6L5.1 9.7H2.5V6.3Z"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M11 5.6A3.4 3.4 0 0 1 11 10.4M12.9 3.9A5.8 5.8 0 0 1 12.9 12.1"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                </svg>
              )}

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-text">
                  {playback.isPlaying && playback.trackSlot
                    ? `Memutar: ${AUDIO_SLOT_LABELS[playback.trackSlot]}`
                    : "Uji & Kontrol Audio"}
                </p>
                {playback.errorMessage ? (
                  <p className="truncate text-[11px] text-danger">
                    {playback.errorMessage}
                  </p>
                ) : null}
              </div>
            </div>

            {playback.isPlaying ? (
              <button
                type="button"
                onClick={() => void handleStopAudio()}
                className="tadzkira-press inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-danger px-2.5 py-1.5 text-xs font-semibold text-danger-contrast hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
              >
                <svg
                  viewBox="0 0 12 12"
                  fill="currentColor"
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0"
                >
                  <rect x="2" y="2" width="8" height="8" rx="1.5" />
                </svg>
                <span>Stop</span>
              </button>
            ) : null}
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {[
              { slot: "tarhiim" as AudioSlot, label: "Tarhiim", active: isPlayingTarhiim },
              {
                slot: adzanPreviewSlot,
                label: nextPrayer.prayer === "subuh" ? "Adzan Subuh" : "Adzan",
                active: isPlayingAdzan,
              },
              { slot: "doa_adzan" as AudioSlot, label: "Doa", active: isPlayingDoa },
            ].map((item) => (
              <button
                key={item.slot}
                type="button"
                onClick={() => void handleTogglePreview(item.slot)}
                aria-pressed={item.active}
                className={`tadzkira-press inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  item.active
                    ? "border-accent bg-accent text-accent-contrast shadow-xs"
                    : "border-border bg-surface-elevated text-text hover:border-accent/40 hover:bg-accent-soft/60 hover:text-accent"
                }`}
              >
                {item.active ? (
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
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex items-center gap-2.5 pt-0.5">
            <button
              type="button"
              onClick={() => void handleToggleSpeakerMute()}
              aria-label={
                volumePercent === 0 ? "Pulihkan volume audio" : "Bisukan volume audio"
              }
              title={
                volumePercent === 0 ? "Pulihkan volume" : "Bisukan cepat"
              }
              className="tadzkira-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-muted hover:border-border-strong hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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

            <input
              type="range"
              min={0}
              max={100}
              value={volumePercent}
              onChange={(e) => void handleVolumeChange(Number(e.target.value) / 100)}
              style={{
                background: `linear-gradient(to right, var(--accent) ${volumePercent}%, var(--surface-muted) ${volumePercent}%)`,
              }}
              className="tadzkira-slider min-w-0 flex-1"
              aria-label="Volume audio"
            />
            <span className="w-9 shrink-0 text-right font-mono text-xs font-semibold text-text tabular-nums">
              {volumePercent}%
            </span>
          </div>
        </section>

        <section
          aria-label="Doa Setelah Adzan"
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
        >
          <button
            type="button"
            onClick={() => setShowDoa((prev) => !prev)}
            aria-expanded={isDoaExpanded}
            className="tadzkira-press flex min-h-12 w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent-soft text-accent">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="h-4.5 w-4.5 shrink-0"
                >
                  <path
                    d="M2.5 3.4C4.2 2.8 6.2 3 8 4.2C9.8 3 11.8 2.8 13.5 3.4V12.6C11.8 12 9.8 12.2 8 13.4C6.2 12.2 4.2 12 2.5 12.6V3.4Z"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8 4.2V13.4"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="flex min-w-0 items-center gap-2 text-[15px] font-bold tracking-tight text-text">
                <span className="truncate">{DOA_SETELAH_ADZAN.title}</span>
                {isPlayingDoa ? (
                  <span
                    aria-hidden="true"
                    className="tadzkira-pulse h-2 w-2 shrink-0 rounded-full bg-accent"
                  />
                ) : null}
              </span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-semibold text-accent">
              <span>{isDoaExpanded ? "Tutup" : "Baca"}</span>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ease-out ${
                  isDoaExpanded ? "rotate-180" : ""
                }`}
              >
                <path
                  d="M4 6L8 10L12 6"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          <div
            className={`grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isDoaExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
          >
            <div className="overflow-hidden">
              <div className="border-t border-border bg-surface-elevated/60 p-3.5">
                <div className="mb-3 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLargeArabic((prev) => !prev)}
                      aria-pressed={largeArabic}
                      title={largeArabic ? "Perkecil teks Arab" : "Perbesar teks Arab"}
                      className={`tadzkira-press rounded-lg border px-2.5 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        largeArabic
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-surface text-muted hover:border-border-strong hover:text-text"
                      }`}
                    >
                      {largeArabic ? "A-" : "A+"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDoa()}
                      title="Salin teks doa"
                      className={`tadzkira-press inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        copiedDoa
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-surface text-muted hover:border-border-strong hover:text-text"
                      }`}
                    >
                      {copiedDoa ? (
                        <>
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0"
                          >
                            <path
                              d="M3.2 8.4L6.4 11.4L12.8 4.8"
                              stroke="currentColor"
                              strokeWidth={1.9}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0"
                          >
                            <rect
                              x="5.5"
                              y="5.5"
                              width="8"
                              height="8"
                              rx="1.5"
                              stroke="currentColor"
                              strokeWidth={1.5}
                            />
                            <path
                              d="M10.5 5.5V3.8A1.3 1.3 0 0 0 9.2 2.5H3.8A1.3 1.3 0 0 0 2.5 3.8V9.2A1.3 1.3 0 0 0 3.8 10.5H5.5"
                              stroke="currentColor"
                              strokeWidth={1.5}
                            />
                          </svg>
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                </div>

                <div className="rounded-xl border border-gold/25 bg-gold-soft/55 px-3.5 py-3 dark:bg-surface">
                  <p
                    dir="rtl"
                    lang="ar"
                    className={`tadzkira-mushaf-text text-right text-text transition-all duration-150 ${
                      largeArabic
                        ? "text-[26px] leading-[2.35]"
                        : "text-[22px] leading-[2.25]"
                    }`}
                  >
                    {DOA_SETELAH_ADZAN.arabic}
                  </p>
                </div>

                <p className="mt-3 max-w-[65ch] text-xs italic leading-relaxed text-muted">
                  {DOA_SETELAH_ADZAN.latin}
                </p>

                <div className="mt-2.5 rounded-r-lg border-l-2 border-accent/60 bg-accent-soft/45 px-3 py-2">
                  <p className="max-w-[65ch] text-xs leading-relaxed text-text">
                    {DOA_SETELAH_ADZAN.translation}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {toastMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="tadzkira-toast flex items-center justify-center gap-1.5 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0"
            >
              <path
                d="M3.2 8.4L6.4 11.4L12.8 4.8"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{toastMessage}</span>
          </div>
        ) : null}

        <dialog
          ref={hadithDialogRef}
          aria-labelledby="hadith-dialog-title"
          onCancel={(e) => {
            e.preventDefault();
            handleCloseHadithModal();
          }}
          onClick={(e) => {
            if (e.target === hadithDialogRef.current) {
              handleCloseHadithModal();
            }
          }}
          className="tadzkira-dialog m-auto w-[min(92vw,420px)] max-h-[85vh] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-xl"
        >
          {modalHadith ? (
            <div className="flex max-h-[85vh] flex-col">
              <div className="flex items-center justify-between gap-2.5 border-b border-border bg-surface-elevated px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/20 bg-accent-soft text-accent">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0"
                    >
                      <path
                        d="M2.5 3.4C4.2 2.8 6.2 3 8 4.2C9.8 3 11.8 2.8 13.5 3.4V12.6C11.8 12 9.8 12.2 8 13.4C6.2 12.2 4.2 12 2.5 12.6V3.4Z"
                        stroke="currentColor"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M8 4.2V13.4"
                        stroke="currentColor"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="hadith-dialog-title"
                      className="truncate text-sm font-bold text-text"
                    >
                      Hadits Shahih
                    </h2>
                    <p className="truncate text-[11px] font-semibold text-gold">
                      {modalHadith.narrator} · No. {modalHadith.number}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModalLargeArabic((prev) => !prev)}
                    aria-pressed={modalLargeArabic}
                    title={modalLargeArabic ? "Perkecil teks Arab" : "Perbesar teks Arab"}
                    className={`tadzkira-press rounded-lg border px-2 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      modalLargeArabic
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface text-muted hover:border-border-strong hover:text-text"
                    }`}
                  >
                    {modalLargeArabic ? "A-" : "A+"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyHadith()}
                    title="Salin hadits"
                    className={`tadzkira-press rounded-lg border px-2 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      copiedHadith
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface text-muted hover:border-border-strong hover:text-text"
                    }`}
                  >
                    {copiedHadith ? "Tersalin" : "Salin"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseHadithModal}
                    aria-label="Tutup dialog hadits"
                    className="tadzkira-press inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:border-border-strong hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        d="M4 4L12 12M12 4L4 12"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="space-y-3 overflow-y-auto p-4">
                {modalLoading ? (
                  <p className="text-xs text-muted">Memuat teks Arab dan Latin hadits...</p>
                ) : null}

                {modalDetail?.arabic ? (
                  <div className="rounded-xl border border-gold/25 bg-gold-soft/55 px-3.5 py-3 dark:bg-surface-elevated">
                    <p
                      dir="rtl"
                      lang="ar"
                      className={`tadzkira-mushaf-text text-right text-text transition-all duration-150 ${
                        modalLargeArabic
                          ? "text-[24px] leading-[2.35]"
                          : "text-[20px] leading-[2.25]"
                      }`}
                    >
                      {modalDetail.arabic}
                    </p>
                  </div>
                ) : null}

                {modalDetail?.latin ? (
                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-muted">
                      Transliterasi Latin
                    </p>
                    <p className="text-xs italic leading-relaxed text-muted">
                      {modalDetail.latin}
                    </p>
                  </div>
                ) : null}

                <div>
                  <p className="mb-1 text-[11px] font-semibold text-accent">
                    Terjemahan Lengkap
                  </p>
                  <div className="rounded-r-lg border-l-2 border-accent/60 bg-accent-soft/45 px-3 py-2.5">
                    <p className="text-xs leading-relaxed text-text">
                      {modalDetail?.fullText || modalHadith.text}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </dialog>
      </div>
    </main>
  );
}
