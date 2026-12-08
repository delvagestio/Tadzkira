import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, "../public/data/hadith-shahih.json");
const TARGET_TOTAL = 10000;
const SHUFFLE_SEED = 20261208;

const EDITIONS = [
  {
    key: "ind-bukhari",
    narrator: "HR. Imam Bukhari",
    narratorIdx: 0,
    quota: 3000,
    allShahih: true,
  },
  {
    key: "ind-muslim",
    narrator: "HR. Imam Muslim",
    narratorIdx: 1,
    quota: 2500,
    allShahih: true,
  },
  {
    key: "ind-tirmidhi",
    narrator: "HR. Imam At-Tirmidzi",
    narratorIdx: 2,
    quota: 1300,
    allShahih: false,
  },
  {
    key: "ind-abudawud",
    narrator: "HR. Imam Abu Dawud",
    narratorIdx: 3,
    quota: 1200,
    allShahih: false,
  },
  {
    key: "ind-nasai",
    narrator: "HR. Imam An-Nasa'i",
    narratorIdx: 4,
    quota: 1000,
    allShahih: false,
  },
  {
    key: "ind-ibnmajah",
    narrator: "HR. Imam Ibnu Majah",
    narratorIdx: 5,
    quota: 1000,
    allShahih: false,
  },
];

function isVerifiedShahih(entry, allShahih) {
  if (allShahih) {
    return true;
  }
  if (!Array.isArray(entry.grades)) {
    return false;
  }
  return entry.grades.some((g) => {
    const label = String(g?.grade || "");
    return (
      /sahih/i.test(label) &&
      !/daif|dhaif|weak|munkar|mawdu|hasan/i.test(label)
    );
  });
}

function cleanText(raw) {
  return String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSanadAndShorten(rawText) {
  const normalized = cleanText(rawText);
  if (normalized.length < 35) {
    return "";
  }

  let matan = "";
  const quotes = [...normalized.matchAll(/"([^"]{35,})"/g)]
    .map((m) => cleanText(m[1]))
    .filter(
      (q) =>
        !/[:;]$/.test(q) &&
        !/shallallahu\s+'alaihi\s+wasallam\s+(?:bersabda|berkata)$/i.test(q) &&
        !/\b(?:berkata|bertanya|menjawab)[:;]?\s*$/i.test(q)
    );

  if (quotes.length > 0) {
    quotes.sort((a, b) => b.length - a.length);
    matan = quotes[0];
  } else {
    const markerRegex =
      /(?:bersabda[,:]|berkata[,:]|Rasulullah\s+shallallahu\s+'alaihi\s+wasallam|Nabi\s+shallallahu\s+'alaihi\s+wasallam)/gi;
    let lastMatch = null;
    for (const m of normalized.matchAll(markerRegex)) {
      lastMatch = m;
    }
    if (!lastMatch || lastMatch.index === undefined) {
      return "";
    }
    const startIdx = lastMatch.index + lastMatch[0].length;
    matan = normalized
      .slice(startIdx)
      .replace(/\[[^\]]{1,40}\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  matan = matan
    .replace(/^[\s,.;:"'“”\-–—]+/, "")
    .replace(/^(?:bahwa|sesungguhnya beliau bersabda[,:]?)\s+/i, "")
    .replace(/["“”:;]+$/g, "")
    .trim();

  if (matan.length < 35) {
    return "";
  }

  // Capitalize first letter cleanly
  matan = matan.charAt(0).toUpperCase() + matan.slice(1);

  if (matan.length > 210) {
    const slice = matan.slice(0, 207);
    const lastSpace = slice.lastIndexOf(" ");
    matan = (lastSpace > 140 ? slice.slice(0, lastSpace) : slice).replace(/[,:;.\s]+$/, "") + "…";
  }

  return matan;
}

function createPrng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function deterministicShuffle(arr, seed) {
  const rng = createPrng(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

async function main() {
  const seenPrefixes = new Set();
  const poolsByBook = [];

  for (const ed of EDITIONS) {
    const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${ed.key}.min.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed fetching ${url}: HTTP ${res.status}`);
    }
    const json = await res.json();
    const candidates = [];
    for (const h of json.hadiths || []) {
      if (!isVerifiedShahih(h, ed.allShahih)) {
        continue;
      }
      const num = Number(h.hadithnumber) || 0;
      if (num <= 0) {
        continue;
      }
      const cleaned = stripSanadAndShorten(h.text);
      if (!cleaned) {
        continue;
      }
      const dedupKey = cleaned.toLowerCase().slice(0, 65);
      if (seenPrefixes.has(dedupKey)) {
        continue;
      }
      seenPrefixes.add(dedupKey);
      candidates.push([ed.narratorIdx, num, cleaned]);
    }
    poolsByBook.push({ ed, candidates });
    console.log(`${ed.narrator}: ${candidates.length} clean unique Shahih candidates`);
  }

  const selected = [];
  const leftovers = [];

  for (const { ed, candidates } of poolsByBook) {
    const take = candidates.slice(0, ed.quota);
    selected.push(...take);
    if (candidates.length > ed.quota) {
      leftovers.push(...candidates.slice(ed.quota));
    }
  }

  if (selected.length < TARGET_TOTAL && leftovers.length > 0) {
    const needed = TARGET_TOTAL - selected.length;
    selected.push(...leftovers.slice(0, needed));
  }

  const finalItems = selected.slice(0, TARGET_TOTAL);
  deterministicShuffle(finalItems, SHUFFLE_SEED);

  const payload = {
    version: 1,
    total: finalItems.length,
    narrators: EDITIONS.map((e) => e.narrator),
    items: finalItems,
  };

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(payload), "utf8");
  const counts = new Array(EDITIONS.length).fill(0);
  for (const item of finalItems) {
    counts[item[0]] += 1;
  }
  console.log("Written", OUTPUT_PATH, "total:", finalItems.length, "byNarrator:", counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
