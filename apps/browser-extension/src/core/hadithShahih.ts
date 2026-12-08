export const HADITH_ROTATION_INTERVAL_MS = 5 * 60 * 1000;
export const HADITH_SHARD_SIZE = 1000;

export type CompactHadithTuple = [number, number, string];
export type HadithShardTuple = [string, string];

export interface HadithDatasetPayload {
  version: number;
  total: number;
  shardSize: number;
  narrators: string[];
  items: CompactHadithTuple[];
}

export interface ShahihHadithItem {
  index: number;
  narrator: string;
  number: number;
  text: string;
  fullText?: string;
  arabic?: string;
  latin?: string;
}

export interface ShahihHadithDetail {
  fullText: string;
  arabic: string;
  latin: string;
}

/**
 * Build a concise summary for the popup card: the first full sentence when it fits,
 * otherwise a clean word-boundary cut ending with an ellipsis.
 */
export function buildHadithSummary(rawText: string, maxChars: number = 165): string {
  const clean = String(rawText || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) {
    return clean;
  }

  const sentenceEnd = /[.!?](?:\s|$)/.exec(clean);
  if (sentenceEnd) {
    const end = sentenceEnd.index + 1;
    if (end >= 55 && end <= maxChars) {
      return clean.slice(0, end).trim();
    }
  }

  const slice = clean.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace >= 40 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-–—\s]+$/, "")}…`;
}

export const FALLBACK_SHAHIH_HADITHS: readonly Omit<ShahihHadithItem, "index">[] = [
  {
    narrator: "HR. Imam Bukhari",
    number: 1,
    text: "Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan seseorang hanya mendapatkan sesuai apa yang ia niatkan.",
    fullText:
      "Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan sesungguhnya setiap orang (akan dibalas) berdasarkan apa yang dia niatkan.",
    arabic: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى",
    latin: "Innamal-a'mâlu bin-niyyât, wa innamâ likullimri'in mâ nawâ.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 223,
    text: "Kesucian adalah separuh dari iman, dan ucapan Alhamdulillah memenuhi timbangan amal.",
    fullText:
      "Kesucian itu adalah setengah dari iman, ucapan Alhamdulillah memenuhi timbangan amal, dan ucapan Subhanallah walhamdulillah memenuhi antara langit dan bumi.",
    arabic: "الطُّهُورُ شَطْرُ الإِيمَانِ وَالْحَمْدُ لِلَّهِ تَمْلأُ الْمِيزَانَ",
    latin: "Ath-thuhûru syathrul-îmân, wal-hamdu lillâhi tamla'ul-mîzân.",
  },
  {
    narrator: "HR. Imam At-Tirmidzi",
    number: 1987,
    text: "Bertakwalah kepada Allah di mana saja engkau berada, iringilah keburukan dengan kebaikan niscaya menghapusnya, dan pergaulilah manusia dengan akhlak yang baik.",
    fullText:
      "Bertakwalah kepada Allah di mana saja engkau berada, iringilah keburukan dengan kebaikan niscaya kebaikan itu akan menghapusnya, dan pergaulilah manusia dengan akhlak yang baik.",
    arabic: "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
    latin:
      "Ittaqillâha haitsumâ kunta, wa atbi'is-sayyi'atal-hasanata tamhuhâ, wa khâliqin-nâsa bikhuluqin hasan.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 528,
    text: "Sholat berjamaah lebih utama dua puluh tujuh derajat dibandingkan sholat sendirian.",
    fullText:
      "Sholat berjamaah lebih utama dua puluh tujuh derajat dibandingkan dengan sholat sendirian.",
    arabic: "صَلَاةُ الْجَمَاعَةِ تَفْضُلُ صَلَاةَ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً",
    latin: "Shalâtul-jamâ'ati tafdhulu shalâtal-fadzzi bisab'in wa 'isyrîna darajah.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 2699,
    text: "Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga.",
    fullText:
      "Barangsiapa menempuh suatu jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga.",
    arabic: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ",
    latin:
      "Man salaka tharîqan yaltamisu fîhi 'ilman, sahhalallâhu lahu bihi tharîqan ilal-jannah.",
  },
  {
    narrator: "HR. Imam Abu Dawud",
    number: 4941,
    text: "Orang-orang yang penyayang akan disayangi oleh Dzat Yang Maha Penyayang; sayangilah yang di bumi, niscaya yang di langit menyayangi kalian.",
    fullText:
      "Orang-orang yang penyayang akan disayangi oleh Dzat Yang Maha Penyayang; sayangilah makhluk yang ada di bumi, niscaya Dzat yang berada di langit akan menyayangi kalian.",
    arabic: "الرَّاحِمُونَ يَرْحَمُهُمُ الرَّحْمَنُ، ارْحَمُوا مَنْ فِي الأَرْضِ يَرْحَمْكُمْ مَنْ فِي السَّمَاءِ",
    latin:
      "Ar-râhimûna yarhamuhumur-Rahmân, irhamû man fil-ardhi yarhamkum man fis-samâ'.",
  },
  {
    narrator: "HR. Imam An-Nasa'i",
    number: 1614,
    text: "Sesungguhnya di antara hari-hari kalian yang paling utama adalah hari Jumat, maka perbanyaklah membaca sholawat kepadaku pada hari itu.",
    fullText:
      "Sesungguhnya di antara hari-hari kalian yang paling utama adalah hari Jumat, maka perbanyaklah membaca sholawat kepadaku pada hari itu, karena sholawat kalian akan ditampakkan kepadaku.",
    arabic: "إِنَّ مِنْ أَفْضَلِ أَيَّامِكُمْ يَوْمَ الْجُمُعَةِ، فَأَكْثِرُوا عَلَيَّ مِنَ الصَّلَاةِ فِيهِ",
    latin:
      "Inna min afdhali ayyâmikum yaumal-jumu'ah, fa'aktsirû 'alayya minash-shalâti fîh.",
  },
  {
    narrator: "HR. Imam Ibnu Majah",
    number: 4216,
    text: "Barangsiapa yang tidak menyayangi manusia, maka Allah Azza wa Jalla tidak akan menyayanginya.",
    fullText:
      "Barangsiapa yang tidak menyayangi manusia, maka Allah Azza wa Jalla tidak akan menyayanginya.",
    arabic: "مَنْ لَا يَرْحَمِ النَّاسَ لَا يَرْحَمْهُ اللَّهُ عَزَّ وَجَلَّ",
    latin: "Man lâ yarhamin-nâsa lâ yarhamhullâhu 'azza wa jall.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 6018,
    text: "Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.",
    fullText:
      "Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau hendaklah ia diam.",
    arabic: "مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ",
    latin:
      "Man kâna yu'minu billâhi wal-yaumil-âkhiri falyaqul khairan au liyashmut.",
  },
  {
    narrator: "HR. Imam Muslim",
    number: 2564,
    text: "Sesungguhnya Allah tidak melihat kepada rupa dan harta kalian, tetapi Dia melihat kepada hati dan amal kalian.",
    fullText:
      "Sesungguhnya Allah tidak melihat kepada bentuk rupa dan harta kalian, akan tetapi Dia melihat kepada hati dan amal perbuatan kalian.",
    arabic: "إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ",
    latin:
      "Innallâha lâ yanzhuru ilâ shuwarikum wa amwâlikum, walâkin yanzhuru ilâ qulûbikum wa a'mâlikum.",
  },
  {
    narrator: "HR. Imam At-Tirmidzi",
    number: 2516,
    text: "Jagalah Allah, niscaya Dia menjagamu. Jagalah Allah, niscaya engkau mendapati-Nya di hadapanmu.",
    fullText:
      "Jagalah (aturan) Allah, niscaya Dia menjagamu. Jagalah (aturan) Allah, niscaya engkau mendapati-Nya di hadapanmu.",
    arabic: "احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ",
    latin: "Ihfazhillâha yahfazhka, ihfazhillâha tajid-hu tujâhak.",
  },
  {
    narrator: "HR. Imam Bukhari",
    number: 6464,
    text: "Amal yang paling dicintai oleh Allah adalah amal yang dikerjakan secara terus-menerus meskipun sedikit.",
    fullText:
      "Amal perbuatan yang paling dicintai oleh Allah adalah amal yang dikerjakan secara terus-menerus meskipun sedikit.",
    arabic: "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ",
    latin: "Ahabbul-a'mâli ilallâhi adwamuhâ wa in qall.",
  },
];

const ARABIC_CONSONANTS: Record<string, string> = {
  "ا": "",
  "أ": "",
  "إ": "",
  "آ": "â",
  "ٱ": "",
  "ء": "'",
  "ؤ": "'",
  "ئ": "'",
  "ب": "b",
  "ت": "t",
  "ث": "ts",
  "ج": "j",
  "ح": "h",
  "خ": "kh",
  "د": "d",
  "ذ": "dz",
  "ر": "r",
  "ز": "z",
  "س": "s",
  "ش": "sy",
  "ص": "sh",
  "ض": "dl",
  "ط": "th",
  "ظ": "zh",
  "ع": "'",
  "غ": "gh",
  "ف": "f",
  "ق": "q",
  "ك": "k",
  "ل": "l",
  "م": "m",
  "ن": "n",
  "ه": "h",
  "ة": "h",
  "و": "w",
  "ي": "y",
  "ى": "â",
};

const SUN_LETTERS: Record<string, string> = {
  "ت": "t",
  "ث": "ts",
  "د": "d",
  "ذ": "dz",
  "ر": "r",
  "ز": "z",
  "س": "s",
  "ش": "sy",
  "ص": "sh",
  "ض": "dl",
  "ط": "th",
  "ظ": "zh",
  "ل": "l",
  "ن": "n",
};

const DIACRITICS_REGEX = /^[\u064B-\u065F\u0670]$/;

function transliterateWord(rawWord: string): string {
  const cleanWord = rawWord.replace(/[\u0640]/g, "");
  if (!/[\u0600-\u06FF]/.test(cleanWord)) {
    return cleanWord;
  }

  // Handle common lafdzul jalalah Allah forms cleanly
  const stripped = cleanWord.replace(/[\u064B-\u065F\u0670]/g, "");
  if (stripped === "الله") {
    if (cleanWord.endsWith("ُ")) return "Allâhu";
    if (cleanWord.endsWith("َ")) return "Allâha";
    if (cleanWord.endsWith("ِ")) return "Allâhi";
    return "Allâh";
  }
  if (stripped === "بالله") {
    return "billâhi";
  }
  if (stripped === "لله") {
    return "lillâhi";
  }
  if (stripped === "والله") {
    return "wallâhi";
  }

  let working = cleanWord;
  let prefix = "";
  let usedSunPrefix = false;

  // Handle prefixed conjunction "wa" before hamzah word like "وَإِنَّمَا"
  if (/^وَ[أإ]/.test(working)) {
    prefix = "wa ";
    working = working.slice(2);
  }

  // Handle prepositional/conjunction + definite article (e.g. بِالْ -> bil-, بِالنِّ -> bin-, وَالشَّ -> wasy-sy...)
  const prepAlMatch = working.match(
    /^([بوكف][\u064E\u0650])ا[\u064E\u0652]?ل[\u0652]?([\u0621-\u064A])/
  );
  const alMatch = working.match(/^ا[\u064E\u0652]?ل[\u0652]?([\u0621-\u064A])/);

  if (prepAlMatch) {
    const prepMap: Record<string, string> = {
      "بِ": "bi",
      "وَ": "wa ",
      "فَ": "fa",
      "كَ": "ka",
    };
    const prepLatin = prepMap[prepAlMatch[1]] ?? "";
    const sun = SUN_LETTERS[prepAlMatch[2]];
    if (prepLatin) {
      if (sun) {
        prefix += `${prepLatin}${sun}-`;
        usedSunPrefix = true;
      } else {
        prefix += `${prepLatin}l-`;
      }
      working = working.slice(prepAlMatch[0].length - 1);
    }
  } else if (alMatch) {
    const sun = SUN_LETTERS[alMatch[1]];
    working = working.slice(alMatch[0].length - 1);
    if (sun) {
      prefix += `a${sun}-`;
      usedSunPrefix = true;
    } else {
      prefix += "al-";
    }
  }

  const chars = Array.from(working);
  let out = "";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (DIACRITICS_REGEX.test(ch)) {
      continue;
    }
    const isSunBase = i === 0 && usedSunPrefix;

    const marks: string[] = [];
    let j = i + 1;
    while (j < chars.length && DIACRITICS_REGEX.test(chars[j])) {
      marks.push(chars[j]);
      j += 1;
    }
    i = j - 1;

    const hasShaddah = marks.includes("\u0651");
    const hasSukun = marks.includes("\u0652");
    const vowelMark = marks.find((m) =>
      ["\u064E", "\u0650", "\u064F", "\u064B", "\u064D", "\u064C", "\u0670"].includes(m)
    );
    const nextBase = i + 1 < chars.length ? chars[i + 1] : "";
    const nextIsBare =
      i + 2 >= chars.length || !DIACRITICS_REGEX.test(chars[i + 2] ?? "");

    // Long vowel extensions: bare alif/ya/waw following fathah/kasrah/dhammah
    if (
      (ch === "ا" || ch === "ى") &&
      !vowelMark &&
      !hasShaddah &&
      out.endsWith("a")
    ) {
      out = out.slice(0, -1) + "â";
      continue;
    }
    if (ch === "ي" && !vowelMark && !hasShaddah && out.endsWith("i")) {
      out = out.slice(0, -1) + "î";
      continue;
    }
    if (ch === "و" && !vowelMark && !hasShaddah && out.endsWith("u")) {
      out = out.slice(0, -1) + "û";
      continue;
    }

    let cons = ARABIC_CONSONANTS[ch] ?? ch;
    if (ch === "ة") {
      cons = vowelMark && vowelMark !== "\u064B" && vowelMark !== "\u064D" && vowelMark !== "\u064C" && nextBase
        ? "t"
        : vowelMark
          ? "t"
          : "h";
    }

    if (hasShaddah && !isSunBase && cons && cons !== "'") {
      cons = cons.length === 1 ? cons + cons : `${cons}-${cons}`;
    }

    let vowel = "";
    if (vowelMark === "\u064E") {
      if ((nextBase === "ا" || nextBase === "ى") && nextIsBare) {
        vowel = "â";
        i += 1;
      } else {
        vowel = "a";
      }
    } else if (vowelMark === "\u0670") {
      vowel = "â";
    } else if (vowelMark === "\u0650") {
      if (nextBase === "ي" && nextIsBare) {
        vowel = "î";
        i += 1;
      } else {
        vowel = "i";
      }
    } else if (vowelMark === "\u064F") {
      if (nextBase === "و" && nextIsBare) {
        vowel = "û";
        i += 1;
      } else {
        vowel = "u";
      }
    } else if (vowelMark === "\u064B") {
      vowel = "an";
      if (nextBase === "ا") {
        i += 1;
      }
    } else if (vowelMark === "\u064D") {
      vowel = "in";
    } else if (vowelMark === "\u064C") {
      vowel = "un";
    } else if (hasSukun) {
      vowel = "";
    }

    out += cons + vowel;
  }

  return (prefix + out).replace(/^'+/, "");
}

/**
 * Convert Arabic hadith script with diacritics into readable Indonesian Latin transliteration.
 */
export function transliterateArabicToLatin(arabic: string): string {
  const normalized = arabic
    .replace(/،/g, ", ")
    .replace(/؛/g, "; ")
    .replace(/؟/g, "? ")
    .replace(/۔/g, ". ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return "";
  }

  const tokens = normalized.split(" ");
  const result = tokens.map((token) => {
    const match = token.match(/^([^\u0600-\u06FF]*)(.+?)([^\u0600-\u06FF]*)$/);
    if (!match) {
      return token;
    }
    const [, lead, core, trail] = match;
    const latin = transliterateWord(core);
    return `${lead}${latin}${trail}`;
  });

  const joined = result
    .join(" ")
    .replace(/\s+([,.;:?!])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  return joined ? joined.charAt(0).toUpperCase() + joined.slice(1) : "";
}

let cachedDatasetPromise: Promise<HadithDatasetPayload | null> | null = null;
const cachedShards = new Map<number, Promise<HadithShardTuple[] | null>>();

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
    const itemIndex = slot % dataset.items.length;
    const entry = dataset.items[itemIndex];
    const narrator =
      dataset.narrators[entry[0]] ?? FALLBACK_SHAHIH_HADITHS[0].narrator;
    return {
      index: itemIndex,
      narrator,
      number: entry[1],
      text: entry[2],
    };
  }
  const fbIndex = slot % FALLBACK_SHAHIH_HADITHS.length;
  return {
    index: fbIndex,
    ...FALLBACK_SHAHIH_HADITHS[fbIndex],
  };
}

/**
 * Load the bundled 10,000 Shahih Hadith preview index once and cache it in memory.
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
        version: typeof parsed.version === "number" ? parsed.version : 2,
        total: parsed.items.length,
        shardSize:
          typeof parsed.shardSize === "number" && parsed.shardSize > 0
            ? parsed.shardSize
            : HADITH_SHARD_SIZE,
        narrators: parsed.narrators,
        items: parsed.items,
      };
    } catch {
      return null;
    }
  })();

  return cachedDatasetPromise;
}

function loadShard(shardIndex: number): Promise<HadithShardTuple[] | null> {
  const existing = cachedShards.get(shardIndex);
  if (existing) {
    return existing;
  }
  const promise = (async () => {
    try {
      const rel = `data/hadith-shards/shard-${shardIndex}.json`;
      const url =
        typeof chrome !== "undefined" && chrome.runtime?.getURL
          ? chrome.runtime.getURL(rel)
          : `/${rel}`;
      const res = await fetch(url);
      if (!res.ok) {
        return null;
      }
      const parsed = (await res.json()) as HadithShardTuple[];
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  })();
  cachedShards.set(shardIndex, promise);
  return promise;
}

/**
 * Load full Indonesian text, original Arabic script, and Latin transliteration for a hadith.
 */
export async function loadShahihHadithDetail(
  dataset: HadithDatasetPayload | null,
  itemIndex: number
): Promise<ShahihHadithDetail | null> {
  if (!dataset || itemIndex < 0 || itemIndex >= dataset.items.length) {
    const fallback = FALLBACK_SHAHIH_HADITHS[itemIndex % FALLBACK_SHAHIH_HADITHS.length];
    if (fallback?.fullText && fallback.arabic && fallback.latin) {
      return {
        fullText: fallback.fullText,
        arabic: fallback.arabic,
        latin: fallback.latin,
      };
    }
    return null;
  }

  const shardSize = dataset.shardSize || HADITH_SHARD_SIZE;
  const shardIndex = Math.floor(itemIndex / shardSize);
  const localIndex = itemIndex % shardSize;
  const shard = await loadShard(shardIndex);
  const record = shard?.[localIndex];
  if (!record) {
    return null;
  }
  const [fullText, arabic] = record;
  return {
    fullText,
    arabic,
    latin: transliterateArabicToLatin(arabic),
  };
}
