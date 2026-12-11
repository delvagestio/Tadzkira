export interface ReaderScaleControlProps {
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
  labelPrefix?: string;
}

const MIN_SCALE = 0.85;
const MAX_SCALE = 1.45;

/**
 * Shared accessible reader typography scale control with percentage readout and limits.
 */
export function ReaderScaleControl({
  readerScale,
  onReaderScaleChange,
  labelPrefix = "huruf bacaan",
}: ReaderScaleControlProps) {
  const canDecrease = readerScale > MIN_SCALE + 0.01;
  const canIncrease = readerScale < MAX_SCALE - 0.01;
  const pct = Math.round(readerScale * 100);

  return (
    <div className="inline-flex shrink-0 items-center gap-1" role="group" aria-label={`Ukuran ${labelPrefix}`}>
      <button
        type="button"
        onClick={() => onReaderScaleChange(-0.1)}
        disabled={!canDecrease}
        aria-label={`Perkecil ${labelPrefix}`}
        className="tadzkira-press relative h-9 w-9 min-h-0 min-w-0 rounded-xl border border-border-strong bg-surface text-xs font-bold text-text after:absolute after:-inset-1 hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
      >
        A-
      </button>
      <span
        className="min-w-[38px] text-center font-mono text-[11px] font-semibold tabular-nums text-muted"
        aria-live="polite"
      >
        {pct}%
      </span>
      <button
        type="button"
        onClick={() => onReaderScaleChange(0.1)}
        disabled={!canIncrease}
        aria-label={`Perbesar ${labelPrefix}`}
        className="tadzkira-press relative h-9 w-9 min-h-0 min-w-0 rounded-xl border border-border-strong bg-surface text-xs font-bold text-text after:absolute after:-inset-1 hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
      >
        A+
      </button>
    </div>
  );
}
