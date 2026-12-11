import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Square,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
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
import { Separator } from "@/components/ui/separator";
import { getApiConnectionInfo } from "../api/client";
import { useSunnahPrayersQuery } from "../api/queries";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { WORSHIP_CHECKLIST_ITEMS } from "../core/constants";
import { exportJsonFileNativeOrWeb } from "../core/nativeBridge";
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

const CHECKLIST_GROUPS = ["Sholat Fardhu", "Ibadah Harian & TQN"] as const;

export function IbadahkuPage({ readerScale, onReaderScaleChange }: IbadahkuPageProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const todayKey = formatDateKey(new Date());
  const selectedKey = formatDateKey(selectedDate);
  const isToday = selectedKey === todayKey;

  const [log, setLog] = useState<DailyWorshipLog>(() => createEmptyWorshipLog(selectedKey));
  const [expandedSunnahId, setExpandedSunnahId] = useState<string | undefined>(undefined);

  const sunnahQuery = useSunnahPrayersQuery();
  const guides = useMemo(() => sunnahQuery.data ?? [], [sunnahQuery.data]);
  const accordionValue = expandedSunnahId ?? guides[0]?.id ?? "";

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
      const outcome = await exportJsonFileNativeOrWeb(`tadzkira-ibadahku-${todayKey}.json`, json);
      toast.success(
        outcome === "shared"
          ? "Berkas cadangan dibuka di menu berbagi perangkat."
          : "Cadangan catatan ibadah berhasil diunduh ke perangkat."
      );
    } catch {
      toast.error("Gagal mengekspor cadangan catatan ibadah.");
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
      toast.success(
        `Impor selesai: ${summary.logsImported} log harian dan ${summary.bookmarksImported} penanda dipulihkan.`
      );
    } catch {
      toast.error("Berkas cadangan JSON tidak valid atau gagal dibaca.");
    }
  }

  const completedCount = Object.values(log.completedItems).filter(Boolean).length;

  return (
    <div className="tadzkira-enter space-y-4">
      {/* Local Daily Worship Checklist */}
      <Card>
        <CardContent className="space-y-4">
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
              <Button
                variant="secondary"
                size="icon"
                onClick={() => shiftDate(-1)}
                aria-label="Lihat catatan hari sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="pill"
                onClick={() => setSelectedDate(new Date())}
                disabled={isToday}
              >
                Hari Ini
              </Button>
              <Button
                variant="secondary"
                size="icon"
                onClick={() => shiftDate(1)}
                disabled={isToday}
                aria-label="Lihat catatan hari berikutnya"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="default" size="pill" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cadangkan JSON</span>
            </Button>
            <label className="tadzkira-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-border-strong bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-ink">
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

          <div className="space-y-3">
            {CHECKLIST_GROUPS.map((group) => {
              const groupItems = WORSHIP_CHECKLIST_ITEMS.filter((i) => i.group === group);
              return (
                <div key={group} className="overflow-hidden rounded-xl border border-border">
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
                              {done && <Badge variant="soft">Selesai</Badge>}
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
        </CardContent>
      </Card>

      {/* Sholat Sunnah Abah Anom Section */}
      <section className="space-y-3">
        <Card>
          <CardContent className="space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-text">
                  Panduan Sholat Sunnah: Bimbingan Abah Anom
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
          </CardContent>
        </Card>

        {getApiConnectionInfo().isNativeWithoutApi && (
          <div
            role="status"
            className="rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-xs leading-relaxed text-gold"
          >
            <p className="font-semibold">Mode Offline APK</p>
            <p className="mt-0.5">
              Alamat server API Tadzkira belum terhubung pada paket APK ini. Catatan Ibadahku dan
              cadangan JSON tetap berjalan penuh di penyimpanan lokal perangkat.
            </p>
          </div>
        )}

        {sunnahQuery.isLoading ? (
          <MushafSkeletonList count={2} label="Memuat panduan sholat sunnah PP Suryalaya..." />
        ) : sunnahQuery.isError && guides.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>Gagal memuat panduan Sholat Sunnah Abah Anom dari server.</p>
            <Button
              variant="outline"
              size="pill"
              onClick={() => void sunnahQuery.refetch()}
              className="border-danger/40 text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </Button>
          </div>
        ) : guides.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Belum ada panduan Sholat Sunnah Abah Anom yang diterbitkan. Pengelola wajib mengisi
            tuntunan resmi PP_SURYALAYA melalui Panel Admin.
          </div>
        ) : (
          <Accordion
            type="single"
            collapsible
            value={accordionValue}
            onValueChange={(next) => setExpandedSunnahId(next)}
            className="space-y-3"
          >
            {guides.map((guide) => (
              <AccordionItem key={guide.id} value={guide.id}>
                <AccordionTrigger>
                  <h3 className="text-sm font-bold text-text">{guide.prayerName}</h3>
                  <p className="text-xs font-normal text-muted">
                    {guide.rakaatCount} Rakaat • {guide.recommendedTime}
                  </p>
                </AccordionTrigger>
                <AccordionContent className="space-y-4">
                  <MushafCard
                    flat
                    title="Lafaz Niat"
                    arabicContent={guide.niatArabic}
                    latinText={guide.niatLatin}
                    translationText={guide.niatTranslationId}
                    readerScale={readerScale}
                    copyPayload={`${guide.prayerName}\n${guide.niatArabic}\n${guide.niatLatin}`}
                  />
                  <Separator />
                  <div>
                    <p className="text-xs font-semibold text-muted">
                      Tata Cara Singkat
                    </p>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-text">
                      {guide.procedureSteps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </section>
    </div>
  );
}
