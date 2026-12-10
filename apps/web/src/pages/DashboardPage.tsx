import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  MapPin,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ModalDialog } from "../components/ModalDialog";
import { MushafCard } from "../components/MushafCard";
import { PrayerPhaseIcon } from "../components/PrayerIcons";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { AUDIO_SLOT_LABELS, PRAYER_LABELS, PRAYER_ORDER } from "../core/constants";
import { DOA_SETELAH_ADZAN } from "../core/doaAdzan";
import {
  HADITH_ROTATION_INTERVAL_MS,
  buildHadithSummary,
  loadShahihHadithDataset,
  loadShahihHadithDetail,
  selectShahihHadith,
  type HadithDatasetPayload,
  type ShahihHadithDetail,
} from "../core/hadithShahih";
import type {
  AudioPlaybackState,
  AudioSlot,
  DailyPrayerSchedule,
  PrayerName,
  UserPreferences,
} from "../core/types";

export interface DashboardPageProps {
  prefs: UserPreferences;
  schedule: DailyPrayerSchedule;
  playback: AudioPlaybackState;
  isRefreshingLocation: boolean;
  onRefreshLocation: () => void;
  onSyncSchedule: () => void;
  onOpenSettings: () => void;
  onToggleMute: (prayer: PrayerName) => void;
  onVolumeChange: (volume: number) => void;
  onPlaySlot: (slot: AudioSlot, prayer: PrayerName | "test") => void;
  onStopAudio: () => void;
  onReaderScaleChange: (delta: number) => void;
}

function parseTodayTimeMs(timeHHmm: string, baseDate: Date): number {
  const [hh, mm] = timeHHmm.split(":").map(Number);
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hh || 0,
    mm || 0,
    0,
    0
  ).getTime();
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getPrayerCycle(schedule: DailyPrayerSchedule, now: Date) {
  const nowMs = now.getTime();
  const points = PRAYER_ORDER.map((prayer) => ({
    prayer,
    ms: parseTodayTimeMs(schedule.times[prayer], now),
  }));

  let nextIdx = points.findIndex((p) => p.ms > nowMs);
  let targetMs: number;
  let prevMs: number;

  if (nextIdx === -1) {
    nextIdx = 0;
    targetMs = points[0].ms + 86_400_000;
    prevMs = points[points.length - 1].ms;
  } else if (nextIdx === 0) {
    targetMs = points[0].ms;
    prevMs = points[points.length - 1].ms - 86_400_000;
  } else {
    targetMs = points[nextIdx].ms;
    prevMs = points[nextIdx - 1].ms;
  }

  const nextPrayer = points[nextIdx].prayer;
  const remainingMs = Math.max(0, targetMs - nowMs);
  const spanMs = Math.max(1, targetMs - prevMs);
  const ratio = Math.min(1, Math.max(0, (nowMs - prevMs) / spanMs));

  return { nextPrayer, remainingMs, ratio };
}

interface HeroCountdownBannerProps {
  schedule: DailyPrayerSchedule;
  cycle: { nextPrayer: PrayerName; remainingMs: number; ratio: number };
  formattedGregorian: string;
}

function HeroCountdownBanner({
  schedule,
  cycle,
  formattedGregorian,
}: HeroCountdownBannerProps) {
  return (
    <section
      aria-label="Hitung mundur waktu sholat"
      className="rounded-2xl p-5 shadow-xs"
      style={{
        backgroundColor: "var(--hero-bg)",
        color: "var(--hero-text)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium"
          style={{
            backgroundColor: "var(--hero-surface)",
            border: "1px solid var(--hero-border)",
          }}
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{schedule.locationLabel}</span>
        </span>
        <span style={{ color: "var(--hero-muted)" }}>
          {schedule.hijriDate} • {formattedGregorian}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p
            className="text-xs font-medium tracking-wider uppercase"
            style={{ color: "var(--hero-muted)" }}
          >
            Menuju {PRAYER_LABELS[cycle.nextPrayer]}
          </p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
            {formatCountdown(cycle.remainingMs)}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
          style={{
            backgroundColor: "var(--hero-surface)",
            border: "1px solid var(--hero-border)",
          }}
        >
          {schedule.source === "KEMENAG_ONLINE" ? "Kemenag RI Online" : "Offline Kemenag RI"}
        </span>
      </div>

      {/* Clean prayer cycle progress rail without redundant numeric percentage */}
      <div
        aria-hidden="true"
        className="mt-4 h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--hero-surface)" }}
      >
        <div
          className="tadzkira-progress-fill h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${Math.round(cycle.ratio * 100)}%`,
            backgroundColor: "var(--hero-bar)",
          }}
        />
      </div>
    </section>
  );
}

