import {
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  RefreshCw,
  Square,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSunnahPrayersQuery } from "../api/queries";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { WORSHIP_CHECKLIST_ITEMS } from "../core/constants";
import { formatDateKey, formatHijriDate } from "../core/prayerSchedule";
import type { DailyWorshipLog, WorshipItemType } from "../core/types";
import {
  createEmptyWorshipLog,
  exportLocalBackupJson,
  getDailyWorshipLog,
  importLocalBackupJson,
  saveDailyWorshipLog,
} from "../core/webDb";

export interface IbadahkuPageProps {
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
}

const CHECKLIST_GROUPS = [
  "Sholat Fardhu",
  "Ibadah Harian & TQN",
] as const;

export function IbadahkuPage({ readerScale, onReaderScaleChange }: IbadahkuPageProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const todayKey = formatDateKey(new Date());
  const selectedKey = formatDateKey(selectedDate);
  const isToday = selectedKey === todayKey;

  const [log, setLog] = useState<DailyWorshipLog>(() => createEmptyWorshipLog(selectedKey));
  const [expandedSunnahId, setExpandedSunnahId] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  const sunnahQuery = useSunnahPrayersQuery();
  const guides = useMemo(() => sunnahQuery.data ?? [], [sunnahQuery.data]);
  const activeExpandedId = expandedSunnahId ?? guides[0]?.id ?? null;

  useEffect(() => {
    let active = true;
    void getDailyWorshipLog(selectedKey).then((loaded) => {
      if (active) setLog(loaded);
    });
    return () => {
      active = false;
    };
  }, [selectedKey]);

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(selectedDate),
    [selectedDate]
  );

  const hijriLabel = useMemo(() => formatHijriDate(selectedDate), [selectedDate]);

  function shiftDate(deltaDays: number) {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + deltaDays);
      if (formatDateKey(next) > todayKey) return prev;
      return next;
    });
  }

  async function toggleWorshipItem(itemId: WorshipItemType) {
    const next: DailyWorshipLog = {
      ...log,
      dateKey: selectedKey,
      completedItems: {
        ...log.completedItems,
        [itemId]: !log.completedItems[itemId],
      },
      updatedAt: new Date().toISOString(),
    };
    setLog(next);
    await saveDailyWorshipLog(next);
  }

  async function handleExportJson() {
    try {
      const json = await exportLocalBackupJson();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tadzkira-ibadahku-${todayKey}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupNotice({
        tone: "ok",
        text: "Cadangan catatan ibadah berhasil diunduh ke perangkat.",
      });
    } catch {
      setBackupNotice({
        tone: "error",
        text: "Gagal mengekspor cadangan catatan ibadah.",
      });
    }
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importLocalBackupJson(text);
      setLog(await getDailyWorshipLog(selectedKey));
      setBackupNotice({
        tone: "ok",
        text: `Impor selesai: ${summary.logsImported} log harian dan ${summary.bookmarksImported} penanda Al-Qur'an dipulihkan.`,
      });
    } catch {
      setBackupNotice({
        tone: "error",
        text: "Berkas cadangan JSON tidak valid atau gagal dibaca.",
      });
    }
  }

  const completedCount = Object.values(log.completedItems).filter(Boolean).length;

  return (
    <div className="tadzkira-enter space-y-4">
      {backupNotice && (
        <div
          role={backupNotice.tone === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            backupNotice.tone === "error"
              ? "border-danger/40 bg-danger-soft text-danger"
              : "border-accent/40 bg-accent-soft text-accent-ink"
          }`}
        >
          <span>{backupNotice.text}</span>
          <button
            type="button"
            onClick={() => setBackupNotice(null)}
            aria-label="Tutup pemberitahuan cadangan"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Local Daily Worship Checklist */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text">Catatan Ibadahku</h2>
            <p className="mt-0.5 text-xs text-muted">
              {formattedDate} • {hijriLabel}
            </p>
            <p className="mt-0.5 text-xs font-medium text-accent-ink">
              Privat di perangkat Anda ({completedCount}/{WORSHIP_CHECKLIST_ITEMS.length} selesai)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDate(-1)}
              aria-label="Lihat catatan hari sebelumnya"
              className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border bg-surface-muted text-text hover:border-accent"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(new Date())}
              disabled={isToday}
              className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-text hover:border-accent disabled:opacity-55"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => shiftDate(1)}
              disabled={isToday}
              aria-label="Lihat catatan hari berikutnya"
              className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border bg-surface-muted text-text hover:border-accent disabled:opacity-45"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cadangkan JSON</span>
          </button>
          <label className="tadzkira-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-ink">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pulihkan</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="sr-only"
            />
          </label>
        </div>

        <div className="mt-4 space-y-3">
          {CHECKLIST_GROUPS.map((group) => {
            const groupItems = WORSHIP_CHECKLIST_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group} className="rounded-xl border border-border">
                <p className="border-b border-border bg-surface-muted/55 px-3.5 py-2 text-xs font-semibold text-muted">
                  {group}
                </p>
                <ul className="divide-y divide-border">
                  {groupItems.map((item) => {
                    const done = Boolean(log.completedItems[item.id]);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          onClick={() => toggleWorshipItem(item.id)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left ${
                            done ? "bg-accent-soft/40" : "hover:bg-surface-muted/60"
                          }`}
                        >
                          <span
                            className={`text-sm font-semibold ${
                              done ? "text-accent-ink" : "text-text"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {done && (
                              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
                                Selesai
                              </span>
                            )}
                            {done ? (
                              <CheckSquare
                                className="h-5 w-5 text-accent-ink"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square className="h-5 w-5 text-muted" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sholat Sunnah Abah Anom Section */}
      <section className="space-y-3">
        <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-text">
                Panduan Sholat Sunnah — Bimbingan Abah Anom
              </h2>
              <p className="text-xs text-muted">
                Syekh Ahmad Shohibulwafa Tajul Arifin (Pondok Pesantren Suryalaya)
              </p>
            </div>
            <ReaderScaleControl
              readerScale={readerScale}
              onReaderScaleChange={onReaderScaleChange}
              labelPrefix="huruf niat"
            />
          </div>
          <SuryalayaBadge
            citation={guides[0]?.citationDetails ?? "Rujukan Resmi PP Suryalaya"}
          />
        </div>

        {sunnahQuery.isLoading ? (
          <MushafSkeletonList count={2} label="Memuat panduan sholat sunnah PP Suryalaya..." />
        ) : sunnahQuery.isError && guides.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>Gagal memuat panduan Sholat Sunnah Abah Anom dari server.</p>
            <button
              type="button"
              onClick={() => void sunnahQuery.refetch()}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : guides.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Belum ada panduan Sholat Sunnah Abah Anom yang diterbitkan. Pengelola wajib mengisi
            tuntunan resmi PP_SURYALAYA melalui Panel Admin.
          </div>
        ) : (
          guides.map((guide) => {
            const open = activeExpandedId === guide.id;
            return (
              <div
                key={guide.id}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setExpandedSunnahId(open ? "" : guide.id)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-muted/60"
                >
                  <div>
                    <h3 className="text-sm font-bold text-text">{guide.prayerName}</h3>
                    <p className="text-xs text-muted">
                      {guide.rakaatCount} Rakaat • {guide.recommendedTime}
                    </p>
                  </div>
                  {open ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  )}
                </button>

                {open && (
                  <div className="space-y-4 border-t border-border p-4">
                    <MushafCard
                      flat
                      title="Lafaz Niat"
                      arabicContent={guide.niatArabic}
                      latinText={guide.niatLatin}
                      translationText={guide.niatTranslationId}
                      readerScale={readerScale}
                      copyPayload={`${guide.prayerName}\n${guide.niatArabic}\n${guide.niatLatin}`}
                    />
                    <div className="border-t border-border/70 pt-3">
                      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                        Tata Cara Singkat
                      </p>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-text">
                        {guide.procedureSteps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
