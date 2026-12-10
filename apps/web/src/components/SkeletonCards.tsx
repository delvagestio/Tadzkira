export interface MushafSkeletonListProps {
  count?: number;
  label?: string;
}

/**
 * Calm card-shaped skeleton placeholders matching MushafCard proportions while loading.
 */
export function MushafSkeletonList({
  count = 3,
  label = "Memuat naskah...",
}: MushafSkeletonListProps) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="rounded-2xl border border-border bg-surface-elevated p-4 sm:p-5"
        >
          <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
          <div className="mt-3 h-20 animate-pulse rounded-xl bg-surface-muted" />
          <div className="mt-3 h-3 w-3/4 animate-pulse rounded bg-surface-muted" />
          <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-surface-muted" />
        </div>
      ))}
    </div>
  );
}
