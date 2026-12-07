import { STORAGE_KEYS, createDefaultSettings } from "../shared/constants";
import type {
  AudioPlaybackState,
  DailyPrayerSchedule,
  ScheduledAlarmMeta,
  UserSettings,
} from "../shared/types";
import { normalizeSettings } from "./tarhiimRules";

const memoryFallbackStore = new Map<string, unknown>();

function hasChromeLocalStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
}

async function getStorageValue<T>(key: string): Promise<T | null> {
  if (hasChromeLocalStorage()) {
    const result = await chrome.storage.local.get(key);
    return (result[key] as T | undefined) ?? null;
  }
  return (memoryFallbackStore.get(key) as T | undefined) ?? null;
}

async function setStorageValue<T>(key: string, value: T): Promise<void> {
  if (hasChromeLocalStorage()) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  memoryFallbackStore.set(key, value);
}

export const IDLE_PLAYBACK_STATE: AudioPlaybackState = {
  id: "current",
  isPlaying: false,
  prayer: null,
  trackSlot: null,
  sourceType: null,
  startedAt: null,
};

export async function getUserSettings(): Promise<UserSettings> {
  const stored = await getStorageValue<Partial<UserSettings>>(STORAGE_KEYS.SETTINGS);
  if (!stored) {
    const defaults = createDefaultSettings();
    await setStorageValue(STORAGE_KEYS.SETTINGS, defaults);
    return defaults;
  }
  return normalizeSettings(stored);
}

export async function saveUserSettings(settings: UserSettings): Promise<UserSettings> {
  const normalized = normalizeSettings({
    ...settings,
    updatedAt: new Date().toISOString(),
  });
  await setStorageValue(STORAGE_KEYS.SETTINGS, normalized);
  return normalized;
}

export async function getCachedPrayerSchedule(): Promise<DailyPrayerSchedule | null> {
  return await getStorageValue<DailyPrayerSchedule>(STORAGE_KEYS.SCHEDULE);
}

export async function saveCachedPrayerSchedule(
  schedule: DailyPrayerSchedule
): Promise<void> {
  await setStorageValue(STORAGE_KEYS.SCHEDULE, schedule);
}

export async function getScheduledAlarms(): Promise<ScheduledAlarmMeta[]> {
  return (await getStorageValue<ScheduledAlarmMeta[]>(STORAGE_KEYS.ALARMS)) ?? [];
}

export async function saveScheduledAlarms(alarms: ScheduledAlarmMeta[]): Promise<void> {
  await setStorageValue(STORAGE_KEYS.ALARMS, alarms);
}

export async function getPlaybackState(): Promise<AudioPlaybackState> {
  return (
    (await getStorageValue<AudioPlaybackState>(STORAGE_KEYS.PLAYBACK)) ??
    IDLE_PLAYBACK_STATE
  );
}

export async function savePlaybackState(state: AudioPlaybackState): Promise<void> {
  await setStorageValue(STORAGE_KEYS.PLAYBACK, state);
}
