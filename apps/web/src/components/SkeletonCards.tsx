import { Skeleton } from "@/components/ui/skeleton";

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
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-3 h-20 w-full" />
          <Skeleton className="mt-3 h-3 w-3/4" />
          <Skeleton className="mt-2 h-3.5 w-full" />
        </div>
      ))}
    </div>
  );
}
