import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        "grid items-center gap-1 rounded-2xl bg-surface-muted p-1",
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "tadzkira-press inline-flex min-h-[44px] items-center justify-center rounded-xl px-2 text-center text-xs font-semibold whitespace-nowrap text-muted transition-colors hover:text-text data-[state=active]:bg-accent data-[state=active]:text-accent-contrast data-[state=active]:shadow-xs sm:px-3",
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("mt-3 focus:outline-none", className)} {...props} />;
}
