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
} from "../hadithShahih";

describe("hadithShahih", () => {
  it("builds concise Hadith summaries and keeps 5-minute slots stable", () => {
    const twoSentences =
      "Kesucian adalah separuh dari iman dan ucapan Alhamdulillah memenuhi timbangan amal. " +
      "Sholat adalah cahaya, sedekah adalah bukti nyata, kesabaran adalah sinar, dan Al-Qur'an adalah pembela atau penuntut bagimu.";
    expect(buildHadithSummary(twoSentences)).toBe(
      "Kesucian adalah separuh dari iman dan ucapan Alhamdulillah memenuhi timbangan amal."
    );

    const slot0 = getHadithSlotIndex(HADITH_ROTATION_INTERVAL_MS * 10);
    const slotMid = getHadithSlotIndex(HADITH_ROTATION_INTERVAL_MS * 10 + 120_000);
    expect(slotMid).toBe(slot0);
    expect(selectShahihHadith(null, 0)).toEqual({ index: 0, ...FALLBACK_SHAHIH_HADITHS[0] });
    expect(transliterateArabicToLatin("إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ").toLowerCase()).toContain(
      "innamâ"
    );
  });

  it("bundles 10,000 verified Shahih hadiths in apps/web/public/data/", () => {
    const indexPath = resolve(process.cwd(), "public/data/hadith-shahih.json");
    expect(existsSync(indexPath)).toBe(true);
    const payload = JSON.parse(readFileSync(indexPath, "utf8")) as HadithDatasetPayload;
    expect(payload.total).toBe(10_000);
    expect(payload.items).toHaveLength(10_000);
  });
});
