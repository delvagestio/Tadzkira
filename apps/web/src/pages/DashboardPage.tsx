import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  RefreshCw,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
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
      className="rounded-2xl p-4 shadow-xs"
      style={{
        backgroundColor: "var(--hero-bg)",
        color: "var(--hero-text)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium" style={{ color: "var(--hero-muted)" }}>
          {schedule.hijriDate} • {formattedGregorian}
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{
            backgroundColor: "var(--hero-surface)",
            border: "1px solid var(--hero-border)",
          }}
        >
          {schedule.source === "KEMENAG_ONLINE" ? "Kemenag RI" : "Offline RI"}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: "var(--hero-muted)" }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: "var(--hero-bar)" }}
            />
            <span>Menuju {PRAYER_LABELS[cycle.nextPrayer]}</span>
          </p>
          <p className="mt-1 font-mono text-[32px] font-bold leading-none tracking-tight tabular-nums sm:text-4xl">
            {formatCountdown(cycle.remainingMs)}
          </p>
        </div>

        <div
          className="shrink-0 rounded-xl px-3 py-1.5 text-right"
          style={{
            backgroundColor: "var(--hero-surface)",
            border: "1px solid var(--hero-border)",
          }}
        >
          <p className="text-[11px] font-medium" style={{ color: "var(--hero-muted)" }}>
            Waktu masuk
          </p>
          <p className="font-mono text-base font-bold leading-tight tabular-nums">
            {schedule.times[cycle.nextPrayer]}
          </p>
        </div>
      </div>

      {/* Clean prayer cycle progress rail without redundant numeric percentage */}
      <div
        aria-hidden="true"
        className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full"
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
      toast.success("Hadits disalin ke papan klip.");
    } catch {
      setCopyStatus("failed");
      toast.error("Gagal menyalin hadits.");
    }
    copyTimerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
  }

  const volumePct = Math.round(prefs.volume * 100);

  return (
    <div className="tadzkira-enter space-y-3">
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
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenSettings}
              className="border-gold/50 text-gold"
            >
              Pilih kota
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onRefreshLocation}
              disabled={isRefreshingLocation}
              className="border-gold/50 text-gold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Coba lagi</span>
            </Button>
          </div>
        </div>
      )}

      {schedule.syncError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-elevated px-4 py-2.5 text-xs text-muted"
        >
          <p className="min-w-0 flex-1">
            Sinkron online Kemenag RI tertunda ({schedule.syncError}). Jadwal dihitung offline.
          </p>
          <Button variant="soft" size="sm" onClick={onSyncSchedule}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sinkron lagi</span>
          </Button>
        </div>
      )}

      <HeroCountdownBanner
        schedule={schedule}
        cycle={cycle}
        formattedGregorian={formattedGregorian}
      />

      {/* Streamlined 5 Daily Prayer Rows */}
      <Card aria-label="Jadwal Sholat 5 Waktu">
        <header className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <h2 className="text-sm font-semibold text-text">Jadwal Sholat Hari Ini</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefreshLocation}
            disabled={isRefreshingLocation}
            aria-label="Perbarui Lokasi & Jadwal"
            className="relative h-9 min-h-0 rounded-xl px-2.5 text-accent-ink after:absolute after:-inset-1 hover:bg-accent-soft"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Perbarui</span>
          </Button>
        </header>

        <ul className="divide-y divide-border">
          {PRAYER_ORDER.map((prayer) => {
            const isNext = cycle.nextPrayer === prayer;
            const isMuted = prefs.muteMap[prayer];
            return (
              <li
                key={prayer}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                  isNext
                    ? "bg-accent-soft/55 shadow-[inset_3px_0_0_var(--accent)]"
                    : ""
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
                  {isNext && <Badge variant="soft">Berikutnya</Badge>}
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-mono text-[15px] font-bold tabular-nums ${
                      isMuted
                        ? "text-muted line-through"
                        : isNext
                          ? "text-accent-ink"
                          : "text-text"
                    }`}
                  >
                    {schedule.times[prayer]}
                  </span>
                  <Button
                    variant={isMuted ? "secondary" : "soft"}
                    size="icon"
                    onClick={() => onToggleMute(prayer)}
                    aria-pressed={isMuted}
                    aria-label={
                      isMuted
                        ? `Aktifkan pengingat ${PRAYER_LABELS[prayer]}`
                        : `Bisukan pengingat ${PRAYER_LABELS[prayer]}`
                    }
                    className={`relative h-9 w-9 min-h-0 min-w-0 rounded-xl after:absolute after:-inset-1 ${
                      isMuted ? "text-muted" : ""
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Summary-first 5-minute Shahih Hadith Card */}
      <Card aria-label="Hadits Shahih 5 Menit" className="bg-surface-elevated">
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Hadits Shahih • 5 Menit</span>
            </span>
            <Badge variant="muted">
              {activeHadith.narrator} No. {activeHadith.number}
            </Badge>
          </div>

          <p className="max-w-[70ch] text-sm leading-relaxed text-text">{hadithSummary}</p>

          <div className="flex justify-end">
            <Button variant="soft" size="pill" onClick={handleOpenHadithModal}>
              Tampilkan semua
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Audio Controls with shadcn Slider & Accordion disclosure */}
      <Card aria-label="Kontrol Audio Cepat">
        <CardContent className="space-y-3">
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
              <Button variant="destructive" size="pill" onClick={onStopAudio}>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Hentikan</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <Slider
              min={0}
              max={100}
              step={1}
              value={[volumePct]}
              onValueChange={(vals) => onVolumeChange((vals[0] ?? 0) / 100)}
              aria-label="Volume audio pengingat"
              className="flex-1"
            />
            <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-muted">
              {volumePct}%
            </span>
          </div>

          <Accordion type="single" collapsible>
            <AccordionItem value="test-audio" className="border-border/80">
              <AccordionTrigger className="min-h-[44px] py-2 text-xs text-accent-ink">
                Uji suara pengingat
              </AccordionTrigger>
              <AccordionContent className="pt-3">
                <div className="flex flex-wrap gap-2">
                  {(["tarhiim", "adzan_subuh", "adzan_regular", "doa_adzan"] as const).map(
                    (slot) => (
                      <Button
                        key={slot}
                        variant="secondary"
                        size="pill"
                        onClick={() => onPlaySlot(slot, "test")}
                      >
                        Uji {AUDIO_SLOT_LABELS[slot]}
                      </Button>
                    )
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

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

      {/* Full Hadith Reader Radix Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hadits Shahih Lengkap</DialogTitle>
            <DialogDescription>
              {activeHadith.narrator} No. {activeHadith.number}
            </DialogDescription>
          </DialogHeader>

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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleOpenHadithModal}
                      className="border-danger/40 text-danger"
                    >
                      Coba lagi
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="secondary" size="pill" onClick={handleCopyHadith} aria-live="polite">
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
            </Button>
            <DialogClose asChild>
              <Button variant="default" size="pill">
                Tutup
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
