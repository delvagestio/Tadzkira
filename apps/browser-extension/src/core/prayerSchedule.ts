import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import {
  KEMENAG_API_BASE_URL,
  PRAYER_ORDER,
  SCHEDULE_SYNC_TIMEOUT_MS,
} from "../shared/constants";
import type {
  DailyPrayerSchedule,
  PrayerTimesMap,
  UserSettings,
} from "../shared/types";
import { hasLocationShifted } from "./location";
import { getCachedPrayerSchedule, saveCachedPrayerSchedule } from "./storage";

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

function formatClockHHmm(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Compute daily 5-time prayer schedule offline using Kemenag RI / MABIMS parameters.
 * Used only as a fallback when the online MyQuran schedule source is unreachable.
 */
export function calculateOfflinePrayerSchedule(
  settings: UserSettings,
  date: Date = new Date()
): DailyPrayerSchedule {
  const coordinates = new Coordinates(
    settings.location.latitude,
    settings.location.longitude
  );
  // Standar Kemenag RI / MABIMS: Fajr 20°, Isha 18°, Mazhab Syafi'i, +2 menit ihtiyati
  const params = CalculationMethod.Singapore();
  params.madhab = Madhab.Shafi;
  params.adjustments.fajr = 2;
  params.adjustments.dhuhr = 2;
  params.adjustments.asr = 2;
  params.adjustments.maghrib = 2;
  params.adjustments.isha = 2;

  const times = new PrayerTimes(coordinates, date, params);
  const prayerTimes: PrayerTimesMap = {
    subuh: formatClockHHmm(times.fajr),
    dzuhur: formatClockHHmm(times.dhuhr),
    ashar: formatClockHHmm(times.asr),
    maghrib: formatClockHHmm(times.maghrib),
    isya: formatClockHHmm(times.isha),
  };

  return {
    dateKey: formatDateKey(date),
    locationLabel: settings.location.displayLabel,
    latitude: settings.location.latitude,
    longitude: settings.location.longitude,
    hijriDate: formatHijriDate(date),
    source: "OFFLINE_ADHAN",
    kemenagCityId: settings.location.kemenagCityId,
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

/**
 * Fetch the prayer schedule from MyQuran (data sourced from Bimas Islam Kemenag RI) for the device's nearest city.
 */
export async function fetchKemenagOnlineSchedule(
  settings: UserSettings,
  date: Date = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<DailyPrayerSchedule> {
  const cityId = settings.location.kemenagCityId;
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
      locationLabel: settings.location.displayLabel,
      latitude: settings.location.latitude,
      longitude: settings.location.longitude,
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

/**
 * Return the schedule synced online from MyQuran. Reuse today's cached online
 * schedule when valid, and fall back to offline calculation only when sync fails.
 */
export async function getOrComputeDailySchedule(
  settings: UserSettings,
  options?: { date?: Date; forceRefresh?: boolean; fetchImpl?: typeof fetch }
): Promise<DailyPrayerSchedule> {
  const targetDate = options?.date ?? new Date();
  const dateKey = formatDateKey(targetDate);
  const cityId = settings.location.kemenagCityId;
  const cached = await getCachedPrayerSchedule();

  const cacheMatchesLocation = Boolean(
    cached &&
      cached.dateKey === dateKey &&
      cached.locationLabel === settings.location.displayLabel &&
      cached.kemenagCityId === cityId &&
      !hasLocationShifted(
        cached.latitude,
        cached.longitude,
        settings.location.latitude,
        settings.location.longitude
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
      const online = await fetchKemenagOnlineSchedule(
        settings,
        targetDate,
        options?.fetchImpl
      );
      await saveCachedPrayerSchedule(online);
      return online;
    } catch (err) {
      if (cached && cacheMatchesLocation && cached.source === "KEMENAG_ONLINE") {
        return cached;
      }
      const fallback: DailyPrayerSchedule = {
        ...calculateOfflinePrayerSchedule(settings, targetDate),
        syncError:
          err instanceof Error
            ? err.message
            : "Gagal sinkron online dengan Kemenag RI.",
      };
      await saveCachedPrayerSchedule(fallback);
      return fallback;
    }
  }

  const offline = calculateOfflinePrayerSchedule(settings, targetDate);
  await saveCachedPrayerSchedule(offline);
  return offline;
}