export function DashboardPage({
  prefs,
  schedule,
  playback,
  isRefreshingLocation,
  onRefreshLocation,
  onSyncSchedule,
  onOpenSettings,
  onToggleMute,
  onVolumeChange,
  onPlaySlot,
  onStopAudio,
  onReaderScaleChange,
}: DashboardPageProps) {
  const [now, setNow] = useState(() => new Date());
  const [hadithDataset, setHadithDataset] = useState<HadithDatasetPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDetail, setModalDetail] = useState<ShahihHadithDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    void loadShahihHadithDataset().then((payload) => {
      if (active) setHadithDataset(payload);
    });
    return () => {
      active = false;
    };
  }, []);

  const cycle = useMemo(() => getPrayerCycle(schedule, now), [schedule, now]);
  const slotNow = useMemo(
    () => Math.floor(now.getTime() / HADITH_ROTATION_INTERVAL_MS) * HADITH_ROTATION_INTERVAL_MS,
    [now]
  );
  const activeHadith = useMemo(
    () => selectShahihHadith(hadithDataset, slotNow),
    [hadithDataset, slotNow]
  );
  const hadithSummary = useMemo(
    () => buildHadithSummary(activeHadith.text, 165),
    [activeHadith.text]
  );

  const dayKey = now.toDateString();
  const formattedGregorian = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey]
  );

  async function handleOpenHadithModal() {
    setModalOpen(true);
    setLoadingDetail(true);
    setDetailError(false);
    try {
      const detail = await loadShahihHadithDetail(hadithDataset, activeHadith.index);
      setModalDetail(detail);
      if (!detail && hadithDataset) {
        setDetailError(true);
      }
    } catch {
      setDetailError(true);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleCopyHadith() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    const text = modalDetail
      ? `${modalDetail.arabic}\n\n${modalDetail.latin}\n\nTerjemahan:\n${modalDetail.fullText}\n(${activeHadith.narrator} No. ${activeHadith.number})`
      : `${activeHadith.text} (${activeHadith.narrator} No. ${activeHadith.number})`;
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard tidak tersedia");
      }
      await navigator.clipboard.writeText(text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    copyTimerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
  }

  return (
    <div className="tadzkira-enter space-y-4">
      {prefs.location.lastError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-xs text-gold"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Lokasi memakai cadangan tersimpan</p>
              <p className="mt-0.5 leading-relaxed opacity-90">{prefs.location.lastError}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="tadzkira-press inline-flex min-h-[44px] items-center rounded-full border border-gold/50 bg-surface px-3.5 text-xs font-semibold text-gold hover:bg-surface-muted"
            >
              Pilih kota
            </button>
            <button
              type="button"
              onClick={onRefreshLocation}
              disabled={isRefreshingLocation}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold/50 bg-surface px-3.5 text-xs font-semibold text-gold hover:bg-surface-muted disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Coba lagi</span>
            </button>
          </div>
        </div>
      )}

      {schedule.syncError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-elevated px-4 py-2.5 text-xs text-muted"
        >
          <p className="min-w-0 flex-1">
            Sinkron online Kemenag RI tertunda ({schedule.syncError}). Jadwal dihitung offline dengan
            standar Kemenag RI.
          </p>
          <button
            type="button"
            onClick={onSyncSchedule}
            className="tadzkira-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-accent-ink hover:bg-accent-soft"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sinkron lagi</span>
          </button>
        </div>
      )}

      <HeroCountdownBanner
        schedule={schedule}
        cycle={cycle}
        formattedGregorian={formattedGregorian}
      />

      {/* Streamlined 5 Daily Prayer Rows */}
      <section aria-label="Jadwal Sholat 5 Waktu" className="rounded-2xl border border-border bg-surface">
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">Jadwal Sholat Hari Ini</h2>
          <button
            type="button"
            onClick={onRefreshLocation}
            disabled={isRefreshingLocation}
            aria-label="Perbarui Lokasi & Jadwal"
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-accent-ink hover:bg-accent-soft disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Perbarui</span>
          </button>
        </header>

        <ul className="divide-y divide-border">
          {PRAYER_ORDER.map((prayer) => {
            const isNext = cycle.nextPrayer === prayer;
            const isMuted = prefs.muteMap[prayer];
            return (
              <li
                key={prayer}
                className={`flex items-center justify-between gap-3 px-4 py-3 ${
                  isNext ? "bg-accent-soft/55" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`prayer-phase-badge inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isNext ? "bg-accent text-accent-contrast" : "bg-surface-muted text-accent-ink"
                    }`}
                  >
                    <PrayerPhaseIcon prayer={prayer} className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold text-text">{PRAYER_LABELS[prayer]}</span>
                  {isNext && (
                    <span className="rounded-full border border-border-strong bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
                      Berikutnya
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-base font-bold tabular-nums text-text">
                    {schedule.times[prayer]}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleMute(prayer)}
                    aria-pressed={isMuted}
                    aria-label={
                      isMuted
                        ? `Aktifkan pengingat ${PRAYER_LABELS[prayer]}`
                        : `Bisukan pengingat ${PRAYER_LABELS[prayer]}`
                    }
                    className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border ${
                      isMuted
                        ? "border-border bg-surface-muted text-muted"
                        : "border-accent/30 bg-accent-soft text-accent-ink"
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Summary-first 5-minute Shahih Hadith Card */}
      <section
        aria-label="Hadits Shahih 5 Menit"
        className="rounded-2xl border border-border bg-surface-elevated p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Hadits Shahih • 5 Menit</span>
          </span>
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-muted">
            {activeHadith.narrator} No. {activeHadith.number}
          </span>
        </div>

        <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-text">{hadithSummary}</p>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleOpenHadithModal}
            className="tadzkira-press inline-flex min-h-[44px] items-center rounded-full bg-accent-soft px-4 text-xs font-semibold text-accent-ink hover:bg-accent hover:text-accent-contrast"
          >
            Tampilkan semua
          </button>
        </div>
      </section>

      {/* Quick Audio Controls */}
      <section aria-label="Kontrol Audio Cepat" className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Kontrol Audio Pengingat</h2>
            <p className="text-xs text-muted">
              {playback.isPlaying && playback.trackSlot
                ? `Sedang memutar: ${AUDIO_SLOT_LABELS[playback.trackSlot]}`
                : playback.errorMessage ?? "Siap memutar Tarhiim, Adzan, dan Doa."}
            </p>
          </div>
          {playback.isPlaying && (
            <button
              type="button"
              onClick={onStopAudio}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-danger px-4 text-xs font-semibold text-danger-contrast"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Hentikan</span>
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center gap-3">
          <Volume2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(prefs.volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label="Volume audio pengingat"
            className="tadzkira-slider w-full"
          />
          <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-muted">
            {Math.round(prefs.volume * 100)}%
          </span>
        </div>

        <details className="group mt-2 border-t border-border/70 pt-2">
          <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-accent-ink">
            <span>Uji suara pengingat</span>
            <ChevronDown
              className="h-4 w-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["tarhiim", "adzan_subuh", "adzan_regular", "doa_adzan"] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => onPlaySlot(slot, "test")}
                className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface-muted px-3.5 text-xs font-semibold text-text hover:border-accent"
              >
                Uji {AUDIO_SLOT_LABELS[slot]}
              </button>
            ))}
          </div>
        </details>
      </section>

      {/* Doa Setelah Adzan Mushaf Card */}
      <MushafCard
        title={DOA_SETELAH_ADZAN.title}
        subtitle="Diputar otomatis setelah Adzan selesai"
        arabicContent={DOA_SETELAH_ADZAN.arabic}
        latinText={DOA_SETELAH_ADZAN.latin}
        translationText={DOA_SETELAH_ADZAN.translation}
        readerScale={prefs.readerScale}
        copyPayload={`${DOA_SETELAH_ADZAN.arabic}\n\n${DOA_SETELAH_ADZAN.latin}\n\n${DOA_SETELAH_ADZAN.translation}`}
        headerRight={
          <ReaderScaleControl
            readerScale={prefs.readerScale}
            onReaderScaleChange={onReaderScaleChange}
            labelPrefix="huruf Arab"
          />
        }
      />

      {/* Full Hadith Reader Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="hadith-modal-title"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div>
            <h3 id="hadith-modal-title" className="text-base font-bold text-text">
              Hadits Shahih Lengkap
            </h3>
            <p className="text-xs text-muted">
              {activeHadith.narrator} No. {activeHadith.number}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Tutup modal hadits"
            className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="mt-4 space-y-4">
          {loadingDetail ? (
            <div className="space-y-3" aria-label="Memuat naskah lengkap hadits...">
              <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
            </div>
          ) : modalDetail ? (
            <>
              <div
                dir="rtl"
                lang="ar"
                className="tadzkira-mushaf-text rounded-xl border border-border bg-surface-elevated p-4 text-right text-xl text-text"
              >
                {modalDetail.arabic}
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Teks Latin
                </p>
                <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-muted italic">
                  {modalDetail.latin}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Terjemahan
                </p>
                <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-text">
                  {modalDetail.fullText}
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-text">{activeHadith.text}</p>
              {detailError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
                  <span>Naskah Arab lengkap belum dapat dimuat dari penyimpanan lokal.</span>
                  <button
                    type="button"
                    onClick={handleOpenHadithModal}
                    className="tadzkira-press min-h-[44px] rounded-full border border-danger/40 bg-surface px-3 font-semibold text-danger"
                  >
                    Coba lagi
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={handleCopyHadith}
            aria-live="polite"
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text"
          >
            {copyStatus === "copied" ? (
              <>
                <Check className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
                <span className="text-accent-ink">Tersalin</span>
              </>
            ) : copyStatus === "failed" ? (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                <span className="text-danger">Gagal menyalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin Hadits</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="tadzkira-press inline-flex min-h-[44px] items-center rounded-full bg-accent px-5 text-xs font-semibold text-accent-contrast"
          >
            Tutup
          </button>
        </footer>
      </ModalDialog>
    </div>
  );
}
