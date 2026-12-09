import { ShieldCheck } from "lucide-react";

export interface SuryalayaBadgeProps {
  citation?: string;
}

/**
 * Official Pondok Pesantren Suryalaya attribution badge enforced across TQN & Abah Anom screens.
 */
export function SuryalayaBadge({
  citation = "Rujukan Resmi Pondok Pesantren Suryalaya",
}: SuryalayaBadgeProps) {
  return (
    <div
      role="status"
      className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold"
    >
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{citation}</span>
    </div>
  );
}
