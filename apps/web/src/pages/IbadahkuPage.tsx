import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Square,
  Upload,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { MushafCard } from "../components/MushafCard";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { WORSHIP_CHECKLIST_ITEMS } from "../core/constants";
import { formatDateKey } from "../core/prayerSchedule";
import type { DailyWorshipLog, WorshipItemType } from "../core/types";
import {
  createEmptyWorshipLog,
  exportLocalBackupJson,
  getDailyWorshipLog,
  importLocalBackupJson,
  saveDailyWorshipLog,
} from "../core/webDb";
import { MOCK_SUNNAH_PRAYERS } from "../mocks/maulidSunnahMock";

export interface IbadahkuPageProps {
  readerScale: number;
}

export function IbadahkuPage({ readerScale }: IbadahkuPageProps) {
  const todayKey = formatDateKey(new Date());
  const [log, setLog] = useState<DailyWorshipLog>(() => createEmptyWorshipLog(todayKey));
  const [expandedSunnahId, setExpandedSunnahId] = useState<string | null>(
    MOCK_SUNNAH_PRAYERS[0]?.id ?? null
  );
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  useEffect(() => {
    void getDailyWorshipLog(todayKey).then(setLog);
  }, [todayKey]);

  async function toggleWorshipItem(itemId: WorshipItemType) {
    const next: DailyWorshipLog = {
      ...log,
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
    const json = await exportLocalBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tadzkira-ibadahku-${todayKey}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupNotice("Cadangan catatan ibadah berhasil diunduh ke perangkat.");
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importLocalBackupJson(text);
      setLog(await getDailyWorshipLog(todayKey));
      setBackupNotice(
        `Impor selesai: ${summary.logsImported} log harian dan ${summary.bookmarksImported} penanda Al-Qur'an dipulihkan.`
      );
    } catch {
      setBackupNotice("Berkas cadangan JSON tidak valid.");
    }
  }

  const completedCount = Object.values(log.completedItems).filter(Boolean).length;

  return (
    <div className="tadzkira-enter space-y-4">
      {backupNotice && (
        <div
          role="status"
          className="rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs font-semibold text-accent"
        >
          {backupNotice}
        </div>
      )}

      {/* Local Daily Worship Checklist */}
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text">Catatan Ibadahku ({todayKey})</h2>
            <p className="mt-0.5 text-xs text-muted">
              Tersimpan privat di perangkat Anda tanpa akun ({completedCount}/
              {WORSHIP_CHECKLIST_ITEMS.length} selesai)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cadangkan JSON</span>
            </button>
            <label className="tadzkira-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent">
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
        </div>

        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {WORSHIP_CHECKLIST_ITEMS.map((item) => {
            const done = log.completedItems[item.id];
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleWorshipItem(item.id)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface-muted/60"
                >
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        done ? "text-accent line-through" : "text-text"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-[11px] text-muted">{item.group}</p>
                  </div>
                  {done ? (
                    <CheckSquare className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Sholat Sunnah Abah Anom Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-4">
          <div>
            <h2 className="text-base font-bold text-text">
              Panduan Sholat Sunnah — Bimbingan Abah Anom
            </h2>
            <p className="text-xs text-muted">
              Syekh Ahmad Shohibul Wafa Tajul Arifin (Pondok Pesantren Suryalaya)
            </p>
          </div>
          <SuryalayaBadge citation="Rujukan Resmi PP Suryalaya" />
        </div>

        {MOCK_SUNNAH_PRAYERS.map((guide) => {
          const open = expandedSunnahId === guide.id;
          return (
            <div
              key={guide.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <button
                type="button"
                onClick={() => setExpandedSunnahId(open ? null : guide.id)}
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
                <div className="space-y-3 border-t border-border p-4">
                  <MushafCard
                    title="Lafaz Niat"
                    arabicContent={guide.niatArabic}
                    latinText={guide.niatLatin}
                    translationText={guide.niatTranslationId}
                    readerScale={readerScale}
                    copyPayload={`${guide.prayerName}\n${guide.niatArabic}\n${guide.niatLatin}`}
                  />
                  <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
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
        })}
      </section>
    </div>
  );
}
