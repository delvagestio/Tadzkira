import { describe, expect, it } from "vitest";
import { createDefaultSettings } from "../../shared/constants";
import {
  validateCustomAudioFile,
  validateHttpsAudioUrl,
} from "../audioStorage";
import {
  calculateOfflinePrayerSchedule,
  fetchOnlinePrayerSchedule,
  getOrFetchDailySchedule,
} from "../prayerSchedule";

describe("prayerSchedule & audio validation", () => {
  it("mengambil jadwal resmi MyQuran dan menerapkan koreksi menit", async () => {
    const settings = createDefaultSettings();
    settings.offsetMinutes.subuh = 2;
    settings.offsetMinutes.isya = -3;

    const fakeFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          status: true,
          data: {
            id: "1301",
            lokasi: "KOTA JAKARTA",
            jadwal: {
              subuh: "04:15",
              dzuhur: "11:52",
              ashar: "15:14",
              maghrib: "18:01",
              isya: "19:16",
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const result = await fetchOnlinePrayerSchedule(
      settings,
      new Date(2026, 11, 9),
      fakeFetch
    );

    expect(result.source).toBe("API_MYQURAN");
    expect(result.dateKey).toBe("2026-12-09");
    expect(result.times).toEqual({
      subuh: "04:17",
      dzuhur: "11:52",
      ashar: "15:14",
      maghrib: "18:01",
      isya: "19:13",
    });
  });

  it("otomatis beralih ke kalkulator lokal Kemenag RI saat API gagal", async () => {
    const settings = createDefaultSettings();
    const failingFetch: typeof fetch = async () => {
      throw new Error("Network down");
    };

    const result = await getOrFetchDailySchedule(settings, {
      date: new Date(2026, 11, 10),
      forceRefresh: true,
      fetchImpl: failingFetch,
    });

    expect(result.source).toBe("OFFLINE_ADHAN");
    expect(result.dateKey).toBe("2026-12-10");
    expect(result.times.subuh).toMatch(/^\d{2}:\d{2}$/);
    expect(result.times.isya).toMatch(/^\d{2}:\d{2}$/);
  });

  it("kalkulator lokal menghasilkan urutan waktu sholat harian yang valid", () => {
    const settings = createDefaultSettings();
    const schedule = calculateOfflinePrayerSchedule(settings, new Date(2026, 11, 8));

    expect(schedule.times.subuh < schedule.times.dzuhur).toBe(true);
    expect(schedule.times.dzuhur < schedule.times.ashar).toBe(true);
    expect(schedule.times.ashar < schedule.times.maghrib).toBe(true);
    expect(schedule.times.maghrib < schedule.times.isya).toBe(true);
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
