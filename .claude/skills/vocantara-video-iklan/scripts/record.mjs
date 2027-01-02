// Records a page frame by frame into an MP4 with a fake clock, so the real components
// (their setTimeout, CSS transitions and animations) come out smooth on any computer.
//
//   node record.mjs --url http://localhost:5199/video/index.html --out video.mp4 [--seconds 35]
//
// Without --seconds it records until the page sets `window.__videoDone = true` (at most 60 s).
// Other options: --fps 30, --frames <folder> (also keep one JPG per second), --chrome <path>.
// Needs puppeteer-core and ffmpeg-static in the folder it is run from, and Google Chrome.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

// Resolved from the folder you run this in, not from the skill's folder.
const require = createRequire(join(process.cwd(), "package.json"));
const puppeteer = require("puppeteer-core");
const ffmpegPath = require("ffmpeg-static");
const { values: opt } = parseArgs({
  options: {
    url: { type: "string" },
    out: { type: "string", default: "video.mp4" },
    seconds: { type: "string" },
    fps: { type: "string", default: "30" },
    frames: { type: "string" },
    chrome: { type: "string", default: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" },
  },
});
if (!opt.url) throw new Error("--url is required");
const fps = Number(opt.fps);
const maxFrames = Math.round(Number(opt.seconds ?? 60) * fps);
if (opt.frames) mkdirSync(opt.frames, { recursive: true });

const browser = await puppeteer.launch({ executablePath: opt.chrome, headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  // 1280x720 laid out, rendered at 1.5x = 1920x1080 with sharp text.
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem("theme", "light");
    const realFrame = window.requestAnimationFrame.bind(window);
    const start = Date.now();
    let now = 0;
    let nextId = 1;
    const timers = new Map();
    const add = (fn, ms, args, every) => {
      const id = nextId++;
      timers.set(id, { at: now + Math.max(0, Number(ms) || 0), fn, args, every });
      return id;
    };
    window.setTimeout = (fn, ms, ...args) => add(fn, ms, args);
    window.setInterval = (fn, ms, ...args) => add(fn, ms, args, Math.max(1, Number(ms) || 1));
    window.requestAnimationFrame = (fn) => add(() => fn(now), 1, []);
    window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = (id) => void timers.delete(id);
    Date.now = () => start + now;
    performance.now = () => now;
    // Same "random" order on every recording (WordQuiz shuffles its questions).
    let seed = 7;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const settle = () => new Promise((resolve) => realFrame(() => realFrame(resolve)));

    window.__advance = async (ms) => {
      const end = now + ms;
      for (;;) {
        const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        const [id, timer] = due;
        now = Math.max(now, timer.at);
        if (timer.every) timer.at = now + timer.every;
        else timers.delete(id);
        timer.fn(...timer.args);
        await Promise.resolve();
      }
      now = end;
      await settle();
      for (const animation of document.getAnimations()) {
        const next = Number(animation.currentTime ?? 0) + (animation.__held ? ms : 0);
        animation.__held = true;
        if (next >= Number(animation.effect?.getComputedTiming().endTime)) animation.finish();
        else {
          animation.pause();
          animation.currentTime = next;
        }
      }
      await settle();
      return window.__videoDone === true;
    };
  });

  await page.goto(opt.url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  const ffmpeg = spawn(
    ffmpegPath,
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-",
      "-vf", "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", opt.out],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const finished = new Promise((resolve, reject) => {
    ffmpeg.on("error", reject);
    ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  });

  let frame = 0;
  for (let done = false; frame < maxFrames && !done; frame++) {
    done = (await page.evaluate((ms) => window.__advance(ms), 1000 / fps)) && !opt.seconds;
    const image = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!ffmpeg.stdin.write(image)) await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
    if (opt.frames && frame % fps === 0) {
      writeFileSync(join(opt.frames, `${String(frame / fps).padStart(2, "0")}s.jpg`), image);
    }
  }
  ffmpeg.stdin.end();
  await finished;
  console.log(`${opt.out}: ${frame} frames, ${(frame / fps).toFixed(1)} s`);
} finally {
  await browser.close();
}
