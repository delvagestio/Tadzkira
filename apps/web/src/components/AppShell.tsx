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
  icon: typeof Clock3;
}> = [
  { id: "jadwal", label: "Jadwal", icon: Clock3 },
  { id: "quran", label: "Al-Qur'an", icon: BookOpenText },
  { id: "doa", label: "Doa & Maulid", icon: HeartHandshake },
  { id: "tqn", label: "Amaliah TQN", icon: MoonStar },
  { id: "ibadahku", label: "Ibadahku", icon: ListChecks },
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
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <TadzkiraLogo className="h-9 w-9" />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-text">Tadzkira</h1>
              <p className="truncate text-xs text-muted">{locationLabel}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Ubah tema tampilan (saat ini: ${THEME_LABELS[theme]})`}
              title={`Tema: ${THEME_LABELS[theme]}`}
              className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border border-border bg-surface px-2.5 text-muted hover:bg-surface-muted hover:text-text"
            >
              {theme === "dark" ? (
                <MoonStar className="h-4 w-4" aria-hidden="true" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span className="text-xs font-semibold">Otomatis</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onTabChange("settings")}
              aria-current={activeTab === "settings" ? "page" : undefined}
              aria-label="Pengaturan Lokasi & Audio"
              title="Pengaturan"
              className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border ${
                activeTab === "settings"
                  ? "border-accent bg-accent-soft text-accent-ink"
                  : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-text"
              }`}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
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
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`tadzkira-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-xs font-semibold ${
                  active
                    ? "bg-accent text-accent-contrast"
                    : "text-muted hover:bg-surface-muted hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-4 focus:outline-none">
        {children}
      </main>

      <nav
        aria-label="Navigasi bawah"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-0.5 px-1.5 py-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`tadzkira-press flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold ${
                  active
                    ? "bg-accent-soft text-accent-ink"
                    : "text-muted hover:bg-surface-muted/60 hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
