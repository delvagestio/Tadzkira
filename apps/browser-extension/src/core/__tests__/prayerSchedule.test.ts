import { describe, expect, it } from "vitest";
import { createDefaultSettings } from "../../shared/constants";
import {
  validateCustomAudioFile,
  validateHttpsAudioUrl,
} from "../audioStorage";
import { buildLocationPreference } from "../location";
import {
  calculateOfflinePrayerSchedule,
  getOrComputeDailySchedule,
} from "../prayerSchedule";

describe("prayerSchedule & audio validation", () => {
  it("menghitung jadwal 5 waktu offline Kemenag RI yang valid untuk berbagai koordinat Indonesia", () => {
    const jakartaSettings = createDefaultSettings();
    const bekasiSettings = {
      ...createDefaultSettings(),
      location: buildLocationPreference(-6.2383, 106.9756),
    };
    const jayapuraSettings = {
      ...createDefaultSettings(),
      location: buildLocationPreference(-2.5916, 140.669),
    };

    const targetDate = new Date(2026, 11, 8);
    const jakarta = calculateOfflinePrayerSchedule(jakartaSettings, targetDate);
    const bekasi = calculateOfflinePrayerSchedule(bekasiSettings, targetDate);
    const jayapura = calculateOfflinePrayerSchedule(jayapuraSettings, targetDate);

    for (const schedule of [jakarta, bekasi, jayapura]) {
      expect(schedule.source).toBe("OFFLINE_ADHAN");
      expect(schedule.dateKey).toBe("2026-12-08");
      expect(schedule.times.subuh < schedule.times.dzuhur).toBe(true);
      expect(schedule.times.dzuhur < schedule.times.ashar).toBe(true);
      expect(schedule.times.ashar < schedule.times.maghrib).toBe(true);
      expect(schedule.times.maghrib < schedule.times.isya).toBe(true);
    }

    expect(bekasi.locationLabel).toContain("Bekasi");
    expect(jayapura.locationLabel).toContain("Jayapura");
  });

  it("menggunakan cache ketika posisi tidak bergeser > 5 km dan menghitung ulang saat bergeser > 5 km", async () => {
    const jakarta = createDefaultSettings();
    const date = new Date(2026, 11, 10);

    const first = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
    });

    const minorShift = {
      ...jakarta,
      location: {
        ...jakarta.location,
        latitude: jakarta.location.latitude + 0.005,
        longitude: jakarta.location.longitude + 0.005,
      },
    };
    const cached = await getOrComputeDailySchedule(minorShift, { date });
    expect(cached.fetchedAt).toBe(first.fetchedAt);

    const bekasi = {
      ...jakarta,
      location: buildLocationPreference(-6.2383, 106.9756),
    };
    const recalculated = await getOrComputeDailySchedule(bekasi, { date });
    expect(recalculated.locationLabel).toContain("Bekasi");
    expect(recalculated.latitude).toBe(-6.2383);
  });

  it.each([
    { url: "https://cdn.example.com/adzan.mp3", valid: true },
    { url: "http://cdn.example.com/adzan.mp3", valid: false },
    { url: "   ", valid: false },
    { url: "not-a-url", valid: false },
  ])("validateHttpsAudioUrl($url) -> $valid", ({ url, valid }) => {
    expect(validateHttpsAudioUrl(url).valid).toBe(valid);
  });

  it.each([
    { name: "tarhiim.mp3", type: "audio/mpeg", size: 2_000_000, valid: true },
    { name: "adzan.wav", type: "audio/wav", size: 500_000, valid: true },
    { name: "too-big.mp3", type: "audio/mpeg", size: 20 * 1024 * 1024, valid: false },
    { name: "empty.mp3", type: "audio/mpeg", size: 0, valid: false },
    { name: "script.exe", type: "application/octet-stream", size: 1024, valid: false },
  ])("validateCustomAudioFile($name) -> $valid", ({ name, type, size, valid }) => {
    expect(validateCustomAudioFile({ name, type, size }).valid).toBe(valid);
  });
});
