import type {
  AudioPreferencesMap,
  AudioSlot,
  CitySearchResult,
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

export const MIN_OFFSET_MINUTES = -15;
export const MAX_OFFSET_MINUTES = 15;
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

export const PRESET_INDONESIA_CITIES: readonly (CitySearchResult & {
  latitude: number;
  longitude: number;
})[] = [
  { id: "1301", name: "KOTA JAKARTA", latitude: -6.2088, longitude: 106.8456 },
  { id: "1219", name: "KOTA BANDUNG", latitude: -6.9175, longitude: 107.6191 },
  { id: "1225", name: "KOTA TASIKMALAYA", latitude: -7.3274, longitude: 108.2207 },
  { id: "1218", name: "KAB. TASIKMALAYA", latitude: -7.3506, longitude: 108.1077 },
  { id: "1433", name: "KOTA SEMARANG", latitude: -6.9667, longitude: 110.4167 },
  { id: "1505", name: "KOTA YOGYAKARTA", latitude: -7.7956, longitude: 110.3695 },
  { id: "1638", name: "KOTA SURABAYA", latitude: -7.2575, longitude: 112.7521 },
  { id: "0228", name: "KOTA MEDAN", latitude: 3.5952, longitude: 98.6722 },
  { id: "2622", name: "KOTA MAKASSAR", latitude: -5.1477, longitude: 119.4327 },
];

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
  return {
    id: "default",
    location: {
      cityId: "1301",
      cityName: "KOTA JAKARTA",
      latitude: -6.2088,
      longitude: 106.8456,
    },
    offsetMinutes: {
      subuh: 0,
      dzuhur: 0,
      ashar: 0,
      maghrib: 0,
      isya: 0,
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
    updatedAt: new Date().toISOString(),
  };
}
