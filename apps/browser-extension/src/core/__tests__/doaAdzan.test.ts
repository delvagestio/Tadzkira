import { describe, expect, it } from "vitest";
import { DOA_SETELAH_ADZAN } from "../../shared/doaAdzan";

describe("DOA_SETELAH_ADZAN", () => {
  it("memuat lafaz sayyidina dan wad-darajatar rafiah pada teks Arab dan Latin", () => {
    expect(DOA_SETELAH_ADZAN.arabic).toContain("سَيِّدَنَا مُحَمَّدًا");
    expect(DOA_SETELAH_ADZAN.arabic).toContain("وَالدَّرَجَةَ الرَّفِيْعَةَ");
    expect(DOA_SETELAH_ADZAN.latin.toLowerCase()).toContain("sayyidanâ");
    expect(DOA_SETELAH_ADZAN.latin.toLowerCase()).toContain("wad-darajatar rafî'ah");
  });

  it("menyediakan terjemahan Bahasa Indonesia yang utuh", () => {
    expect(DOA_SETELAH_ADZAN.translation).toContain("junjungan kami Nabi Muhammad");
    expect(DOA_SETELAH_ADZAN.translation.trim().length).toBeGreaterThan(20);
  });
});
