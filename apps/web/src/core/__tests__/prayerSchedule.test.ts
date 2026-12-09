import { describe, expect, it, vi } from "vitest";
import { validateCustomAudioFile, validateHttpsAudioUrl } from "../audioEngine";
import { createDefaultPreferences } from "../constants";
import { buildLocationPreference } from "../location";
import {
  calculateOfflinePrayerSchedule,
  fetchKemenagOnlineSchedule,
  getOrComputeDailySchedule,
} from "../prayerSchedule";

const KEMENAG_TIMES = {
  subuh: "04:08",
  dzuhur: "11:48",
  ashar: "15:14",
  maghrib: "18:02",
  isya: "19:17",
};

function mockKemenagFetch(): typeof fetch {
  return vi.fn(
    async () =>
      new Response(JSON.stringify({ status: true, data: { jadwal: KEMENAG_TIMES } }), {
        status: 200,
      })
  ) as unknown as typeof fetch;
}

function mockFailingFetch(): typeof fetch {
  return vi.fn(async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
}

describe("prayerSchedule & audio validation", () => {
  it("menghitung jadwal 5 waktu offline Kemenag RI yang valid", () => {
    const jakarta = calculateOfflinePrayerSchedule(
      createDefaultPreferences(),
      new Date(2026, 11, 9)
    );
    expect(jakarta.source).toBe("OFFLINE_ADHAN");
    expect(jakarta.times.subuh < jakarta.times.dzuhur).toBe(true);
    expect(jakarta.times.dzuhur < jakarta.times.ashar).toBe(true);
    expect(jakarta.times.ashar < jakarta.times.maghrib).toBe(true);
    expect(jakarta.times.maghrib < jakarta.times.isya).toBe(true);
  });

  it("menyinkronkan jadwal online MyQuran dan memakai cadangan offline saat gagal", async () => {
    const prefs = {
      ...createDefaultPreferences(),
      location: buildLocationPreference(-6.9175, 107.6191),
    };
    const date = new Date(2026, 11, 9);
    const online = await fetchKemenagOnlineSchedule(prefs, date, mockKemenagFetch());
    expect(online.source).toBe("KEMENAG_ONLINE");
    expect(online.times).toEqual(KEMENAG_TIMES);

    const fallback = await getOrComputeDailySchedule(prefs, {
      date,
      forceRefresh: true,
      fetchImpl: mockFailingFetch(),
    });
    expect(fallback.source).toBe("OFFLINE_ADHAN");
    expect(fallback.syncError).toBe("offline");
  });

  it("memvalidasi file audio kustom <= 15 MB dan URL HTTPS", () => {
    expect(
      validateCustomAudioFile({ name: "adzan.mp3", type: "audio/mpeg", size: 1024 }).valid
    ).toBe(true);
    expect(
      validateCustomAudioFile({
        name: "besar.mp3",
        type: "audio/mpeg",
        size: 16 * 1024 * 1024,
      }).valid
    ).toBe(false);
    expect(validateHttpsAudioUrl("https://cdn.example.com/adzan.mp3").valid).toBe(true);
    expect(validateHttpsAudioUrl("http://cdn.example.com/adzan.mp3").valid).toBe(false);
  });
});
