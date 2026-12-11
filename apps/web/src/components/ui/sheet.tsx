import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentPropsWithoutRef, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export function SheetContent({
  side = "bottom",
  className,
  children,
  closeLabel = "Tutup panel",
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  side?: "bottom" | "right";
  closeLabel?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
      <DialogPrimitive.Content
        className={cn(
          side === "bottom"
            ? "safe-bottom fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-t border-x border-border bg-surface p-5 shadow-2xl focus:outline-none"
            : "safe-top safe-bottom fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-md flex-col overflow-y-auto overscroll-contain border-l border-border bg-surface p-5 shadow-2xl focus:outline-none",
          className
        )}
        {...props}
      >
        {side === "bottom" && (
          <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />
        )}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="tadzkira-press absolute right-3.5 top-3.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </DialogPrimitive.Close>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function SheetHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <header className={cn("shrink-0 border-b border-border pb-3 pr-12", className)} {...props} />;
}

export function SheetTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title className={cn("text-base font-bold text-text", className)} {...props} />
  );
}

export function SheetDescription({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("mt-0.5 text-xs text-muted", className)}
      {...props}
    />
  );
}
