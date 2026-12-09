import { describe, expect, it } from "vitest";
import { createDefaultPreferences } from "../constants";
import { buildNativeReminderPlan, getRuntimePlatform } from "../nativeBridge";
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
    expect(subuhAdzan).toBeDefined();
    expect(subuhAdzan!.at.getTime() - subuhTarhiim!.at.getTime()).toBe(10 * 60 * 1000);
    expect(isyaTarhiim).toBeUndefined();
    expect(asharEntries).toHaveLength(0);
  });
});
