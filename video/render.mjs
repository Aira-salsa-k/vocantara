// Merekam tiap adegan secara paralel, menyambungnya, lalu memasang efek suara.
//   npx vite --port 5199 --strictPort        (terminal lain)
//   node video/render.mjs                    hasil: video/out/vocantara-iklan.mp4 dan vocantara-iklan-suara.mp4
//   node video/render.mjs --scenes 2,3       rekam ulang adegan tertentu saja
// Jangan mengubah berkas apa pun di repo selama merekam: Vite memuat ulang halaman dan adegannya jadi kosong.
//   node video/render.mjs --fps 5            pratinjau cepat (video/out/pratinjau-*.mp4)
//   node video/render.mjs --scenes none      pasang ulang suaranya saja
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

const require = createRequire(join(process.cwd(), "package.json"));
const puppeteer = require("puppeteer-core");
const FF = require("ffmpeg-static");
const { values: opt } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:5199/video/index.html" },
    fps: { type: "string", default: "30" },
    scenes: { type: "string" },
    jobs: { type: "string", default: "3" },
  },
});
const RECORD = ".claude/skills/vocantara-video-iklan/scripts/record.mjs";
const OUT = "video/out";
const name = opt.fps === "30" ? "vocantara-iklan" : "pratinjau";
const ff = (...args) => execFileSync(FF, ["-y", "-loglevel", "error", ...args], { maxBuffer: 1 << 28 });
mkdirSync(`${OUT}/adegan`, { recursive: true });

// 1. Jalankan semua adegan sekali tanpa direkam, untuk mengambil durasi dan waktu tiap suara.
const collect = async () => {
  const browser = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
  });
  try {
    const open = async (query) => {
      const page = await browser.newPage();
      page.on("pageerror", (e) => console.error(query, "page error:", e.message));
      await page.setViewport({ width: 1280, height: 720 });
      await page.goto(opt.url + query, { waitUntil: "load" });
      return page;
    };
    const first = await open("?scene=1");
    const scenes = await first.evaluate(() => window.__scenes);
    const cues = await Promise.all(
      scenes.map(async (_, i) => {
        const page = i ? await open(`?scene=${i + 1}`) : first;
        await page.waitForFunction("window.__videoDone", { timeout: 40000, polling: 200 });
        const failed = await page.evaluate(() => window.__failed);
        if (failed) throw new Error(`Adegan ${i + 1}: ${failed}`);
        return page.evaluate(() => window.__cues);
      }),
    );
    return { scenes, cues: cues.flat().sort((a, b) => a.t - b.t) };
  } finally {
    await browser.close();
  }
};
const { scenes, cues } = await collect();
const total = scenes.reduce((a, b) => a + b, 0) / 1000;
console.log(`${scenes.length} bagian, ${total} s, ${cues.length} suara`);

// 2. Rekam, paling banyak `jobs` sekaligus; yang terpanjang dulu.
const file = (n) => `adegan/${name}-${n}.mp4`;
const queue = (opt.scenes ? opt.scenes.split(",").filter((s) => s !== "none").map(Number) : scenes.map((_, i) => i + 1)).sort((a, b) => scenes[b - 1] - scenes[a - 1]);
const record = (n) =>
  new Promise((resolve, reject) => {
    const args = [RECORD, "--url", `${opt.url}?scene=${n}`, "--out", `${OUT}/${file(n)}`, "--seconds", String(scenes[n - 1] / 1000), "--fps", opt.fps];
    spawn("node", args, { stdio: "inherit" }).on("close", (code) => (code ? reject(new Error(`Adegan ${n} gagal`)) : resolve()));
  });
await Promise.all(Array.from({ length: Number(opt.jobs) }, async () => { for (let n; (n = queue.shift()); ) await record(n); }));
writeFileSync(`${OUT}/adegan/${name}.txt`, scenes.map((_, i) => `file '${name}-${i + 1}.mp4'`).join("\n"));
ff("-f", "concat", "-i", `${OUT}/adegan/${name}.txt`, "-c", "copy", "-movflags", "+faststart", `${OUT}/${name}.mp4`);

// 3. Campur suara (mono 48 kHz) lalu pasang ke video.
const RATE = 48000;
const mix = new Float32Array(Math.round(total * RATE));
const clips = new Map();
const load = (n) => {
  if (!clips.has(n)) {
    const raw = ff("-i", `video/sound/${n}.wav`, "-f", "f32le", "-ac", "1", "-ar", String(RATE), "-");
    clips.set(n, new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
  }
  return clips.get(n);
};
let penAt = 0;
for (const cue of cues) {
  const clip = load(cue.name);
  const from = Math.round(cue.t * RATE);
  const length = cue.dur ? Math.round((cue.dur / 1000) * RATE) : clip.length;
  const gain = 10 ** (cue.gain / 20);
  const fade = cue.dur ? 0.012 * RATE : 0;
  for (let i = 0; i < length && from + i < mix.length; i++) {
    const edge = fade ? Math.min(1, i / fade, (length - i) / fade) : 1;
    mix[from + i] += clip[((cue.dur ? penAt : 0) + i) % clip.length] * gain * edge;
  }
  if (cue.dur) penAt += length; // goresan berikutnya memakai bagian rekaman yang lain
}
writeFileSync(`${OUT}/adegan/suara.f32`, Buffer.from(mix.buffer));
ff("-i", `${OUT}/${name}.mp4`, "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", `${OUT}/adegan/suara.f32`,
  "-af", "volume=7dB,alimiter=limit=0.84:level=false", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-t", String(total), "-movflags", "+faststart", `${OUT}/${name}-suara.mp4`);
console.log(`Selesai: ${OUT}/${name}.mp4 dan ${OUT}/${name}-suara.mp4`);
