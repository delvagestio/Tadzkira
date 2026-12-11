import { describe, expect, it } from "vitest";
import { createDefaultPreferences } from "../constants";
import {
  NATIVE_NOTIFICATION_CHANNELS,
  buildMultiDayNativeReminderPlan,
  buildNativeReminderPlan,
  getRuntimePlatform,
} from "../nativeBridge";
import { calculateOfflinePrayerSchedule } from "../prayerSchedule";

describe("Capacitor Android native reminder bridge", () => {
  it("reports web runtime under non-native test environments", () => {
    expect(getRuntimePlatform()).toBe("web");
  });

  it("enforces deterministic Tarhiim rules (Subuh 10m locked, Isya OFF) and mute flags", () => {
    const prefs = createDefaultPreferences();
    prefs.muteMap.ashar = true;
    const schedule = calculateOfflinePrayerSchedule(prefs, new Date(2026, 11, 10, 0, 5, 0));

    const earlyMorningMs = new Date(2026, 11, 10, 0, 5, 0).getTime();
    const plan = buildNativeReminderPlan(schedule, prefs, earlyMorningMs);

    const subuhTarhiim = plan.find((p) => p.prayer === "subuh" && p.kind === "tarhiim");
    const subuhAdzan = plan.find((p) => p.prayer === "subuh" && p.kind === "adzan");
    const isyaTarhiim = plan.find((p) => p.prayer === "isya" && p.kind === "tarhiim");
    const asharEntries = plan.filter((p) => p.prayer === "ashar");

    expect(subuhTarhiim).toBeDefined();
    expect(subuhTarhiim?.channelId).toBe(NATIVE_NOTIFICATION_CHANNELS.tarhiim);
    expect(subuhTarhiim?.sound).toBe("tarhiim.wav");

    expect(subuhAdzan).toBeDefined();
    expect(subuhAdzan?.channelId).toBe(NATIVE_NOTIFICATION_CHANNELS.adzan_subuh);
    expect(subuhAdzan?.sound).toBe("adzan_subuh.wav");
    expect(subuhAdzan!.at.getTime() - subuhTarhiim!.at.getTime()).toBe(10 * 60 * 1000);

    expect(isyaTarhiim).toBeUndefined();
    expect(asharEntries).toHaveLength(0);

    for (const item of plan) {
      expect(item.body).not.toContain("—");
    }
  });

  it("schedules 7 days ahead with unique notification IDs and dedicated audio channels", () => {
    const prefs = createDefaultPreferences();
    const startDate = new Date(2026, 11, 10, 0, 5, 0);
    const todaySchedule = calculateOfflinePrayerSchedule(prefs, startDate);

    const plan = buildMultiDayNativeReminderPlan(todaySchedule, prefs, 7, startDate.getTime());
    const uniqueIds = new Set(plan.map((item) => item.id));
    const uniqueDates = new Set(plan.map((item) => item.dateKey));

    // 5 adzan + 4 tarhiim (Subuh, Dzuhur, Ashar, Maghrib) = 9 items per day * 7 days = 63
    expect(plan).toHaveLength(63);
    expect(uniqueIds.size).toBe(63);
    expect(uniqueDates.size).toBe(7);

    const dzuhurAdzan = plan.find((p) => p.prayer === "dzuhur" && p.kind === "adzan");
    expect(dzuhurAdzan?.channelId).toBe(NATIVE_NOTIFICATION_CHANNELS.adzan_regular);
    expect(dzuhurAdzan?.sound).toBe("adzan_regular.wav");
  });
});
