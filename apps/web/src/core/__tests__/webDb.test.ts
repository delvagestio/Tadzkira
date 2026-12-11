import { describe, expect, it } from "vitest";
import {
  createEmptyWorshipLog,
  exportLocalBackupJson,
  getDailyWorshipLog,
  getUserPreferences,
  importLocalBackupJson,
  listQuranBookmarks,
  saveDailyWorshipLog,
  saveQuranBookmark,
  saveUserPreferences,
} from "../webDb";

describe("webDb local persistence & JSON backup", () => {
  it("persists bookmarks and daily worship logs and round-trips JSON backups", async () => {
    await saveQuranBookmark({
      id: "1:1",
      surahId: 1,
      surahName: "Al-Fatihah",
      ayahNumber: 1,
      updatedAt: "2026-12-09T10:00:00.000Z",
    });

    const log = createEmptyWorshipLog("2026-12-09");
    log.completedItems.SHOLAT_SUBUH = true;
    log.completedItems.DZIKIR_HARIAN = true;
    await saveDailyWorshipLog(log);

    const exported = await exportLocalBackupJson();
    const result = await importLocalBackupJson(exported);
    expect(result.bookmarksImported).toBe(1);
    expect(result.logsImported).toBe(1);

    const bookmarks = await listQuranBookmarks();
    expect(bookmarks[0]?.surahName).toBe("Al-Fatihah");

    const loadedLog = await getDailyWorshipLog("2026-12-09");
    expect(loadedLog.completedItems.SHOLAT_SUBUH).toBe(true);
    expect(loadedLog.completedItems.DZIKIR_HARIAN).toBe(true);
  });

  it("persists reduceMotion, tasbihHaptics, and lastReadQuran preferences", async () => {
    const initial = await getUserPreferences();
    expect(initial.reduceMotion).toBe(false);
    expect(initial.tasbihHaptics).toBe(true);

    await saveUserPreferences({
      ...initial,
      reduceMotion: true,
      tasbihHaptics: false,
      lastReadQuran: {
        surahId: 36,
        surahName: "Yasin",
        ayahNumber: 12,
        updatedAt: "2026-12-11T12:00:00.000Z",
      },
    });

    const reloaded = await getUserPreferences();
    expect(reloaded.reduceMotion).toBe(true);
    expect(reloaded.tasbihHaptics).toBe(false);
    expect(reloaded.lastReadQuran?.surahId).toBe(36);
    expect(reloaded.lastReadQuran?.ayahNumber).toBe(12);
  });
});
