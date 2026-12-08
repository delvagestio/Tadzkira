import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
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
 * Compute daily 5-time prayer schedule 100% offline using Kemenag RI / MABIMS parameters.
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
    times: prayerTimes,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Return cached schedule when valid for today and within the 5 km threshold, otherwise compute offline.
 */
export async function getOrComputeDailySchedule(
  settings: UserSettings,
  options?: { date?: Date; forceRefresh?: boolean }
): Promise<DailyPrayerSchedule> {
  const targetDate = options?.date ?? new Date();
  const dateKey = formatDateKey(targetDate);

  if (!options?.forceRefresh) {
    const cached = await getCachedPrayerSchedule();
    if (
      cached &&
      cached.dateKey === dateKey &&
      cached.source === "OFFLINE_ADHAN" &&
      cached.locationLabel === settings.location.displayLabel &&
      !hasLocationShifted(
        cached.latitude,
        cached.longitude,
        settings.location.latitude,
        settings.location.longitude
      )
    ) {
      return cached;
    }
  }

  const computed = calculateOfflinePrayerSchedule(settings, targetDate);
  await saveCachedPrayerSchedule(computed);
  return computed;
}
