import { describe, expect, it, vi } from "vitest";
import { createDefaultSettings } from "../../shared/constants";
import {
  validateCustomAudioFile,
  validateHttpsAudioUrl,
} from "../audioStorage";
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

  it("menyinkronkan jadwal online MyQuran (data Kemenag RI) dan memakai cache saat posisi tidak bergeser > 5 km", async () => {
    const jakarta = createDefaultSettings();
    const date = new Date(2026, 11, 10);
    const fetchImpl = mockKemenagFetch();

    const first = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
      fetchImpl,
    });
    expect(first.source).toBe("KEMENAG_ONLINE");
    expect(first.times).toEqual(KEMENAG_TIMES);
    expect(first.kemenagCityId).toBe("1301");

    const minorShift = {
      ...jakarta,
      location: {
        ...jakarta.location,
        latitude: jakarta.location.latitude + 0.005,
        longitude: jakarta.location.longitude + 0.005,
      },
    };
    const cached = await getOrComputeDailySchedule(minorShift, { date, fetchImpl });
    expect(cached.fetchedAt).toBe(first.fetchedAt);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    const bekasi = {
      ...jakarta,
      location: buildLocationPreference(-6.2383, 106.9756),
    };
    const recalculated = await getOrComputeDailySchedule(bekasi, { date, fetchImpl });
    expect(recalculated.source).toBe("KEMENAG_ONLINE");
    expect(recalculated.locationLabel).toContain("Bekasi");
    expect(recalculated.latitude).toBe(-6.2383);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("fetchKemenagOnlineSchedule menolak respons tidak lengkap", async () => {
    const incomplete = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ status: true, data: { jadwal: { subuh: "04:08" } } }),
          { status: 200 }
        )
    ) as unknown as typeof fetch;
    await expect(
      fetchKemenagOnlineSchedule(createDefaultSettings(), new Date(2026, 11, 8), incomplete)
    ).rejects.toThrow();
  });

  it.each([
    { label: "HTTP 429 rate limit", make: () => new Response("Too Many Requests", { status: 429 }) },
    { label: "HTTP 500", make: () => new Response("error", { status: 500 }) },
    { label: "badan bukan JSON", make: () => new Response("<html>bukan json</html>", { status: 200 }) },
    {
      label: "status false",
      make: () => new Response(JSON.stringify({ status: false }), { status: 200 }),
    },
    {
      label: "format jam tidak valid",
      make: () =>
        new Response(
          JSON.stringify({
            status: true,
            data: { jadwal: { ...KEMENAG_TIMES, subuh: "4:08" } },
          }),
          { status: 200 }
        ),
    },
  ])("fetchKemenagOnlineSchedule menolak respons rusak: $label", async ({ make }) => {
    const fetchImpl = vi.fn(async () => make()) as unknown as typeof fetch;
    await expect(
      fetchKemenagOnlineSchedule(createDefaultSettings(), new Date(2026, 11, 8), fetchImpl)
    ).rejects.toThrow();
  });

  it("jatuh ke cadangan offline Kemenag RI saat sinkron online gagal dan belum ada cache online", async () => {
    const jakarta = createDefaultSettings();
    const date = new Date(2026, 11, 11);
    const schedule = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
      fetchImpl: mockFailingFetch(),
    });
    expect(schedule.source).toBe("OFFLINE_ADHAN");
    expect(schedule.syncError).toBeTruthy();
  });

  it("mempertahankan cache online hari yang sama saat sinkron paksa gagal offline", async () => {
    const jakarta = createDefaultSettings();
    const date = new Date(2026, 11, 12);
    const online = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
      fetchImpl: mockKemenagFetch(),
    });
    const kept = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
      fetchImpl: mockFailingFetch(),
    });
    expect(kept.source).toBe("KEMENAG_ONLINE");
    expect(kept.fetchedAt).toBe(online.fetchedAt);
  });

  it("mencoba sinkron online lagi saat cache sebelumnya hanya cadangan offline", async () => {
    const jakarta = createDefaultSettings();
    const date = new Date(2026, 11, 13);
    const offline = await getOrComputeDailySchedule(jakarta, {
      date,
      forceRefresh: true,
      fetchImpl: mockFailingFetch(),
    });
    expect(offline.source).toBe("OFFLINE_ADHAN");
    const online = await getOrComputeDailySchedule(jakarta, {
      date,
      fetchImpl: mockKemenagFetch(),
    });
    expect(online.source).toBe("KEMENAG_ONLINE");
  });

  it("memakai kalkulasi offline tanpa memanggil API untuk lokasi di luar Indonesia", async () => {
    const tokyo = {
      ...createDefaultSettings(),
      location: buildLocationPreference(35.6762, 139.6503),
    };
    const fetchImpl = mockKemenagFetch();
    const schedule = await getOrComputeDailySchedule(tokyo, {
      date: new Date(2026, 11, 14),
      forceRefresh: true,
      fetchImpl,
    });
    expect(schedule.source).toBe("OFFLINE_ADHAN");
    expect(fetchImpl).not.toHaveBeenCalled();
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
