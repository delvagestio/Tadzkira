import {
  BookOpenText,
  Clock3,
  HeartHandshake,
  ListChecks,
  MoonStar,
  Settings,
  Sun,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { ThemePreference } from "../core/types";
import { TadzkiraLogo } from "./TadzkiraLogo";

export type AppTab =
  | "jadwal"
  | "quran"
  | "doa"
  | "tqn"
  | "ibadahku"
  | "settings"
  | "admin";

export interface AppShellProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: ThemePreference;
  onCycleTheme: () => void;
  locationLabel: string;
  children: ReactNode;
}

const PRIMARY_NAV: ReadonlyArray<{
  id: Exclude<AppTab, "settings" | "admin">;
  label: string;
  mobileLabel: string;
  icon: typeof Clock3;
}> = [
  { id: "jadwal", label: "Jadwal", mobileLabel: "Jadwal", icon: Clock3 },
  { id: "quran", label: "Al-Qur'an", mobileLabel: "Al-Qur'an", icon: BookOpenText },
  { id: "doa", label: "Doa & Maulid", mobileLabel: "Doa", icon: HeartHandshake },
  { id: "tqn", label: "Amaliah TQN", mobileLabel: "TQN", icon: MoonStar },
  { id: "ibadahku", label: "Ibadahku", mobileLabel: "Ibadahku", icon: ListChecks },
];

const THEME_LABELS: Record<ThemePreference, string> = {
  system: "Otomatis",
  light: "Terang",
  dark: "Gelap",
};

export function AppShell({
  activeTab,
  onTabChange,
  theme,
  onCycleTheme,
  locationLabel,
  children,
}: AppShellProps) {
  if (activeTab === "admin") {
    return <div className="min-h-dvh bg-bg text-text">{children}</div>;
  }

  return (
    <div className="safe-main-pb min-h-dvh bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-accent-contrast"
      >
        Lewati ke konten utama
      </a>

      <header className="safe-top sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <TadzkiraLogo className="h-11 w-11" />
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-bold leading-tight tracking-tight text-text">
                Tadzkira
              </h1>
              <p className="mt-0.5 truncate text-xs leading-tight text-muted">
                {locationLabel}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onCycleTheme}
              aria-label={`Ubah tema tampilan (saat ini: ${THEME_LABELS[theme]})`}
              title={`Tema: ${THEME_LABELS[theme]}`}
              className={`h-11 rounded-xl text-muted hover:text-text ${
                theme === "system" ? "px-3" : "w-11 px-0"
              }`}
            >
              {theme === "dark" ? (
                <MoonStar className="h-4 w-4" aria-hidden="true" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span className="text-xs font-semibold">Otomatis</span>
              )}
            </Button>

            <Button
              variant={activeTab === "settings" ? "soft" : "outline"}
              size="icon"
              onClick={() => onTabChange("settings")}
              aria-current={activeTab === "settings" ? "page" : undefined}
              aria-label="Pengaturan Lokasi & Audio"
              title="Pengaturan"
              className={`h-11 w-11 rounded-xl ${
                activeTab === "settings" ? "border-accent" : "text-muted hover:text-text"
              }`}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <nav
          aria-label="Navigasi utama desktop"
          className="mx-auto hidden max-w-3xl items-center gap-1 px-4 pb-2 md:flex"
        >
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <Button
                key={item.id}
                variant={active ? "default" : "ghost"}
                size="pill"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-3.5 py-3 focus:outline-none sm:px-4 sm:py-4">
        {children}
      </main>

      <nav
        aria-label="Navigasi bawah"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-1.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`tadzkira-press flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] leading-none ${
                  active
                    ? "bg-accent-soft font-semibold text-accent-ink"
                    : "font-medium text-muted hover:bg-surface-muted/60 hover:text-text"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="max-w-full truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
