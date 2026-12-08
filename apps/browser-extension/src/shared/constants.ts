import type {
  AudioPreferencesMap,
  AudioSlot,
  GeoCoordinates,
  PrayerName,
  TarhiimRulesMap,
  UserSettings,
} from "./types";

export const PRAYER_ORDER: readonly PrayerName[] = [
  "subuh",
  "dzuhur",
  "ashar",
  "maghrib",
  "isya",
] as const;

export const PRAYER_LABELS: Record<PrayerName, string> = {
  subuh: "Subuh",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

export const AUDIO_SLOT_LABELS: Record<AudioSlot, string> = {
  tarhiim: "Sholawat Tarhiim",
  adzan_regular: "Adzan Reguler (Dzuhur, Ashar, Maghrib, Isya)",
  adzan_subuh: "Adzan Subuh (Assholatu Khoirum Minannaum)",
  doa_adzan: "Doa Setelah Adzan (Otomatis Setelah Adzan)",
};

export const BUNDLED_AUDIO_PATHS: Record<AudioSlot, string> = {
  tarhiim: "audio/tarhiim.wav",
  adzan_regular: "audio/adzan-regular.wav",
  adzan_subuh: "audio/adzan-subuh.wav",
  doa_adzan: "audio/doa-setelah-adzan.wav",
};

export const STORAGE_KEYS = {
  SETTINGS: "tadzkira_user_settings",
  SCHEDULE: "tadzkira_daily_schedule",
  ALARMS: "tadzkira_scheduled_alarms",
  PLAYBACK: "tadzkira_audio_playback",
} as const;

export const DAILY_REFRESH_ALARM = "tadzkira_daily_refresh";
export const LOCATION_REFRESH_ALARM = "tadzkira_location_refresh";
export const LOCATION_REFRESH_PERIOD_MINUTES = 60;
export const LOCATION_SHIFT_THRESHOLD_KM = 5;
export const INDONESIA_LABEL_MAX_DISTANCE_KM = 150;
export const KEMENAG_API_BASE_URL = "https://api.myquran.com/v2/sholat";
export const SCHEDULE_SYNC_TIMEOUT_MS = 6_000;

export const DEFAULT_JAKARTA_COORDS: GeoCoordinates = {
  latitude: -6.2088,
  longitude: 106.8456,
};

export const MIN_TARHIIM_FLEX_MINUTES = 5;
export const MAX_TARHIIM_FLEX_MINUTES = 10;
export const SUBUH_TARHIIM_MINUTES = 10;

export const MAX_CUSTOM_AUDIO_BYTES = 15 * 1024 * 1024;
export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/webm",
] as const;

export const DEFAULT_TARHIIM_RULES: TarhiimRulesMap = {
  subuh: { enabled: true, minutesBefore: SUBUH_TARHIIM_MINUTES, locked: true },
  dzuhur: { enabled: true, minutesBefore: 7, locked: false },
  ashar: { enabled: true, minutesBefore: 7, locked: false },
  maghrib: { enabled: true, minutesBefore: 7, locked: false },
  isya: { enabled: false, minutesBefore: 0, locked: true },
};

export const DEFAULT_AUDIO_PREFS: AudioPreferencesMap = {
  tarhiim: { sourceType: "bundled", streamUrl: "" },
  adzan_regular: { sourceType: "bundled", streamUrl: "" },
  adzan_subuh: { sourceType: "bundled", streamUrl: "" },
  doa_adzan: { sourceType: "bundled", streamUrl: "" },
};

export function createDefaultSettings(): UserSettings {
  const nowIso = new Date().toISOString();
  return {
    id: "default",
    location: {
      latitude: DEFAULT_JAKARTA_COORDS.latitude,
      longitude: DEFAULT_JAKARTA_COORDS.longitude,
      displayLabel: "Sekitar Kota Jakarta Pusat",
      nearestCityName: "Kota Jakarta Pusat",
      kemenagCityId: "1301",
      distanceKm: 0,
      source: "default",
      updatedAt: nowIso,
    },
    tarhiimRules: structuredClone(DEFAULT_TARHIIM_RULES),
    muteMap: {
      subuh: false,
      dzuhur: false,
      ashar: false,
      maghrib: false,
      isya: false,
    },
    volume: 0.8,
    audioPrefs: structuredClone(DEFAULT_AUDIO_PREFS),
    updatedAt: nowIso,
  };
}
