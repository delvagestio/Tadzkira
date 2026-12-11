export type PrayerName = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";

export type AudioSlot =
  | "tarhiim"
  | "adzan_regular"
  | "adzan_subuh"
  | "doa_adzan";

export type AudioSourceType = "bundled" | "stream_https" | "custom_idb";
export type ScheduleSource = "KEMENAG_ONLINE" | "OFFLINE_ADHAN";
export type LocationSource = "geolocation" | "cached" | "default" | "manual";
export type ThemePreference = "system" | "light" | "dark";

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface TarhiimRule {
  enabled: boolean;
  minutesBefore: number;
  locked: boolean;
}

export type TarhiimRulesMap = Record<PrayerName, TarhiimRule>;
export type PrayerBooleanMap = Record<PrayerName, boolean>;

export interface AudioSlotPreference {
  sourceType: AudioSourceType;
  streamUrl: string;
  customFileName?: string;
}

export type AudioPreferencesMap = Record<AudioSlot, AudioSlotPreference>;

export interface LocationPreference {
  latitude: number;
  longitude: number;
  displayLabel: string;
  nearestCityName: string;
  kemenagCityId?: string;
  distanceKm: number;
  source: LocationSource;
  updatedAt: string;
  lastError?: string;
}

export interface LastReadQuranEntry {
  surahId: number;
  surahName: string;
  ayahNumber: number;
  updatedAt: string;
}

export interface UserPreferences {
  id: "default";
  location: LocationPreference;
  tarhiimRules: TarhiimRulesMap;
  muteMap: PrayerBooleanMap;
  volume: number;
  audioPrefs: AudioPreferencesMap;
  theme: ThemePreference;
  readerScale: number;
  reduceMotion: boolean;
  tasbihHaptics: boolean;
  lastReadQuran?: LastReadQuranEntry;
  tasbihCounts: Record<string, number>;
  updatedAt: string;
}

export type PrayerTimesMap = Record<PrayerName, string>;

export interface DailyPrayerSchedule {
  dateKey: string;
  locationLabel: string;
  latitude: number;
  longitude: number;
  hijriDate: string;
  source: ScheduleSource;
  kemenagCityId?: string;
  syncError?: string;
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
  isPlaying: boolean;
  prayer: PrayerName | "test" | null;
  trackSlot: AudioSlot | null;
  sourceType: AudioSourceType | null;
  errorMessage?: string;
  startedAt: string | null;
}

export interface CustomAudioRecord {
  slot: AudioSlot;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  audioBlob: Blob;
  uploadedAt: string;
}

export type TajweedRule =
  | "ghunnah"
  | "ikhfa"
  | "iqlab"
  | "qalqalah"
  | "mad"
  | "silent";

export interface TajweedSpan {
  start: number;
  end: number;
  rule: TajweedRule;
}

export interface QuranSurah {
  id: number;
  nameArabic: string;
  nameLatin: string;
  nameTranslationId: string;
  revelationPlace: "Makkiyah" | "Madaniyah";
  totalAyahs: number;
}

export interface QuranAyah {
  id: number;
  surahId: number;
  ayahNumber: number;
  textArabic: string;
  tajweedSpans: TajweedSpan[];
  transliterationId: string;
  translationId: string;
  audioUrl?: string | null;
}

export interface QuranBookmark {
  id: string;
  surahId: number;
  surahName: string;
  ayahNumber: number;
  note?: string;
  updatedAt: string;
}

export type AuthorityCode = "PP_SURYALAYA" | "KEMENAG_RI" | "OFFICIAL_VERIFIED";

export interface ReferenceSource {
  id: string;
  authorityCode: AuthorityCode;
  title: string;
  authorOrMursyid: string;
  citationDetails: string;
  verificationNote: string;
  isVerified: boolean;
}

export interface DailyDua {
  id: string;
  referenceSourceId: string;
  category: string;
  sortOrder: number;
  title: string;
  textArabic: string;
  transliterationId: string;
  translationId: string;
  benefitNote?: string;
  status: "draft" | "published";
}

export type TqnCycle = "daily" | "weekly" | "monthly";

export interface TqnCategory {
  id: "DAILY" | "WEEKLY" | "MONTHLY";
  name: string;
  scheduleCycle: TqnCycle;
  sortOrder: number;
}

export interface TqnContentItem {
  id: string;
  categoryId: "DAILY" | "WEEKLY" | "MONTHLY";
  referenceSourceId: string;
  authorityCode?: AuthorityCode;
  citationDetails?: string;
  stepOrder: number;
  title: string;
  textArabic: string;
  transliterationId: string;
  translationId: string;
  defaultRepeatCount: number;
  isTemplatePlaceholder?: boolean;
  status: "draft" | "published";
}

export interface MaulidSection {
  id: string;
  referenceSourceId: string;
  bookName: string;
  sectionOrder: number;
  title: string;
  textArabic: string;
  transliterationId: string;
  translationId: string;
  isTemplatePlaceholder?: boolean;
  status: "draft" | "published";
}

export interface SunnahPrayerGuide {
  id: string;
  referenceSourceId: string;
  authorityCode?: AuthorityCode;
  citationDetails?: string;
  sortOrder: number;
  prayerName: string;
  rakaatCount: number;
  recommendedTime: string;
  niatArabic: string;
  niatLatin: string;
  niatTranslationId: string;
  procedureSteps: string[];
  isTemplatePlaceholder?: boolean;
  status: "draft" | "published";
}

export type WorshipItemType =
  | "SHOLAT_SUBUH"
  | "SHOLAT_DZUHUR"
  | "SHOLAT_ASHAR"
  | "SHOLAT_MAGHRIB"
  | "SHOLAT_ISYA"
  | "QURAN_TILAWAH"
  | "DZIKIR_HARIAN"
  | "KHATAMAN"
  | "MANAQIB"
  | "SHOLAT_SUNNAH";

export interface DailyWorshipLog {
  dateKey: string;
  completedItems: Record<WorshipItemType, boolean>;
  notes?: string;
  updatedAt: string;
}

export interface ContentRevision {
  id: string;
  entityType: "reference_source" | "tqn" | "maulid" | "sunnah" | "dua";
  entityId: string;
  action: "create" | "update" | "publish";
  summary: string;
  createdAt: string;
}

export interface AdminMe {
  id: string;
  email: string;
  displayName: string;
}
