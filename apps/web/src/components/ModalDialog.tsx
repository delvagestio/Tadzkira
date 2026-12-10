import { useEffect, useRef, type ReactNode } from "react";

export interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  describedById?: string;
  role?: "dialog" | "alertdialog";
  variant?: "center" | "drawer";
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Accessible overlay dialog with Escape close, backdrop dismissal, body scroll lock,
 * initial focus assignment, and focus restoration upon closing.
 */
export function ModalDialog({
  open,
  onClose,
  titleId,
  describedById,
  role = "dialog",
  variant = "center",
  maxWidthClass = "max-w-xl",
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const firstFocusable = panel.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        panel.focus();
      }
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={describedById}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className={
        variant === "drawer"
          ? "fixed inset-0 z-50 flex justify-end overscroll-contain bg-black/55 backdrop-blur-xs"
          : "fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/55 p-4 backdrop-blur-xs"
      }
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={
          variant === "drawer"
            ? "safe-top safe-bottom h-full w-full max-w-md overflow-y-auto overscroll-contain border-l border-border bg-surface p-5 shadow-xl focus:outline-none"
            : `max-h-[88dvh] w-full ${maxWidthClass} overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-5 shadow-xl focus:outline-none`
        }
      >
        {children}
      </div>
    </div>
  );
}
