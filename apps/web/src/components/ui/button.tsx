import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "tadzkira-press inline-flex items-center justify-center gap-1.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-contrast hover:bg-accent-hover",
        soft: "border border-accent/45 bg-accent-soft text-accent-ink hover:bg-accent hover:text-accent-contrast",
        secondary: "border border-border-strong bg-surface-muted text-text hover:border-accent",
        outline: "border border-border-strong bg-surface text-text hover:bg-surface-muted",
        ghost: "text-muted hover:bg-surface-muted hover:text-text",
        destructive: "bg-danger text-danger-contrast hover:opacity-90",
      },
      size: {
        default: "min-h-[44px] rounded-xl px-4 text-xs",
        lg: "min-h-[44px] rounded-xl px-5 text-sm",
        pill: "min-h-[44px] rounded-full px-4 text-xs",
        sm: "min-h-[44px] rounded-full px-3 text-xs",
        icon: "min-h-[44px] min-w-[44px] rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
