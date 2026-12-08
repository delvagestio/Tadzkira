import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, "../public/data/hadith-shahih.json");
const SHARDS_DIR = resolve(__dirname, "../public/data/hadith-shards");
const TARGET_TOTAL = 10000;
const SHARD_SIZE = 1000;
const SHUFFLE_SEED = 20261208;

const EDITIONS = [
  {
    key: "bukhari",
    narrator: "HR. Imam Bukhari",
    narratorIdx: 0,
    quota: 3000,
    allShahih: true,
  },
  {
    key: "muslim",
    narrator: "HR. Imam Muslim",
    narratorIdx: 1,
    quota: 2500,
    allShahih: true,
  },
  {
    key: "tirmidhi",
    narrator: "HR. Imam At-Tirmidzi",
    narratorIdx: 2,
    quota: 1300,
    allShahih: false,
  },
  {
    key: "abudawud",
    narrator: "HR. Imam Abu Dawud",
    narratorIdx: 3,
    quota: 1200,
    allShahih: false,
  },
  {
    key: "nasai",
    narrator: "HR. Imam An-Nasa'i",
    narratorIdx: 4,
    quota: 1000,
    allShahih: false,
  },
  {
    key: "ibnmajah",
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

export function extractMatanSummary(rawText) {
  const normalized = cleanText(rawText);
  if (normalized.length < 30) {
    return normalized;
  }

  // Strip the opening sanad transmission chain ("Telah menceritakan kepada kami [...] ... berkata/bersabda:")
  // while preserving the full matan, dialogue, and story without any 210-character truncation.
  let remaining = normalized;
  const sanadLinkRegex =
    /^(?:(?:Dan|atau)\s+)?(?:telah\s+(?:menceritakan|mengabarkan|memberitakan|menyampaikan)|mengabarkan|menceritakan|dari|saya\s+(?:pernah\s+)?mendengar|aku\s+(?:pernah\s+)?mendengar|bahwasanya|bahwa|ia\s+mendengar|dia\s+mendengar)\b[^[\n]{0,100}?\[[^\]]{1,80}\](?:\s*(?:,|;|:|\([^)]{1,60}\)|(?:dan|atau|serta)\s+(?:dari\s+)?\[[^\]]{1,80}\]|rad[lh]iyallahu\s+'anh[uma]*|ia\s+berkata|dia\s+berkata|keduanya\s+berkata|mereka\s+berkata|berkata|yang\s+berkata|mantan\s+[^,;:.]{1,40}))*\s*[,;:.]?\s*/i;

  let progressed = true;
  let strippedAny = false;
  while (progressed && remaining.length > 0) {
    progressed = false;
    const match = sanadLinkRegex.exec(remaining);
    if (match && match[0].length > 0) {
      const candidate = remaining.slice(match[0].length);
      if (candidate.length >= 30) {
        remaining = candidate;
        progressed = true;
        strippedAny = true;
      }
    }
  }

  // If the stripped text still starts directly with a single-narrator attribution ("bahwa Nabi... bersabda:"),
  // keep stories/dialogues intact and only trim bare introductory "bahwa " or leading punctuation.
  let matan = remaining
    .replace(/^[\s,.;:"'“”\-–—]+/, "")
    .replace(/^(?:bahwa|bahwasanya)\s+/i, "")
    .trim();

  if (!strippedAny && /^telah\s+(?:menceritakan|mengabarkan)/i.test(normalized)) {
    const fallbackMarker =
      /(?:bersabda[,:;]?|berkata[,:;]?)\s*["“]*/gi;
    let lastPos = -1;
    for (const m of normalized.matchAll(fallbackMarker)) {
      if (m.index !== undefined) {
        const after = normalized.slice(m.index + m[0].length).trim();
        if (after.length >= 30 && m.index < normalized.length * 0.65) {
          lastPos = m.index + m[0].length;
        }
      }
    }
    if (lastPos > 0) {
      matan = normalized
        .slice(lastPos)
        .replace(/^[\s,.;:"'“”\-–—]+/, "")
        .trim();
    }
  }

  // Strip balanced trailing quote only when the opening quote was stripped at the start.
  if (matan.endsWith('"') && !matan.slice(0, -1).includes('"')) {
    matan = matan.slice(0, -1).trim();
  }

  if (matan.length < 30) {
    matan = normalized;
  }

  return matan.charAt(0).toUpperCase() + matan.slice(1);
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

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed fetching ${url}: HTTP ${res.status}`);
  }
  return res.json();
}

async function main() {
  const seenPrefixes = new Set();
  const poolsByBook = [];

  for (const ed of EDITIONS) {
    const indUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ind-${ed.key}.min.json`;
    const araUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${ed.key}.min.json`;

    const [indJson, araJson] = await Promise.all([
      fetchJson(indUrl),
      fetchJson(araUrl),
    ]);

    const arabicByNumber = new Map();
    for (const ah of araJson.hadiths || []) {
      const num = Number(ah.hadithnumber) || 0;
      const arText = cleanText(ah.text);
      if (num > 0 && /[\u0600-\u06FF]/.test(arText) && arText.length >= 15) {
        arabicByNumber.set(num, arText);
      }
    }

    const candidates = [];
    for (const h of indJson.hadiths || []) {
      if (!isVerifiedShahih(h, ed.allShahih)) {
        continue;
      }
      const num = Number(h.hadithnumber) || 0;
      if (num <= 0) {
        continue;
      }
      const arabicText = arabicByNumber.get(num);
      if (!arabicText) {
        continue;
      }
      const fullIndonesian = cleanText(h.text);
      const preview = extractMatanSummary(fullIndonesian);
      if (!preview || fullIndonesian.length < 35) {
        continue;
      }
      const dedupKey = preview.toLowerCase().slice(0, 65);
      if (seenPrefixes.has(dedupKey)) {
        continue;
      }
      seenPrefixes.add(dedupKey);
      candidates.push({
        narratorIdx: ed.narratorIdx,
        number: num,
        preview,
        fullIndonesian,
        arabicText,
      });
    }
    poolsByBook.push({ ed, candidates });
    console.log(
      `${ed.narrator}: ${candidates.length} clean unique Shahih candidates with Arabic matan`
    );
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

  const compactPreviewItems = finalItems.map((item) => [
    item.narratorIdx,
    item.number,
    item.preview,
  ]);

  const payload = {
    version: 2,
    total: compactPreviewItems.length,
    shardSize: SHARD_SIZE,
    narrators: EDITIONS.map((e) => e.narrator),
    items: compactPreviewItems,
  };

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(payload), "utf8");

  rmSync(SHARDS_DIR, { recursive: true, force: true });
  mkdirSync(SHARDS_DIR, { recursive: true });

  const shardCount = Math.ceil(finalItems.length / SHARD_SIZE);
  let maxShardBytes = 0;
  for (let s = 0; s < shardCount; s += 1) {
    const start = s * SHARD_SIZE;
    const chunk = finalItems
      .slice(start, start + SHARD_SIZE)
      .map((item) => [item.fullIndonesian, item.arabicText]);
    const shardPath = resolve(SHARDS_DIR, `shard-${s}.json`);
    const serialized = JSON.stringify(chunk);
    maxShardBytes = Math.max(maxShardBytes, Buffer.byteLength(serialized, "utf8"));
    writeFileSync(shardPath, serialized, "utf8");
  }

  const counts = new Array(EDITIONS.length).fill(0);
  for (const item of finalItems) {
    counts[item.narratorIdx] += 1;
  }
  console.log(
    "Written",
    OUTPUT_PATH,
    "+",
    shardCount,
    "shards. Total:",
    finalItems.length,
    "Max shard bytes:",
    maxShardBytes,
    "byNarrator:",
    counts
  );
}

function rebuildIndexFromShards() {
  if (!existsSync(OUTPUT_PATH)) {
    throw new Error(`Missing index file at ${OUTPUT_PATH}`);
  }
  const existing = JSON.parse(readFileSync(OUTPUT_PATH, "utf8"));
  const shardSize =
    typeof existing.shardSize === "number" && existing.shardSize > 0
      ? existing.shardSize
      : SHARD_SIZE;
  const total = Array.isArray(existing.items) ? existing.items.length : 0;
  const shardCount = Math.ceil(total / shardSize);
  const shards = [];
  for (let s = 0; s < shardCount; s += 1) {
    const shardPath = resolve(SHARDS_DIR, `shard-${s}.json`);
    if (!existsSync(shardPath)) {
      throw new Error(`Missing shard file at ${shardPath}`);
    }
    shards.push(JSON.parse(readFileSync(shardPath, "utf8")));
  }

  const updatedItems = existing.items.map(([narratorIdx, number], itemIndex) => {
    const shardIndex = Math.floor(itemIndex / shardSize);
    const localIndex = itemIndex % shardSize;
    const record = shards[shardIndex]?.[localIndex];
    const fullIndonesian = cleanText(record?.[0] || "");
    const summary = extractMatanSummary(fullIndonesian);
    return [narratorIdx, number, summary];
  });

  const nextPayload = {
    ...existing,
    version: 2,
    total: updatedItems.length,
    shardSize,
    items: updatedItems,
  };

  writeFileSync(OUTPUT_PATH, JSON.stringify(nextPayload), "utf8");

  const longCount = updatedItems.filter((item) => item[2].length > 210).length;
  const maxLen = updatedItems.reduce((max, item) => Math.max(max, item[2].length), 0);
  console.log(
    `Rebuilt ${updatedItems.length} full matan summaries from ${shardCount} shards (long >210 chars: ${longCount}, maxLen: ${maxLen})`
  );
}

const fromShards = process.argv.includes("--from-shards");

if (fromShards) {
  rebuildIndexFromShards();
} else {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
