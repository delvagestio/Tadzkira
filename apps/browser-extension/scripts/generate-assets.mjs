import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");

const ICON_SIZES = [16, 48, 128];

function findChromiumBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    "Browser Chromium/Edge tidak ditemukan. Set environment variable CHROME_PATH untuk merasterisasi ikon SVG."
  );
}

function assertValidPngDimensions(pngBuffer, expectedSize) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (pngBuffer.length < 24 || !pngBuffer.subarray(0, 8).equals(signature)) {
    throw new Error("Output PNG tidak valid (header signature tidak cocok).");
  }
  const width = pngBuffer.readUInt32BE(16);
  const height = pngBuffer.readUInt32BE(20);
  if (width !== expectedSize || height !== expectedSize) {
    throw new Error(
      `Dimensi PNG tidak sesuai: diharapkan ${expectedSize}x${expectedSize}, hasil ${width}x${height}.`
    );
  }
}

function buildRasterizerHtml(svgEntries) {
  const payload = JSON.stringify(svgEntries);
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0;background:transparent;">
    <pre id="png-output"></pre>
    <script>
      (async () => {
        const entries = ${payload};
        const results = {};
        try {
          for (const item of entries) {
            const img = new Image();
            const svgDataUrl = "data:image/svg+xml;base64," + item.svgBase64;
            await new Promise((resolveLoad, rejectLoad) => {
              img.onload = () => resolveLoad();
              img.onerror = () => rejectLoad(new Error("Gagal memuat SVG ukuran " + item.size));
              img.src = svgDataUrl;
            });
            const canvas = document.createElement("canvas");
            canvas.width = item.size;
            canvas.height = item.size;
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, item.size, item.size);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, 0, 0, item.size, item.size);
            results[String(item.size)] = canvas.toDataURL("image/png");
          }
          document.getElementById("png-output").textContent = JSON.stringify(results);
        } catch (err) {
          document.getElementById("png-output").textContent = JSON.stringify({
            error: err && err.message ? err.message : String(err),
          });
        }
      })();
    </script>
  </body>
</html>`;
}

function renderIconsFromSvg(iconsDir) {
  const browserPath = findChromiumBrowser();
  const sourceSvgPath = resolve(iconsDir, "icon-16.svg");
  const svgBase64 = Buffer.from(readFileSync(sourceSvgPath, "utf8"), "utf8").toString("base64");
  const svgEntries = ICON_SIZES.map((size) => ({
    size,
    svgBase64,
  }));

  const workDir = mkdtempSync(join(tmpdir(), "tadzkira-icon-render-"));
  const htmlPath = join(workDir, "rasterize.html");

  try {
    writeFileSync(htmlPath, buildRasterizerHtml(svgEntries), "utf8");
    const domOutput = execFileSync(
      browserPath,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--virtual-time-budget=4000",
        "--dump-dom",
        pathToFileURL(htmlPath).href,
      ],
      { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }
    );

    const match = domOutput.match(/<pre id="png-output">([\s\S]*?)<\/pre>/);
    if (!match) {
      throw new Error("Rasterizer headless tidak mengembalikan elemen #png-output.");
    }

    const parsed = JSON.parse(match[1]);
    if (parsed.error) {
      throw new Error(`Kesalahan rasterizer SVG: ${parsed.error}`);
    }

    for (const size of ICON_SIZES) {
      const dataUrl = parsed[String(size)];
      if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) {
        throw new Error(`Data URL PNG tidak ditemukan untuk ukuran ${size}px.`);
      }
      const pngBuffer = Buffer.from(dataUrl.slice("data:image/png;base64,".length), "base64");
      assertValidPngDimensions(pngBuffer, size);
      writeFileSync(resolve(iconsDir, `icon-${size}.png`), pngBuffer);
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

function renderToneSequenceWav(notesHz, noteDurationSec = 0.65) {
  const sampleRate = 22050;
  const samplesPerNote = Math.floor(sampleRate * noteDurationSec);
  const totalSamples = samplesPerNote * notesHz.length;
  const dataSize = totalSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (const freq of notesHz) {
    for (let i = 0; i < samplesPerNote; i++) {
      const t = i / sampleRate;
      const progress = i / samplesPerNote;
      const envelope =
        progress < 0.08
          ? progress / 0.08
          : progress > 0.78
            ? Math.max(0, (1 - progress) / 0.22)
            : 1;
      const wave =
        0.72 * Math.sin(2 * Math.PI * freq * t) +
        0.2 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.08 * Math.sin(2 * Math.PI * freq * 3 * t);
      const sample = Math.max(-1, Math.min(1, wave * envelope * 0.35));
      buffer.writeInt16LE(Math.round(sample * 32767), offset);
      offset += 2;
    }
  }

  return buffer;
}

const iconsDir = resolve(rootDir, "public/icons");
const audioDir = resolve(rootDir, "public/audio");
const iconsOnly = process.argv.includes("--icons-only");

mkdirSync(iconsDir, { recursive: true });
renderIconsFromSvg(iconsDir);

if (!iconsOnly) {
  mkdirSync(audioDir, { recursive: true });

  // Placeholder nada pengingat lembut berbeda untuk tiap slot audio bawaan offline
  writeFileSync(
    resolve(audioDir, "tarhiim.wav"),
    renderToneSequenceWav([293.66, 329.63, 392.0, 440.0, 392.0, 329.63], 0.55)
  );
  writeFileSync(
    resolve(audioDir, "adzan-regular.wav"),
    renderToneSequenceWav([329.63, 392.0, 440.0, 523.25, 440.0, 392.0], 0.65)
  );
  writeFileSync(
    resolve(audioDir, "adzan-subuh.wav"),
    renderToneSequenceWav([261.63, 329.63, 392.0, 493.88, 523.25, 392.0], 0.7)
  );
  writeFileSync(
    resolve(audioDir, "doa-setelah-adzan.wav"),
    renderToneSequenceWav([392.0, 349.23, 329.63, 293.66, 329.63, 261.63], 0.7)
  );
}

console.log(
  iconsOnly
    ? "Generated extension PNG icons from SVG sources."
    : "Generated extension icons from SVG sources and default offline audio assets."
);
