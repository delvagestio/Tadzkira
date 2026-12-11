import { AlertCircle, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export interface MushafCardProps {
  id?: string;
  title?: string;
  subtitle?: string;
  arabicContent: ReactNode;
  latinText?: string;
  translationText: string;
  copyPayload?: string;
  readerScale?: number;
  headerRight?: ReactNode;
  footerExtra?: ReactNode;
  flat?: boolean;
}

/**
 * Calm manuscript-inspired Arabic reading card using Kemenag RI LPMQ Isep Misbah typography.
 */
export function MushafCard({
  id,
  title,
  subtitle,
  arabicContent,
  latinText,
  translationText,
  copyPayload,
  readerScale = 1,
  headerRight,
  footerExtra,
  flat = false,
}: MushafCardProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (!copyPayload) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard API tidak tersedia");
      }
      await navigator.clipboard.writeText(copyPayload);
      setCopyStatus("copied");
      toast.success("Naskah disalin ke papan klip.");
    } catch {
      setCopyStatus("failed");
      toast.error("Gagal menyalin naskah di peramban ini.");
    }

    timerRef.current = window.setTimeout(() => setCopyStatus("idle"), 2000);
  }

  return (
    <article
      id={id}
      className={
        flat
          ? "space-y-2.5"
          : "rounded-2xl border border-border bg-surface-elevated p-4 sm:p-5"
      }
    >
      {(title || subtitle || headerRight) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            {title && <h3 className="text-base font-semibold text-text">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {headerRight}
        </header>
      )}

      <div
        dir="rtl"
        lang="ar"
        style={{ fontSize: `${(1.5 * readerScale).toFixed(3)}rem` }}
        className="tadzkira-mushaf-text rounded-xl border border-border bg-gold-soft/45 px-4 py-3 text-right text-text dark:bg-gold-soft/55"
      >
        {arabicContent}
      </div>

      {latinText && (
        <p
          style={{ fontSize: `${(0.8125 * Math.max(0.92, readerScale * 0.95)).toFixed(3)}rem` }}
          className="mt-3 max-w-[70ch] leading-relaxed text-muted italic"
        >
          {latinText}
        </p>
      )}

      <p
        style={{ fontSize: `${(0.875 * Math.max(0.95, readerScale * 0.95)).toFixed(3)}rem` }}
        className="mt-2.5 max-w-[70ch] leading-relaxed text-text"
      >
        {translationText}
      </p>

      {(copyPayload || footerExtra) && (
        <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div>{footerExtra}</div>
          {copyPayload && (
            <Button
              variant="outline"
              size="pill"
              onClick={handleCopy}
              aria-live="polite"
            >
              {copyStatus === "copied" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
                  <span className="text-accent-ink">Tersalin</span>
                </>
              ) : copyStatus === "failed" ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                  <span className="text-danger">Gagal</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </Button>
          )}
        </footer>
      )}
    </article>
  );
}
