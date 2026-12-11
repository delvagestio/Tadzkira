import type {
  AudioPreferencesMap,
  AudioSlot,
  GeoCoordinates,
  PrayerName,
  TarhiimRulesMap,
  UserPreferences,
  WorshipItemType,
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
  tarhiim: "/audio/tarhiim.wav",
  adzan_regular: "/audio/adzan-regular.wav",
  adzan_subuh: "/audio/adzan-subuh.wav",
  doa_adzan: "/audio/doa-setelah-adzan.wav",
};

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

export const WORSHIP_CHECKLIST_ITEMS: ReadonlyArray<{
  id: WorshipItemType;
  label: string;
  group: string;
}> = [
  { id: "SHOLAT_SUBUH", label: "Sholat Subuh", group: "Sholat Fardhu" },
  { id: "SHOLAT_DZUHUR", label: "Sholat Dzuhur", group: "Sholat Fardhu" },
  { id: "SHOLAT_ASHAR", label: "Sholat Ashar", group: "Sholat Fardhu" },
  { id: "SHOLAT_MAGHRIB", label: "Sholat Maghrib", group: "Sholat Fardhu" },
  { id: "SHOLAT_ISYA", label: "Sholat Isya", group: "Sholat Fardhu" },
  { id: "QURAN_TILAWAH", label: "Tilawah Al-Qur'an", group: "Ibadah Harian & TQN" },
  { id: "DZIKIR_HARIAN", label: "Dzikir Harian (TQN PP Suryalaya)", group: "Ibadah Harian & TQN" },
  { id: "KHATAMAN", label: "Dzikir Khataman", group: "Ibadah Harian & TQN" },
  { id: "MANAQIB", label: "Manaqib Tuan Syekh Abdul Qadir Jailani", group: "Ibadah Harian & TQN" },
  { id: "SHOLAT_SUNNAH", label: "Sholat Sunnah (Abah Anom)", group: "Ibadah Harian & TQN" },
];

export function createDefaultPreferences(): UserPreferences {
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
    theme: "system",
    readerScale: 1,
    reduceMotion: false,
    tasbihHaptics: true,
    tasbihCounts: {},
    updatedAt: nowIso,
  };
}
