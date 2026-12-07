export type PrayerName = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";

export type AudioSlot =
  | "tarhiim"
  | "adzan_regular"
  | "adzan_subuh"
  | "doa_adzan";

export type AudioSourceType = "bundled" | "stream_https" | "custom_idb";

export type ScheduleSource = "API_MYQURAN" | "OFFLINE_ADHAN";

export interface TarhiimRule {
  enabled: boolean;
  minutesBefore: number;
  locked: boolean;
}

export type TarhiimRulesMap = Record<PrayerName, TarhiimRule>;

export type PrayerNumberMap = Record<PrayerName, number>;

export type PrayerBooleanMap = Record<PrayerName, boolean>;

export interface AudioSlotPreference {
  sourceType: AudioSourceType;
  streamUrl: string;
  customFileName?: string;
}

export type AudioPreferencesMap = Record<AudioSlot, AudioSlotPreference>;

export interface LocationPreference {
  cityId: string;
  cityName: string;
  latitude: number;
  longitude: number;
}

export interface UserSettings {
  id: "default";
  location: LocationPreference;
  offsetMinutes: PrayerNumberMap;
  tarhiimRules: TarhiimRulesMap;
  muteMap: PrayerBooleanMap;
  volume: number;
  audioPrefs: AudioPreferencesMap;
  updatedAt: string;
}

export type PrayerTimesMap = Record<PrayerName, string>;

export interface DailyPrayerSchedule {
  dateKey: string;
  cityId: string;
  cityName: string;
  hijriDate: string;
  source: ScheduleSource;
  times: PrayerTimesMap;
  fetchedAt: string;
}

export interface ScheduledAlarmMeta {
  alarmName: string;
  prayer: PrayerName;
  kind: "tarhiim" | "adzan";
  slot: AudioSlot;
  triggerAtMs: number;
  dateKey: string;
}

export interface AudioPlaybackState {
  id: "current";
  isPlaying: boolean;
  prayer: PrayerName | "test" | null;
  trackSlot: AudioSlot | null;
  sourceType: AudioSourceType | null;
  errorMessage?: string;
  startedAt: string | null;
}

export interface CitySearchResult {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface CustomAudioMetadata {
  slot: AudioSlot;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface DashboardState {
  settings: UserSettings;
  schedule: DailyPrayerSchedule;
  alarms: ScheduledAlarmMeta[];
  playback: AudioPlaybackState;
}
