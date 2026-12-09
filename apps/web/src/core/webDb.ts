import { z } from "zod";
import { createDefaultPreferences } from "./constants";
import type {
  AudioSlot,
  CustomAudioRecord,
  DailyPrayerSchedule,
  DailyWorshipLog,
  QuranBookmark,
  UserPreferences,
  WorshipItemType,
} from "./types";

const DB_NAME = "tadzkira-web-db";
const DB_VERSION = 1;

const STORES = {
  PREFS: "user_preferences",
  SCHEDULES: "daily_prayer_schedule_cache",
  AUDIO: "custom_audio_files",
  BOOKMARKS: "quran_bookmarks",
  LOGS: "daily_worship_logs",
  SNAPSHOTS: "offline_content_snapshots",
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

const memoryFallback = new Map<string, Map<string, unknown>>();

function getMemoryStore(store: StoreName): Map<string, unknown> {
  let map = memoryFallback.get(store);
  if (!map) {
    map = new Map<string, unknown>();
    memoryFallback.set(store, map);
  }
  return map;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openWebDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.PREFS)) {
        db.createObjectStore(STORES.PREFS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.SCHEDULES)) {
        db.createObjectStore(STORES.SCHEDULES, { keyPath: "dateKey" });
      }
      if (!db.objectStoreNames.contains(STORES.AUDIO)) {
        db.createObjectStore(STORES.AUDIO, { keyPath: "slot" });
      }
      if (!db.objectStoreNames.contains(STORES.BOOKMARKS)) {
        db.createObjectStore(STORES.BOOKMARKS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.LOGS)) {
        db.createObjectStore(STORES.LOGS, { keyPath: "dateKey" });
      }
      if (!db.objectStoreNames.contains(STORES.SNAPSHOTS)) {
        db.createObjectStore(STORES.SNAPSHOTS, { keyPath: "cacheKey" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Gagal membuka IndexedDB."));
  });
}

