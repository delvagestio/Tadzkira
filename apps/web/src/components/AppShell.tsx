import {
  BookOpenText,
  Clock3,
  HeartHandshake,
  ListChecks,
  MoonStar,
  Settings,
  Shield,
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
    <div className="min-h-dvh bg-bg pb-24 text-text md:pb-10">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <TadzkiraLogo className="h-9 w-9" />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-text">Tadzkira</h1>
              <p className="truncate text-xs text-muted">{locationLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Ubah tema tampilan (saat ini: ${theme})`}
              title={`Tema: ${theme}`}
              className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border bg-surface text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
            >
              {theme === "dark" ? (
                <MoonStar className="h-4 w-4" aria-hidden="true" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span className="text-xs font-semibold">Auto</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onTabChange("admin")}
              aria-label="Panel Admin Konten"
              title="Panel Admin"
              className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border bg-surface text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onTabChange("settings")}
              aria-label="Pengaturan Lokasi & Audio"
              title="Pengaturan"
              className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border focus-visible:outline-2 focus-visible:outline-accent ${
                activeTab === "settings"
                  ? "border-accent bg-accent-soft text-accent"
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
                className={`tadzkira-press inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-accent ${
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

      <main className="mx-auto max-w-3xl px-4 py-4">{children}</main>

      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`tadzkira-press flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-accent ${
                  active ? "text-accent" : "text-muted hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
