import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

export interface MushafCardProps {
  title?: string;
  subtitle?: string;
  arabicContent: ReactNode;
  latinText?: string;
  translationText: string;
  copyPayload?: string;
  readerScale?: number;
  headerRight?: ReactNode;
  footerExtra?: ReactNode;
}

/**
 * Calm manuscript-inspired Arabic reading card using Kemenag RI LPMQ Isep Misbah typography.
 */
export function MushafCard({
  title,
  subtitle,
  arabicContent,
  latinText,
  translationText,
  copyPayload,
  readerScale = 1,
  headerRight,
  footerExtra,
}: MushafCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!copyPayload || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(copyPayload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article className="rounded-2xl border border-border bg-surface-elevated p-4 sm:p-5">
      {(title || subtitle || headerRight) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="text-base font-semibold text-text">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {headerRight}
        </header>
      )}

      <div
        dir="rtl"
        lang="ar"
        style={{ fontSize: `${Math.round(24 * readerScale)}px` }}
        className="tadzkira-mushaf-text rounded-xl border border-border bg-gold-soft/45 px-4 py-3 text-right text-text dark:bg-gold-soft/55"
      >
        {arabicContent}
      </div>

      {latinText && (
        <p
          style={{ fontSize: `${Math.round(13 * Math.max(0.92, readerScale * 0.95))}px` }}
          className="mt-3 italic leading-relaxed text-muted"
        >
          {latinText}
        </p>
      )}

      <p
        style={{ fontSize: `${Math.round(14 * Math.max(0.95, readerScale * 0.95))}px` }}
        className="mt-2.5 leading-relaxed text-text"
      >
        {translationText}
      </p>

      {(copyPayload || footerExtra) && (
        <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div>{footerExtra}</div>
          {copyPayload && (
            <button
              type="button"
              onClick={handleCopy}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-text hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </button>
          )}
        </footer>
      )}
    </article>
  );
}