async function getOne<T>(store: StoreName, key: string): Promise<T | null> {
  if (!hasIndexedDb()) {
    return (getMemoryStore(store).get(key) as T | undefined) ?? null;
  }
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function putOne<T>(store: StoreName, key: string, value: T): Promise<void> {
  if (!hasIndexedDb()) {
    getMemoryStore(store).set(key, value);
    return;
  }
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteOne(store: StoreName, key: string): Promise<void> {
  if (!hasIndexedDb()) {
    getMemoryStore(store).delete(key);
    return;
  }
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAll<T>(store: StoreName): Promise<T[]> {
  if (!hasIndexedDb()) {
    return Array.from(getMemoryStore(store).values()) as T[];
  }
  const db = await openWebDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[] | undefined) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const stored = await getOne<UserPreferences>(STORES.PREFS, "default");
  if (!stored) {
    return createDefaultPreferences();
  }
  return {
    ...createDefaultPreferences(),
    ...stored,
    id: "default",
  };
}

export async function saveUserPreferences(prefs: UserPreferences): Promise<void> {
  await putOne(STORES.PREFS, "default", { ...prefs, id: "default" });
}

export async function getCachedSchedule(dateKey: string): Promise<DailyPrayerSchedule | null> {
  return getOne<DailyPrayerSchedule>(STORES.SCHEDULES, dateKey);
}

export async function saveCachedSchedule(schedule: DailyPrayerSchedule): Promise<void> {
  await putOne(STORES.SCHEDULES, schedule.dateKey, schedule);
}

export async function saveCustomAudio(record: CustomAudioRecord): Promise<void> {
  await putOne(STORES.AUDIO, record.slot, record);
}

export async function getCustomAudio(slot: AudioSlot): Promise<CustomAudioRecord | null> {
  return getOne<CustomAudioRecord>(STORES.AUDIO, slot);
}

export async function deleteCustomAudio(slot: AudioSlot): Promise<void> {
  await deleteOne(STORES.AUDIO, slot);
}

export async function listQuranBookmarks(): Promise<QuranBookmark[]> {
  const items = await getAll<QuranBookmark>(STORES.BOOKMARKS);
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveQuranBookmark(bookmark: QuranBookmark): Promise<void> {
  await putOne(STORES.BOOKMARKS, bookmark.id, bookmark);
}

export async function deleteQuranBookmark(id: string): Promise<void> {
  await deleteOne(STORES.BOOKMARKS, id);
}

export function createEmptyWorshipLog(dateKey: string): DailyWorshipLog {
  const completedItems: Record<WorshipItemType, boolean> = {
    SHOLAT_SUBUH: false,
    SHOLAT_DZUHUR: false,
    SHOLAT_ASHAR: false,
    SHOLAT_MAGHRIB: false,
    SHOLAT_ISYA: false,
    QURAN_TILAWAH: false,
    DZIKIR_HARIAN: false,
    KHATAMAN: false,
    MANAQIB: false,
    SHOLAT_SUNNAH: false,
  };
  return {
    dateKey,
    completedItems,
    updatedAt: new Date().toISOString(),
  };
}

export async function getDailyWorshipLog(dateKey: string): Promise<DailyWorshipLog> {
  const stored = await getOne<DailyWorshipLog>(STORES.LOGS, dateKey);
  return stored ?? createEmptyWorshipLog(dateKey);
}

export async function saveDailyWorshipLog(log: DailyWorshipLog): Promise<void> {
  await putOne(STORES.LOGS, log.dateKey, log);
}

export async function listAllWorshipLogs(): Promise<DailyWorshipLog[]> {
  const logs = await getAll<DailyWorshipLog>(STORES.LOGS);
  return logs.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

export async function saveOfflineSnapshot<T>(cacheKey: string, payload: T): Promise<void> {
  await putOne(STORES.SNAPSHOTS, cacheKey, {
    cacheKey,
    payload,
    updatedAt: new Date().toISOString(),
  });
}

export async function getOfflineSnapshot<T>(cacheKey: string): Promise<T | null> {
  const row = await getOne<{ cacheKey: string; payload: T }>(STORES.SNAPSHOTS, cacheKey);
  return row?.payload ?? null;
}

const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  bookmarks: z.array(
    z.object({
      id: z.string(),
      surahId: z.number(),
      surahName: z.string(),
      ayahNumber: z.number(),
      note: z.string().optional(),
      updatedAt: z.string(),
    })
  ),
  worshipLogs: z.array(
    z.object({
      dateKey: z.string(),
      completedItems: z.record(z.string(), z.boolean()),
      notes: z.string().optional(),
      updatedAt: z.string(),
    })
  ),
});

export async function exportLocalBackupJson(): Promise<string> {
  const [bookmarks, worshipLogs] = await Promise.all([
    listQuranBookmarks(),
    listAllWorshipLogs(),
  ]);
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      bookmarks,
      worshipLogs,
    },
    null,
    2
  );
}

export async function importLocalBackupJson(rawJson: string): Promise<{
  bookmarksImported: number;
  logsImported: number;
}> {
  const parsed = backupSchema.parse(JSON.parse(rawJson));
  for (const bookmark of parsed.bookmarks) {
    await saveQuranBookmark(bookmark);
  }
  for (const log of parsed.worshipLogs) {
    const base = createEmptyWorshipLog(log.dateKey);
    const merged: DailyWorshipLog = {
      dateKey: log.dateKey,
      completedItems: {
        ...base.completedItems,
        ...(log.completedItems as Partial<Record<WorshipItemType, boolean>>),
      },
      notes: log.notes,
      updatedAt: log.updatedAt,
    };
    await saveDailyWorshipLog(merged);
  }
  return {
    bookmarksImported: parsed.bookmarks.length,
    logsImported: parsed.worshipLogs.length,
  };
}
