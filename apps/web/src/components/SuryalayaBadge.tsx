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
    <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1.5 text-xs font-semibold leading-snug text-gold">
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">{citation}</span>
    </div>
  );
}
