export const HADITH_ROTATION_INTERVAL_MS = 5 * 60 * 1000;

export type CompactHadithTuple = [number, number, string];

export interface HadithDatasetPayload {
  version: number;
  total: number;
  narrators: string[];
  items: CompactHadithTuple[];
}

export interface ShahihHadithItem {
  narrator: string;
  number: number;
  text: string;
}

export const FALLBACK_SHAHIH_HADITHS: readonly ShahihHadithItem[] = [
  {
    narrator: "HR. Imam Bukhari",
    number: 1,
    text: "Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan seseorang hanya mendapatkan sesuai apa yang ia niatkan.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 223,
    text: "Kesucian adalah separuh dari iman, dan ucapan Alhamdulillah memenuhi timbangan amal.",
  },
  {
    narrator: "HR. Imam At-Tirmidzi",
    number: 1987,
    text: "Bertakwalah kepada Allah di mana saja engkau berada, iringilah keburukan dengan kebaikan niscaya menghapusnya, dan pergaulilah manusia dengan akhlak yang baik.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 528,
    text: "Sholat berjamaah lebih utama dua puluh tujuh derajat dibandingkan sholat sendirian.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 2699,
    text: "Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga.",
  },
  {
    narrator: "HR. Imam Abu Dawud",
    number: 4941,
    text: "Orang-orang yang penyayang akan disayangi oleh Dzat Yang Maha Penyayang; sayangilah yang di bumi, niscaya yang di langit menyayangi kalian.",
  },
  {
    narrator: "HR. Imam An-Nasa'i",
    number: 1614,
    text: "Sesungguhnya di antara hari-hari kalian yang paling utama adalah hari Jumat, maka perbanyaklah membaca sholawat kepadaku pada hari itu.",
  },
  {
    narrator: "HR. Imam Ibnu Majah",
    number: 4216,
    text: "Barangsiapa yang tidak menyayangi manusia, maka Allah Azza wa Jalla tidak akan menyayanginya.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 6018,
    text: "Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 2564,
    text: "Sesungguhnya Allah tidak melihat kepada rupa dan harta kalian, tetapi Dia melihat kepada hati dan amal kalian.",
  },
  {
    narrator: "HR. Imam At-Tirmidzi",
    number: 2516,
    text: "Jagalah Allah, niscaya Dia menjagamu. Jagalah Allah, niscaya engkau mendapati-Nya di hadapanmu.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 6464,
    text: "Amal yang paling dicintai oleh Allah adalah amal yang dikerjakan secara terus-menerus meskipun sedikit.",
  },
];

let cachedDatasetPromise: Promise<HadithDatasetPayload | null> | null = null;

/**
 * Compute deterministic 5-minute rotation slot index from a timestamp.
 */
export function getHadithSlotIndex(
  nowMs: number,
  intervalMs: number = HADITH_ROTATION_INTERVAL_MS
): number {
  const safeInterval = Math.max(1000, intervalMs);
  return Math.floor(Math.max(0, nowMs) / safeInterval);
}

/**
 * Select the Shahih hadith matching the current 5-minute clock bucket.
 */
export function selectShahihHadith(
  dataset: HadithDatasetPayload | null,
  nowMs: number,
  intervalMs: number = HADITH_ROTATION_INTERVAL_MS
): ShahihHadithItem {
  const slot = getHadithSlotIndex(nowMs, intervalMs);
  if (dataset && Array.isArray(dataset.items) && dataset.items.length > 0) {
    const entry = dataset.items[slot % dataset.items.length];
    const narrator =
      dataset.narrators[entry[0]] ?? FALLBACK_SHAHIH_HADITHS[0].narrator;
    return {
      narrator,
      number: entry[1],
      text: entry[2],
    };
  }
  return FALLBACK_SHAHIH_HADITHS[slot % FALLBACK_SHAHIH_HADITHS.length];
}

/**
 * Load the bundled 10,000 Shahih Hadith JSON dataset once and cache it in memory.
 */
export async function loadShahihHadithDataset(): Promise<HadithDatasetPayload | null> {
  if (cachedDatasetPromise) {
    return cachedDatasetPromise;
  }

  cachedDatasetPromise = (async () => {
    try {
      const resourceUrl =
        typeof chrome !== "undefined" && chrome.runtime?.getURL
          ? chrome.runtime.getURL("data/hadith-shahih.json")
          : "/data/hadith-shahih.json";
      const response = await fetch(resourceUrl);
      if (!response.ok) {
        return null;
      }
      const parsed = (await response.json()) as Partial<HadithDatasetPayload>;
      if (
        !parsed ||
        !Array.isArray(parsed.narrators) ||
        !Array.isArray(parsed.items) ||
        parsed.items.length === 0
      ) {
        return null;
      }
      return {
        version: typeof parsed.version === "number" ? parsed.version : 1,
        total: parsed.items.length,
        narrators: parsed.narrators,
        items: parsed.items,
      };
    } catch {
      return null;
    }
  })();

  return cachedDatasetPromise;
}
