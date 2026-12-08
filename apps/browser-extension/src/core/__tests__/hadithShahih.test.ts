import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  FALLBACK_SHAHIH_HADITHS,
  HADITH_ROTATION_INTERVAL_MS,
  buildHadithSummary,
  getHadithSlotIndex,
  selectShahihHadith,
  transliterateArabicToLatin,
  type HadithDatasetPayload,
  type HadithShardTuple,
} from "../hadithShahih";

describe("hadithShahih", () => {
  it("builds concise Hadith summaries for the popup card", () => {
    const short = "Sholat berjamaah lebih utama dua puluh tujuh derajat.";
    expect(buildHadithSummary(short)).toBe(short);

    const twoSentences =
      "Kesucian adalah separuh dari iman dan ucapan Alhamdulillah memenuhi timbangan amal. " +
      "Sholat adalah cahaya, sedekah adalah bukti nyata, kesabaran adalah sinar, dan Al-Qur'an adalah pembela atau penuntut bagimu.";
    expect(buildHadithSummary(twoSentences)).toBe(
      "Kesucian adalah separuh dari iman dan ucapan Alhamdulillah memenuhi timbangan amal."
    );

    const longSingle = "Rasulullah bersabda mengenai amal perbuatan manusia ".repeat(12).trim();
    const summary = buildHadithSummary(longSingle, 120);
    expect(summary.endsWith("…")).toBe(true);
    expect(summary.length).toBeLessThanOrEqual(121);
  });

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

    expect(first).toEqual({ index: 0, ...FALLBACK_SHAHIH_HADITHS[0] });
    expect(second).toEqual({ index: 1, ...FALLBACK_SHAHIH_HADITHS[1] });
    expect(wrapped).toEqual(first);
  });

  it("transliterates Arabic hadith matan cleanly without leaving Arabic glyphs", () => {
    const latin = transliterateArabicToLatin(
      "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى"
    );
    expect(latin.length).toBeGreaterThan(20);
    expect(/[\u0600-\u06FF]/.test(latin)).toBe(false);
    expect(latin.toLowerCase()).toContain("bin-niyy");

    const bless = transliterateArabicToLatin("صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ");
    expect(bless.toLowerCase()).toContain("allâhu");
    expect(/[\u0600-\u06FF]/.test(bless)).toBe(false);
  });

  it("bundles 10,000 verified Shahih hadiths and 10 Arabic+Indonesian shards across 6 Imams", () => {
    const dataDir = resolve(__dirname, "../../../public/data");
    const datasetPath = resolve(dataDir, "hadith-shahih.json");
    const raw = readFileSync(datasetPath, "utf8");
    const dataset = JSON.parse(raw) as HadithDatasetPayload;

    expect(dataset.total).toBeGreaterThanOrEqual(10000);
    expect(dataset.items.length).toBe(dataset.total);
    expect(dataset.shardSize).toBe(1000);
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
    let longSummaryCount = 0;
    for (const [narratorIdx, number, text] of dataset.items) {
      expect(narratorIdx).toBeGreaterThanOrEqual(0);
      expect(narratorIdx).toBeLessThan(dataset.narrators.length);
      expect(number).toBeGreaterThan(0);
      expect(text.trim().length).toBeGreaterThanOrEqual(30);
      if (text.length > 250) {
        longSummaryCount += 1;
      }
      perNarrator[narratorIdx] += 1;
    }

    expect(longSummaryCount).toBeGreaterThan(1000);

    for (const count of perNarrator) {
      expect(count).toBeGreaterThan(0);
    }

    const expectedShards = Math.ceil(dataset.total / dataset.shardSize);
    let shardTotal = 0;
    for (let s = 0; s < expectedShards; s += 1) {
      const shardFile = resolve(dataDir, "hadith-shards", `shard-${s}.json`);
      expect(existsSync(shardFile)).toBe(true);
      const shard = JSON.parse(readFileSync(shardFile, "utf8")) as HadithShardTuple[];
      shardTotal += shard.length;
      const sample = shard[0];
      expect(sample[0].length).toBeGreaterThan(30);
      expect(/[\u0600-\u06FF]/.test(sample[1])).toBe(true);
    }
    expect(shardTotal).toBe(dataset.total);

    const picked = selectShahihHadith(dataset, 5 * HADITH_ROTATION_INTERVAL_MS);
    expect(dataset.narrators).toContain(picked.narrator);
    expect(picked.index).toBe(5);
    expect(picked.text.length).toBeGreaterThan(0);
  });
});
