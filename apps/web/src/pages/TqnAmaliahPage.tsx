import { Info, RotateCcw } from "lucide-react";
import { useState } from "react";
import { MushafCard } from "../components/MushafCard";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import type { TqnCategory } from "../core/types";
import {
  MOCK_PP_SURYALAYA_SOURCE,
  MOCK_TQN_CATEGORIES,
  MOCK_TQN_ITEMS,
} from "../mocks/tqnMock";

export interface TqnAmaliahPageProps {
  readerScale: number;
  tasbihCounts: Record<string, number>;
  onUpdateTasbihCount: (itemId: string, nextCount: number) => void;
  onOpenAdmin: () => void;
}

export function TqnAmaliahPage({
  readerScale,
  tasbihCounts,
  onUpdateTasbihCount,
  onOpenAdmin,
}: TqnAmaliahPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<TqnCategory["id"]>("DAILY");
  const [resetConfirmId, setResetConfirmId] = useState<string | null>(null);

  const items = MOCK_TQN_ITEMS.filter((item) => item.categoryId === selectedCategory);
  const activeItem = items[0];
  const currentCount = activeItem ? tasbihCounts[activeItem.id] ?? 0 : 0;
  const targetCount = activeItem?.defaultRepeatCount ?? 33;

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text">Amaliah TQN PP Suryalaya</h2>
            <p className="mt-0.5 text-xs text-muted">
              {MOCK_PP_SURYALAYA_SOURCE.authorOrMursyid}
            </p>
          </div>
          <SuryalayaBadge citation={MOCK_PP_SURYALAYA_SOURCE.citationDetails} />
        </div>

        {/* Cycle Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {MOCK_TQN_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`tadzkira-press min-h-[44px] rounded-xl border px-2 text-xs font-semibold ${
                selectedCategory === cat.id
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-border bg-surface-muted text-text hover:border-accent"
              }`}
            >
              {cat.id === "DAILY" ? "Dzikir Harian" : cat.id === "WEEKLY" ? "Khataman" : "Manaqib"}
            </button>
          ))}
        </div>
      </section>

      <div className="flex items-start justify-between gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-3.5 text-xs text-gold">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            Tahap 2B menampilkan slot pratinjau struktur. Naskah lengkap Amaliah TQN wajib diinput
            langsung dari kitab resmi Pondok Pesantren Suryalaya melalui Panel Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="tadzkira-press min-h-[44px] shrink-0 rounded-full border border-gold/50 bg-surface px-3 text-xs font-semibold text-gold"
        >
          Isi di Admin
        </button>
      </div>

      {/* Guided Litany Steps */}
      <div className="space-y-3">
        {items.map((item) => (
          <MushafCard
            key={item.id}
            title={`${item.stepOrder}. ${item.title}`}
            subtitle={`Target bacaan: ${item.defaultRepeatCount}x`}
            arabicContent={item.textArabic}
            latinText={item.transliterationId}
            translationText={item.translationId}
            readerScale={readerScale}
            copyPayload={`${item.title}\n${item.textArabic}\n${item.translationId}`}
          />
        ))}
      </div>

      {/* Interactive Circular Tasbih Counter */}
      {activeItem && (
        <section
          aria-label="Penghitung Tasbih Digital"
          className="flex flex-col items-center rounded-2xl border border-border bg-surface p-6 text-center"
        >
          <p className="text-sm font-bold text-text">Tasbih Digital</p>
          <p className="mt-1 text-xs text-muted">
            Ketuk lingkaran di bawah untuk menghitung dzikir ({activeItem.title})
          </p>

          <button
            type="button"
            onClick={() => onUpdateTasbihCount(activeItem.id, currentCount + 1)}
            aria-label={`Tambah hitungan tasbih, saat ini ${currentCount} dari ${targetCount}`}
            className="tadzkira-press relative mt-5 flex h-44 w-44 flex-col items-center justify-center rounded-full bg-accent-soft text-accent shadow-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            >
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="var(--border)"
                strokeWidth="6"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={339.292}
                strokeDashoffset={
                  339.292 * (1 - Math.min(1, currentCount / Math.max(1, targetCount)))
                }
              />
            </svg>
            <span className="relative font-mono text-3xl font-bold tabular-nums text-text">
              {currentCount} / {targetCount}
            </span>
            <span className="relative mt-1 text-xs font-semibold text-accent">Ketuk Dzikir</span>
          </button>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setResetConfirmId(activeItem.id)}
              disabled={currentCount === 0}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-muted hover:text-danger disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Hitungan</span>
            </button>
          </div>
        </section>
      )}

      {resetConfirmId && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="tasbih-reset-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h3 id="tasbih-reset-title" className="text-base font-bold text-text">
              Reset hitungan Tasbih?
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              Hitungan dzikir saat ini akan dikembalikan ke 0.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmId(null)}
                className="tadzkira-press min-h-[44px] rounded-xl bg-surface-muted px-4 text-xs font-semibold text-text"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateTasbihCount(resetConfirmId, 0);
                  setResetConfirmId(null);
                }}
                className="tadzkira-press min-h-[44px] rounded-xl bg-danger px-4 text-xs font-semibold text-danger-contrast"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
