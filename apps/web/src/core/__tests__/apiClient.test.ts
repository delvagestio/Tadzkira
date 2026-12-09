import { describe, expect, it } from "vitest";
import {
  ApiError,
  fetchWithOfflineCache,
  mapAyah,
  mapSurah,
  mapTqnContent,
} from "../../api/client";

describe("OpenAPI schema mappers & offline cache fallback", () => {
  it("maps snake_case Rust API DTOs into camelCase domain objects", () => {
    const surah = mapSurah({
      id: 1,
      name_arabic: "الفاتحة",
      name_latin: "Al-Fatihah",
      name_translation_id: "Pembukaan",
      revelation_place: "Makkiyah",
      total_ayahs: 7,
    });
    expect(surah).toEqual({
      id: 1,
      nameArabic: "الفاتحة",
      nameLatin: "Al-Fatihah",
      nameTranslationId: "Pembukaan",
      revelationPlace: "Makkiyah",
      totalAyahs: 7,
    });

    const ayah = mapAyah({
      id: 1,
      surah_id: 1,
      ayah_number: 1,
      text_arabic: "بِسْمِ ٱللَّهِ",
      tajweed_spans: [{ start: 7, end: 8, rule: "silent" }],
      transliteration_id: "bismi allahi",
      translation_id: "Dengan nama Allah",
      audio_url: "https://example.test/1.mp3",
    });
    expect(ayah.tajweedSpans).toEqual([{ start: 7, end: 8, rule: "silent" }]);
    expect(ayah.audioUrl).toBe("https://example.test/1.mp3");

    const tqn = mapTqnContent({
      id: "00000000-0000-0000-0000-000000000001",
      category_id: "DAILY",
      reference_source_id: "11111111-1111-4111-8111-111111111101",
      authority_code: "PP_SURYALAYA",
      citation_details: "Kitab Uqudul Juman",
      step_order: 1,
      title: "Istighfar",
      text_arabic: "أَسْتَغْفِرُ اللهَ",
      transliteration_id: "Astaghfirullah",
      translation_id: "Aku memohon ampun kepada Allah",
      default_repeat_count: 3,
      status: "published",
      updated_at: "2026-12-10T00:00:00Z",
    });
    expect(tqn.authorityCode).toBe("PP_SURYALAYA");
    expect(tqn.citationDetails).toBe("Kitab Uqudul Juman");
  });

  it("caches successful responses offline and serves cached snapshot on network outage", async () => {
    const fresh = await fetchWithOfflineCache("test:snapshot:surahs", async () => [
      { id: 1, title: "Al-Fatihah" },
    ]);
    expect(fresh).toHaveLength(1);

    const fallback = await fetchWithOfflineCache("test:snapshot:surahs", async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(fallback).toEqual([{ id: 1, title: "Al-Fatihah" }]);
  });

  it("does not mask 4xx client errors with stale cache", async () => {
    await expect(
      fetchWithOfflineCache("test:snapshot:surahs", async () => {
        throw new ApiError(401, "Sesi admin tidak sah");
      })
    ).rejects.toThrow("Sesi admin tidak sah");
  });
});
