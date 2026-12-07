import { createDefaultSettings } from "./constants";
import type { DashboardState } from "./types";

export function createInitialDashboardState(): DashboardState {
  const now = new Date();
  const dateKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  return {
    settings: createDefaultSettings(),
    schedule: {
      dateKey,
      cityId: "1301",
      cityName: "KOTA JAKARTA",
      hijriDate: "Memuat kalender Hijriah...",
      source: "OFFLINE_ADHAN",
      times: {
        subuh: "04:30",
        dzuhur: "11:55",
        ashar: "15:15",
        maghrib: "17:58",
        isya: "19:10",
      },
      fetchedAt: now.toISOString(),
    },
    alarms: [],
    playback: {
      id: "current",
      isPlaying: false,
      prayer: null,
      trackSlot: null,
      sourceType: null,
      startedAt: null,
    },
  };
}
