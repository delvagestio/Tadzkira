import { Check, Info, Minus, RefreshCw, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTqnCategoriesQuery, useTqnContentsQuery } from "../api/queries";
import { ModalDialog } from "../components/ModalDialog";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import type { TqnCategory } from "../core/types";

export interface TqnAmaliahPageProps {
  selectedCategory: TqnCategory["id"];
  onSelectCategory: (category: TqnCategory["id"]) => void;
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
  tasbihCounts: Record<string, number>;
  onUpdateTasbihCount: (itemId: string, nextCount: number) => void;
  onOpenAdmin: () => void;
}

const FALLBACK_CATEGORIES: TqnCategory[] = [
  { id: "DAILY", name: "Dzikir Harian", scheduleCycle: "daily", sortOrder: 1 },
  { id: "WEEKLY", name: "Dzikir Khataman", scheduleCycle: "weekly", sortOrder: 2 },
  {
    id: "MONTHLY",
    name: "Manaqib Tuan Syekh Abdul Qadir Jailani",
    scheduleCycle: "monthly",
    sortOrder: 3,
  },
];

const STANDALONE_TARGETS = [33, 99, 165] as const;

export function TqnAmaliahPage({
  selectedCategory,
  onSelectCategory,
  readerScale,
  onReaderScaleChange,
  tasbihCounts,
  onUpdateTasbihCount,
  onOpenAdmin,
}: TqnAmaliahPageProps) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [standaloneTarget, setStandaloneTarget] = useState<number>(165);
  const [resetConfirmId, setResetConfirmId] = useState<string | null>(null);

  const categoriesQuery = useTqnCategoriesQuery();
  const contentsQuery = useTqnContentsQuery(selectedCategory);

  const categories = useMemo(
    () => (categoriesQuery.data?.length ? categoriesQuery.data : FALLBACK_CATEGORIES),
    [categoriesQuery.data]
  );
  const items = useMemo(() => contentsQuery.data ?? [], [contentsQuery.data]);
  const activeItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? items[0] ?? null,
    [items, selectedItemId]
  );

  const counterKey = activeItem?.id ?? `tqn-standalone-${selectedCategory}`;
  const currentCount = tasbihCounts[counterKey] ?? 0;
  const targetCount = activeItem?.defaultRepeatCount ?? standaloneTarget;
  const completedRounds = targetCount > 0 ? Math.floor(currentCount / targetCount) : 0;
  const remainderCount = targetCount > 0 ? currentCount % targetCount : currentCount;
  const cycleComplete = currentCount > 0 && remainderCount === 0;
  const strokeRatio = cycleComplete
    ? 1
    : Math.min(1, remainderCount / Math.max(1, targetCount));

  const activeCitation =
    activeItem?.citationDetails ?? "Rujukan Resmi Pondok Pesantren Suryalaya, Tasikmalaya";

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text">Amaliah TQN PP Suryalaya</h2>
            <p className="mt-0.5 text-xs text-muted">
              Syekh Ahmad Shohibulwafa Tajul Arifin (Abah Anom)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ReaderScaleControl
              readerScale={readerScale}
              onReaderScaleChange={onReaderScaleChange}
              labelPrefix="huruf amaliah"
            />
          </div>
        </div>

        <div className="mt-2.5">
          <SuryalayaBadge citation={activeCitation} />
        </div>

        {/* Cycle Switcher */}
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(cat.id);
                setSelectedItemId(null);
              }}
              aria-pressed={selectedCategory === cat.id}
              className={`tadzkira-press min-h-[44px] rounded-xl border px-2 text-xs font-semibold ${
                selectedCategory === cat.id
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-border bg-surface-muted text-text hover:border-accent"
              }`}
            >
              {cat.id === "DAILY"
                ? "Dzikir Harian"
                : cat.id === "WEEKLY"
                  ? "Khataman"
                  : "Manaqib"}
            </button>
          ))}
        </div>
      </section>

      {contentsQuery.isLoading ? (
        <MushafSkeletonList count={2} label="Memuat amaliah resmi PP Suryalaya..." />
      ) : contentsQuery.isError && items.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-5 text-center text-sm text-danger">
          <p>Gagal memuat amaliah resmi PP Suryalaya dari server.</p>
          <button
            type="button"
            onClick={() => {
              void categoriesQuery.refetch();
              void contentsQuery.refetch();
            }}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-xs text-gold">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              Belum ada bacaan terverifikasi PP_SURYALAYA yang diterbitkan untuk siklus ini.
              Pengelola wajib menginput naskah resmi langsung dari kitab Pondok Pesantren
              Suryalaya melalui Panel Admin.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="tadzkira-press min-h-[44px] shrink-0 rounded-full border border-gold/50 bg-surface px-3.5 text-xs font-semibold text-gold"
          >
            Isi di Admin
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isSelected = activeItem?.id === item.id;
            return (
              <MushafCard
                key={item.id}
                title={`${item.stepOrder}. ${item.title}`}
                subtitle={`Target bacaan: ${item.defaultRepeatCount}x`}
                arabicContent={item.textArabic}
                latinText={item.transliterationId}
                translationText={item.translationId}
                readerScale={readerScale}
                copyPayload={`${item.title}\n${item.textArabic}\n${item.translationId}`}
                footerExtra={
                  <button
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    aria-pressed={isSelected}
                    className={`tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${
                      isSelected
                        ? "border-accent bg-accent-soft text-accent-ink"
                        : "border-border bg-surface text-text hover:border-accent"
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isSelected ? "Aktif di Tasbih" : "Hitung di Tasbih"}</span>
                  </button>
                }
              />
            );
          })}
        </div>
      )}

      {/* Interactive Circular Tasbih Counter */}
      <section
        aria-label="Penghitung Tasbih Digital"
        className="flex flex-col items-center rounded-2xl border border-border bg-surface p-6 text-center"
      >
        <p className="text-sm font-bold text-text">Tasbih Digital</p>
        <p className="mt-1 text-xs text-muted">
          {activeItem
            ? `Ketuk lingkaran untuk menghitung: ${activeItem.title}`
            : "Ketuk lingkaran di bawah untuk menghitung dzikir harian Anda"}
        </p>

        {!activeItem && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {STANDALONE_TARGETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setStandaloneTarget(preset)}
                aria-pressed={standaloneTarget === preset}
                className={`tadzkira-press min-h-[44px] rounded-full border px-3.5 font-mono text-xs font-semibold ${
                  standaloneTarget === preset
                    ? "border-accent bg-accent-soft text-accent-ink"
                    : "border-border bg-surface-muted text-muted hover:text-text"
                }`}
              >
                {preset}x
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onUpdateTasbihCount(counterKey, currentCount + 1)}
          aria-label={`Tambah hitungan tasbih, saat ini ${currentCount} dari ${targetCount}`}
          className="tadzkira-press relative mt-5 flex h-44 w-44 flex-col items-center justify-center rounded-full bg-accent-soft text-accent-ink shadow-xs"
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
              stroke={cycleComplete ? "var(--hero-bar)" : "var(--accent)"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={339.292}
              strokeDashoffset={339.292 * (1 - strokeRatio)}
            />
          </svg>
          <span className="relative font-mono text-3xl font-bold tabular-nums text-text">
            {currentCount} / {targetCount}
          </span>
          <span className="relative mt-1 text-xs font-semibold text-accent-ink">
            {cycleComplete ? `Selesai ${completedRounds} Putaran` : "Ketuk Dzikir"}
          </span>
        </button>

        {completedRounds > 0 && !cycleComplete && (
          <p role="status" className="mt-2.5 text-xs font-semibold text-gold tabular-nums">
            {completedRounds} putaran {targetCount}x telah tercapai
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateTasbihCount(counterKey, Math.max(0, currentCount - 1))}
            disabled={currentCount === 0}
            aria-label="Kurangi satu hitungan tasbih"
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent disabled:opacity-50"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>-1</span>
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmId(counterKey)}
            disabled={currentCount === 0}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-muted hover:text-danger disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Hitungan</span>
          </button>
        </div>
      </section>

      <ModalDialog
        open={Boolean(resetConfirmId)}
        onClose={() => setResetConfirmId(null)}
        role="alertdialog"
        titleId="tasbih-reset-title"
        describedById="tasbih-reset-desc"
        maxWidthClass="max-w-sm"
      >
        <h3 id="tasbih-reset-title" className="text-base font-bold text-text">
          Reset hitungan Tasbih?
        </h3>
        <p id="tasbih-reset-desc" className="mt-1.5 text-sm text-muted">
          Hitungan dzikir saat ini ({currentCount}) akan dikembalikan ke 0.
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
              if (resetConfirmId) {
                onUpdateTasbihCount(resetConfirmId, 0);
              }
              setResetConfirmId(null);
            }}
            className="tadzkira-press min-h-[44px] rounded-xl bg-danger px-4 text-xs font-semibold text-danger-contrast"
          >
            Reset
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
