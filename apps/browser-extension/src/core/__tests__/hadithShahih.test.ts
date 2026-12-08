import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  FALLBACK_SHAHIH_HADITHS,
  HADITH_ROTATION_INTERVAL_MS,
  getHadithSlotIndex,
  selectShahihHadith,
  type HadithDatasetPayload,
} from "../hadithShahih";

describe("hadithShahih", () => {
  it("keeps the same slot within a 5-minute window and advances at 5 minutes", () => {
    const baseMs = 1_700_000_000_000;
    const aligned =
      Math.floor(baseMs / HADITH_ROTATION_INTERVAL_MS) *
      HADITH_ROTATION_INTERVAL_MS;

    const slot0 = getHadithSlotIndex(aligned);
    const slotMid = getHadithSlotIndex(aligned + 4 * 60 * 1000 + 59 * 1000);
    const slotNext = getHadithSlotIndex(aligned + HADITH_ROTATION_INTERVAL_MS);

    expect(slotMid).toBe(slot0);
    expect(slotNext).toBe(slot0 + 1);
  });

  it("rotates fallback Shahih hadiths cleanly every 5 minutes", () => {
    const t0 = 0;
    const t1 = HADITH_ROTATION_INTERVAL_MS;
    const tWrap = HADITH_ROTATION_INTERVAL_MS * FALLBACK_SHAHIH_HADITHS.length;

    const first = selectShahihHadith(null, t0);
    const second = selectShahihHadith(null, t1);
    const wrapped = selectShahihHadith(null, tWrap);

    expect(first).toEqual(FALLBACK_SHAHIH_HADITHS[0]);
    expect(second).toEqual(FALLBACK_SHAHIH_HADITHS[1]);
    expect(wrapped).toEqual(first);
  });

  it("bundles at least 10,000 verified Shahih hadiths across Bukhari, Muslim, Tirmidzi, and other Imams", () => {
    const datasetPath = resolve(
      __dirname,
      "../../../public/data/hadith-shahih.json"
    );
    const raw = readFileSync(datasetPath, "utf8");
    const dataset = JSON.parse(raw) as HadithDatasetPayload;

    expect(dataset.total).toBeGreaterThanOrEqual(10000);
    expect(dataset.items.length).toBe(dataset.total);
    expect(dataset.narrators).toEqual(
      expect.arrayContaining([
        "HR. Imam Bukhari",
        "HR. Imam Muslim",
        "HR. Imam At-Tirmidzi",
        "HR. Imam Abu Dawud",
        "HR. Imam An-Nasa'i",
        "HR. Imam Ibnu Majah",
      ])
    );

    const perNarrator = new Array<number>(dataset.narrators.length).fill(0);
    for (const [narratorIdx, number, text] of dataset.items) {
      expect(narratorIdx).toBeGreaterThanOrEqual(0);
      expect(narratorIdx).toBeLessThan(dataset.narrators.length);
      expect(number).toBeGreaterThan(0);
      expect(text.trim().length).toBeGreaterThanOrEqual(30);
      perNarrator[narratorIdx] += 1;
    }

    for (const count of perNarrator) {
      expect(count).toBeGreaterThan(0);
    }

    const picked = selectShahihHadith(dataset, 5 * HADITH_ROTATION_INTERVAL_MS);
    expect(dataset.narrators).toContain(picked.narrator);
    expect(picked.text.length).toBeGreaterThan(0);
  });
});
