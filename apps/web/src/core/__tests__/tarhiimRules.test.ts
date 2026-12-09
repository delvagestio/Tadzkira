import { describe, expect, it } from "vitest";
import { createDefaultPreferences } from "../constants";
import {
  buildDailyAlarmPlan,
  getAdzanSlotForPrayer,
  getFollowUpAudioSlot,
  normalizePreferences,
  normalizeTarhiimRules,
} from "../tarhiimRules";
import type { DailyPrayerSchedule } from "../types";

describe("tarhiimRules", () => {
  it("selalu mengunci Subuh 10 menit dan Isya nonaktif meski input mencoba mengubahnya", () => {
    const normalized = normalizeTarhiimRules({
      subuh: { enabled: false, minutesBefore: 3, locked: false },
      dzuhur: { enabled: true, minutesBefore: 2, locked: false },
      ashar: { enabled: true, minutesBefore: 14, locked: false },
      maghrib: { enabled: false, minutesBefore: 8, locked: false },
      isya: { enabled: true, minutesBefore: 10, locked: false },
    });

    expect(normalized.subuh).toEqual({ enabled: true, minutesBefore: 10, locked: true });
    expect(normalized.dzuhur).toEqual({ enabled: true, minutesBefore: 5, locked: false });
    expect(normalized.ashar).toEqual({ enabled: true, minutesBefore: 10, locked: false });
    expect(normalized.maghrib).toEqual({ enabled: false, minutesBefore: 8, locked: false });
    expect(normalized.isya).toEqual({ enabled: false, minutesBefore: 0, locked: true });
  });

  it("menyusun rencana alarm harian sesuai aturan Tarhiim, Adzan Subuh khusus, dan mute", () => {
    const prefs = createDefaultPreferences();
    prefs.tarhiimRules.dzuhur = { enabled: true, minutesBefore: 6, locked: false };
    prefs.tarhiimRules.ashar = { enabled: false, minutesBefore: 8, locked: false };
    prefs.muteMap.maghrib = true;

    const schedule: DailyPrayerSchedule = {
      dateKey: "2026-12-09",
      locationLabel: "Sekitar Kota Jakarta Pusat",
      latitude: -6.2088,
      longitude: 106.8456,
      hijriDate: "29 Jumadil Akhir 1448 H",
      source: "KEMENAG_ONLINE",
      kemenagCityId: "1301",
      times: {
        subuh: "04:08",
        dzuhur: "11:48",
        ashar: "15:14",
        maghrib: "18:02",
        isya: "19:17",
      },
      fetchedAt: "2026-12-09T00:00:00.000Z",
    };

    const startOfDayMs = new Date(2026, 11, 9, 0, 0, 0).getTime();
    const plan = buildDailyAlarmPlan(schedule, prefs, startOfDayMs);

    expect(plan.some((a) => a.prayer === "subuh" && a.kind === "tarhiim")).toBe(true);
    expect(getAdzanSlotForPrayer("subuh")).toBe("adzan_subuh");
    expect(getAdzanSlotForPrayer("dzuhur")).toBe("adzan_regular");
    expect(getFollowUpAudioSlot("adzan_subuh")).toBe("doa_adzan");
    expect(getFollowUpAudioSlot("tarhiim")).toBeNull();
    expect(plan.some((a) => a.prayer === "maghrib")).toBe(false);
    expect(plan.some((a) => a.prayer === "isya" && a.kind === "tarhiim")).toBe(false);
    expect(normalizePreferences({ volume: 5 }).volume).toBe(1);
  });
});
