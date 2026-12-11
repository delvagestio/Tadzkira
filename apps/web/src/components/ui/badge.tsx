import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-snug",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-contrast",
        soft: "border border-accent/30 bg-accent-soft text-accent-ink",
        gold: "border border-gold/40 bg-gold-soft text-gold",
        outline: "border border-border-strong bg-surface text-text",
        muted: "bg-surface-muted text-muted",
        destructive: "border border-danger/35 bg-danger-soft text-danger",
      },
    },
    defaultVariants: {
      variant: "soft",
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
