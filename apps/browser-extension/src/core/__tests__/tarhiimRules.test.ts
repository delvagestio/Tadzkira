import { describe, expect, it } from "vitest";
import { createDefaultSettings } from "../../shared/constants";
import type { DailyPrayerSchedule, UserSettings } from "../../shared/types";
import {
  buildDailyAlarmPlan,
  getFollowUpAudioSlot,
  normalizeSettings,
  normalizeTarhiimRules,
  parseDateKeyAndTimeMs,
} from "../tarhiimRules";

describe("tarhiimRules", () => {
  it("selalu mengunci Subuh 10 menit dan Isya nonaktif meski input mencoba mengubahnya", () => {
    const normalized = normalizeTarhiimRules({
      subuh: { enabled: false, minutesBefore: 3, locked: false },
      dzuhur: { enabled: true, minutesBefore: 2, locked: false },
      ashar: { enabled: true, minutesBefore: 14, locked: false },
      maghrib: { enabled: false, minutesBefore: 8, locked: false },
      isya: { enabled: true, minutesBefore: 10, locked: false },
    });

    expect(normalized.subuh).toEqual({
      enabled: true,
      minutesBefore: 10,
      locked: true,
    });
    expect(normalized.dzuhur).toEqual({
      enabled: true,
      minutesBefore: 5,
      locked: false,
    });
    expect(normalized.ashar).toEqual({
      enabled: true,
      minutesBefore: 10,
      locked: false,
    });
    expect(normalized.maghrib).toEqual({
      enabled: false,
      minutesBefore: 8,
      locked: false,
    });
    expect(normalized.isya).toEqual({
      enabled: false,
      minutesBefore: 0,
      locked: true,
    });
  });

  it("menyusun rencana alarm harian sesuai aturan Tarhiim, Adzan Subuh khusus, dan mute", () => {
    const settings = createDefaultSettings();
    settings.tarhiimRules.dzuhur = { enabled: true, minutesBefore: 6, locked: false };
    settings.tarhiimRules.ashar = { enabled: false, minutesBefore: 8, locked: false };
    settings.muteMap.maghrib = true;

    const schedule: DailyPrayerSchedule = {
      dateKey: "2026-12-08",
      locationLabel: "Sekitar Kota Jakarta Pusat",
      latitude: -6.2088,
      longitude: 106.8456,
      hijriDate: "28 Jumadil Akhir 1448 H",
      source: "OFFLINE_ADHAN",
      times: {
        subuh: "04:20",
        dzuhur: "11:50",
        ashar: "15:10",
        maghrib: "18:00",
        isya: "19:15",
      },
      fetchedAt: "2026-12-08T00:00:00.000Z",
    };

    const startOfDayMs = parseDateKeyAndTimeMs("2026-12-08", "00:01");
    const plan = buildDailyAlarmPlan(schedule, settings, startOfDayMs);

    expect(
      plan.map((item) => ({
        prayer: item.prayer,
        kind: item.kind,
        slot: item.slot,
      }))
    ).toEqual([
      { prayer: "subuh", kind: "tarhiim", slot: "tarhiim" },
      { prayer: "subuh", kind: "adzan", slot: "adzan_subuh" },
      { prayer: "dzuhur", kind: "tarhiim", slot: "tarhiim" },
      { prayer: "dzuhur", kind: "adzan", slot: "adzan_regular" },
      { prayer: "ashar", kind: "adzan", slot: "adzan_regular" },
      // Maghrib di-mute sehingga tidak dijadwalkan; Isya tanpa Tarhiim
      { prayer: "isya", kind: "adzan", slot: "adzan_regular" },
    ]);

    const subuhTarhiim = plan.find(
      (x) => x.prayer === "subuh" && x.kind === "tarhiim"
    );
    const subuhAdzan = plan.find((x) => x.prayer === "subuh" && x.kind === "adzan");
    expect(subuhAdzan!.triggerAtMs - subuhTarhiim!.triggerAtMs).toBe(10 * 60_000);

    const dzuhurTarhiim = plan.find(
      (x) => x.prayer === "dzuhur" && x.kind === "tarhiim"
    );
    const dzuhurAdzan = plan.find((x) => x.prayer === "dzuhur" && x.kind === "adzan");
    expect(dzuhurAdzan!.triggerAtMs - dzuhurTarhiim!.triggerAtMs).toBe(6 * 60_000);
  });

  it("melewati alarm yang waktunya sudah lewat di hari berjalan", () => {
    const settings = createDefaultSettings();
    const schedule: DailyPrayerSchedule = {
      dateKey: "2026-12-08",
      locationLabel: "Sekitar Kota Jakarta Pusat",
      latitude: -6.2088,
      longitude: 106.8456,
      hijriDate: "28 Jumadil Akhir 1448 H",
      source: "OFFLINE_ADHAN",
      times: {
        subuh: "04:20",
        dzuhur: "11:50",
        ashar: "15:10",
        maghrib: "18:00",
        isya: "19:15",
      },
      fetchedAt: "2026-12-08T00:00:00.000Z",
    };

    const afternoonMs = parseDateKeyAndTimeMs("2026-12-08", "17:00");
    const plan = buildDailyAlarmPlan(schedule, settings, afternoonMs);

    expect(plan.map((item) => `${item.prayer}_${item.kind}`)).toEqual([
      "maghrib_tarhiim",
      "maghrib_adzan",
      "isya_adzan",
    ]);
  });

  it.each([
    { completed: "adzan_subuh", expected: "doa_adzan" },
    { completed: "adzan_regular", expected: "doa_adzan" },
    { completed: "tarhiim", expected: null },
    { completed: "doa_adzan", expected: null },
  ] as const)(
    "getFollowUpAudioSlot($completed) -> $expected",
    ({ completed, expected }) => {
      expect(getFollowUpAudioSlot(completed)).toBe(expected);
    }
  );

  it("normalizeSettings melengkapi slot doa_adzan pada pengaturan lama", () => {
    const partial = createDefaultSettings();
    const legacyAudioPrefs = {
      tarhiim: partial.audioPrefs.tarhiim,
      adzan_regular: partial.audioPrefs.adzan_regular,
      adzan_subuh: partial.audioPrefs.adzan_subuh,
    };
    const normalized = normalizeSettings({
      ...partial,
      audioPrefs: legacyAudioPrefs as unknown as typeof partial.audioPrefs,
    });

    expect(normalized.audioPrefs.doa_adzan).toEqual({
      sourceType: "bundled",
      streamUrl: "",
    });
  });

  it("normalizeSettings memigrasikan pengaturan lama berisi cityId dan offsetMinutes dengan aman", () => {
    const legacy = {
      id: "default",
      location: {
        cityId: "1219",
        cityName: "KOTA BANDUNG",
        latitude: -6.9175,
        longitude: 107.6191,
      },
      offsetMinutes: { subuh: 5, dzuhur: -2, ashar: 0, maghrib: 1, isya: 0 },
    } as unknown as Partial<UserSettings>;

    const normalized = normalizeSettings(legacy);
    expect(normalized.location.displayLabel).toContain("Bandung");
    expect(normalized.location.latitude).toBe(-6.9175);
    expect(normalized.location.longitude).toBe(107.6191);
    expect("offsetMinutes" in normalized).toBe(false);
    expect("cityId" in normalized.location).toBe(false);
  });
});
