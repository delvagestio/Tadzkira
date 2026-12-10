import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import {
  KEMENAG_API_BASE_URL,
  PRAYER_ORDER,
  SCHEDULE_SYNC_TIMEOUT_MS,
} from "./constants";
import { hasLocationShifted } from "./location";
import type { DailyPrayerSchedule, PrayerTimesMap, UserPreferences } from "./types";
import { getCachedSchedule, saveCachedSchedule } from "./webDb";

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatHijriDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("id-ID-u-ca-islamic", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }
}

const WIT_PROVINCE_PREFIXES = new Set(["31", "32", "33", "34"]);
const WITA_PROVINCE_PREFIXES = new Set([
  "17",
  "18",
  "19",
  "21",
  "23",
  "24",
  "25",
  "26",
  "27",
  "28",
  "29",
  "30",
]);

export function resolveIndonesianTimeZone(kemenagCityId?: string): string | undefined {
  if (!kemenagCityId || kemenagCityId.length < 2) {
    return undefined;
  }
  const prefix = kemenagCityId.slice(0, 2);
  if (WIT_PROVINCE_PREFIXES.has(prefix)) {
    return "Asia/Jayapura";
  }
  if (WITA_PROVINCE_PREFIXES.has(prefix)) {
    return "Asia/Makassar";
  }
  return "Asia/Jakarta";
}

function formatClockHHmm(date: Date, timeZone?: string): string {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone,
      }).formatToParts(date);
      const rawHour = parts.find((part) => part.type === "hour")?.value;
      const rawMinute = parts.find((part) => part.type === "minute")?.value;
      if (rawHour && rawMinute) {
        const hh = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
        const mm = rawMinute.padStart(2, "0");
        return `${hh}:${mm}`;
      }
    } catch {
      // Fall back to device local clock below if Intl timezone is unsupported.
    }
  }
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function calculateOfflinePrayerSchedule(
  prefs: UserPreferences,
  date: Date = new Date()
): DailyPrayerSchedule {
  const coordinates = new Coordinates(prefs.location.latitude, prefs.location.longitude);
  const params = CalculationMethod.Singapore();
  params.madhab = Madhab.Shafi;
  params.adjustments.fajr = 2;
  params.adjustments.dhuhr = 2;
  params.adjustments.asr = 2;
  params.adjustments.maghrib = 2;
  params.adjustments.isha = 2;

  const times = new PrayerTimes(coordinates, date, params);
  const timeZone = resolveIndonesianTimeZone(prefs.location.kemenagCityId);
  const prayerTimes: PrayerTimesMap = {
    subuh: formatClockHHmm(times.fajr, timeZone),
    dzuhur: formatClockHHmm(times.dhuhr, timeZone),
    ashar: formatClockHHmm(times.asr, timeZone),
    maghrib: formatClockHHmm(times.maghrib, timeZone),
    isya: formatClockHHmm(times.isha, timeZone),
  };

  return {
    dateKey: formatDateKey(date),
    locationLabel: prefs.location.displayLabel,
    latitude: prefs.location.latitude,
    longitude: prefs.location.longitude,
    hijriDate: formatHijriDate(date),
    source: "OFFLINE_ADHAN",
    kemenagCityId: prefs.location.kemenagCityId,
    times: prayerTimes,
    fetchedAt: new Date().toISOString(),
  };
}

interface KemenagScheduleResponse {
  status?: boolean;
  data?: {
    jadwal?: Partial<Record<keyof PrayerTimesMap, string>>;
  };
}

const CLOCK_PATTERN = /^\d{2}:\d{2}$/;

export async function fetchKemenagOnlineSchedule(
  prefs: UserPreferences,
  date: Date = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<DailyPrayerSchedule> {
  const cityId = prefs.location.kemenagCityId;
  if (!cityId) {
    throw new Error("Lokasi berada di luar cakupan kota Kemenag RI.");
  }

  const dateKey = formatDateKey(date);
  const url = `${KEMENAG_API_BASE_URL}/jadwal/${encodeURIComponent(cityId)}/${dateKey}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SCHEDULE_SYNC_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = (await response.json()) as KemenagScheduleResponse;
    const jadwal = json.data?.jadwal;
    if (!json.status || !jadwal) {
      throw new Error("Respons jadwal Kemenag RI tidak lengkap.");
    }

    const times = {} as PrayerTimesMap;
    for (const prayer of PRAYER_ORDER) {
      const value = jadwal[prayer];
      if (typeof value !== "string" || !CLOCK_PATTERN.test(value)) {
        throw new Error("Respons jadwal Kemenag RI tidak lengkap.");
      }
      times[prayer] = value;
    }

    return {
      dateKey,
      locationLabel: prefs.location.displayLabel,
      latitude: prefs.location.latitude,
      longitude: prefs.location.longitude,
      hijriDate: formatHijriDate(date),
      source: "KEMENAG_ONLINE",
      kemenagCityId: cityId,
      times,
      fetchedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getOrComputeDailySchedule(
  prefs: UserPreferences,
  options?: { date?: Date; forceRefresh?: boolean; fetchImpl?: typeof fetch }
): Promise<DailyPrayerSchedule> {
  const targetDate = options?.date ?? new Date();
  const dateKey = formatDateKey(targetDate);
  const cityId = prefs.location.kemenagCityId;
  const cached = await getCachedSchedule(dateKey);

  const cacheMatchesLocation = Boolean(
    cached &&
      cached.dateKey === dateKey &&
      cached.locationLabel === prefs.location.displayLabel &&
      cached.kemenagCityId === cityId &&
      !hasLocationShifted(
        cached.latitude,
        cached.longitude,
        prefs.location.latitude,
        prefs.location.longitude
      )
  );

  if (
    !options?.forceRefresh &&
    cached &&
    cacheMatchesLocation &&
    (cached.source === "KEMENAG_ONLINE" || !cityId)
  ) {
    return cached;
  }

  if (cityId) {
    try {
      const online = await fetchKemenagOnlineSchedule(prefs, targetDate, options?.fetchImpl);
      await saveCachedSchedule(online);
      return online;
    } catch (err) {
      if (cached && cacheMatchesLocation && cached.source === "KEMENAG_ONLINE") {
        return cached;
      }
      const fallback: DailyPrayerSchedule = {
        ...calculateOfflinePrayerSchedule(prefs, targetDate),
        syncError:
          err instanceof Error
            ? err.message
            : "Gagal sinkron online dengan Kemenag RI.",
      };
      await saveCachedSchedule(fallback);
      return fallback;
    }
  }

  const offline = calculateOfflinePrayerSchedule(prefs, targetDate);
  await saveCachedSchedule(offline);
  return offline;
}
