import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import { PRAYER_ORDER, PRESET_INDONESIA_CITIES } from "../shared/constants";
import type {
  CitySearchResult,
  DailyPrayerSchedule,
  PrayerTimesMap,
  UserSettings,
} from "../shared/types";
import { getCachedPrayerSchedule, saveCachedPrayerSchedule } from "./storage";
import { applyMinuteOffset } from "./tarhiimRules";

const MYQURAN_BASE_URL = "https://api.myquran.com/v2/sholat";
const API_TIMEOUT_MS = 6000;

interface MyQuranScheduleResponse {
  status?: boolean;
  data?: {
    id?: string;
    lokasi?: string;
    jadwal?: {
      subuh?: string;
      dzuhur?: string;
      ashar?: string;
      maghrib?: string;
      isya?: string;
      date?: string;
    };
  };
}

interface MyQuranCityResponse {
  status?: boolean;
  data?: Array<{
    id?: string;
    lokasi?: string;
  }>;
}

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

export function applySettingsOffsets(
  baseTimes: PrayerTimesMap,
  settings: UserSettings
): PrayerTimesMap {
  const adjusted = { ...baseTimes };
  for (const prayer of PRAYER_ORDER) {
    adjusted[prayer] = applyMinuteOffset(baseTimes[prayer], settings.offsetMinutes[prayer]);
  }
  return adjusted;
}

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
  const rawTimes: PrayerTimesMap = {
    subuh: formatClockHHmm(times.fajr),
    dzuhur: formatClockHHmm(times.dhuhr),
    ashar: formatClockHHmm(times.asr),
    maghrib: formatClockHHmm(times.maghrib),
    isya: formatClockHHmm(times.isha),
  };

  return {
    dateKey: formatDateKey(date),
    cityId: settings.location.cityId,
    cityName: settings.location.cityName,
    hijriDate: formatHijriDate(date),
    source: "OFFLINE_ADHAN",
    times: applySettingsOffsets(rawTimes, settings),
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchOnlinePrayerSchedule(
  settings: UserSettings,
  date: Date = new Date(),
  fetchImpl: typeof fetch = fetch
): Promise<DailyPrayerSchedule> {
  const dateKey = formatDateKey(date);
  const url = `${MYQURAN_BASE_URL}/jadwal/${encodeURIComponent(settings.location.cityId)}/${dateKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = (await response.json()) as MyQuranScheduleResponse;
    const jadwal = json.data?.jadwal;

    if (
      !json.status ||
      !jadwal?.subuh ||
      !jadwal.dzuhur ||
      !jadwal.ashar ||
      !jadwal.maghrib ||
      !jadwal.isya
    ) {
      throw new Error("Respons API jadwal sholat tidak lengkap.");
    }

    const baseTimes: PrayerTimesMap = {
      subuh: jadwal.subuh,
      dzuhur: jadwal.dzuhur,
      ashar: jadwal.ashar,
      maghrib: jadwal.maghrib,
      isya: jadwal.isya,
    };

    return {
      dateKey,
      cityId: json.data?.id || settings.location.cityId,
      cityName: json.data?.lokasi || settings.location.cityName,
      hijriDate: formatHijriDate(date),
      source: "API_MYQURAN",
      times: applySettingsOffsets(baseTimes, settings),
      fetchedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getOrFetchDailySchedule(
  settings: UserSettings,
  options?: {
    date?: Date;
    forceRefresh?: boolean;
    fetchImpl?: typeof fetch;
  }
): Promise<DailyPrayerSchedule> {
  const date = options?.date ?? new Date();
  const dateKey = formatDateKey(date);

  if (!options?.forceRefresh) {
    const cached = await getCachedPrayerSchedule();
    if (
      cached &&
      cached.dateKey === dateKey &&
      cached.cityId === settings.location.cityId
    ) {
      return cached;
    }
  }

  let schedule: DailyPrayerSchedule;
  try {
    schedule = await fetchOnlinePrayerSchedule(settings, date, options?.fetchImpl);
  } catch {
    schedule = calculateOfflinePrayerSchedule(settings, date);
  }

  await saveCachedPrayerSchedule(schedule);
  return schedule;
}

export async function searchMyQuranCities(
  keyword: string,
  fetchImpl: typeof fetch = fetch
): Promise<CitySearchResult[]> {
  const clean = keyword.trim();
  if (!clean) {
    return [...PRESET_INDONESIA_CITIES];
  }

  const presetMatches = PRESET_INDONESIA_CITIES.filter((c) =>
    c.name.toLowerCase().includes(clean.toLowerCase())
  );

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const url = `${MYQURAN_BASE_URL}/kota/cari/${encodeURIComponent(clean)}`;
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      return presetMatches;
    }
    const json = (await response.json()) as MyQuranCityResponse;
    if (!json.status || !Array.isArray(json.data)) {
      return presetMatches;
    }

    const mapped: CitySearchResult[] = [];
    for (const item of json.data.slice(0, 20)) {
      if (!item.id || !item.lokasi) continue;
      const presetCoord = PRESET_INDONESIA_CITIES.find((p) => p.id === item.id);
      mapped.push({
        id: item.id,
        name: item.lokasi,
        latitude: presetCoord?.latitude,
        longitude: presetCoord?.longitude,
      });
    }
    return mapped.length > 0 ? mapped : presetMatches;
  } catch {
    return presetMatches;
  } finally {
    clearTimeout(timeout);
  }
}
