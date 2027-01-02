// Frame diam untuk storyboard: komponen asli dari src/, dibawa ke satu keadaan lalu difoto.
// Buka /video/storyboard/index.html?f=2b (daftar kode ada di `scripts` di bawah).
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MousePointer2 } from "lucide-react";
import { MemoryRouter } from "react-router-dom";
import "../../src/index.css";
import { Landing } from "../../src/pages/Landing";
import { HomeActions } from "../../src/components/home/HomeActions";
import { HomeProgressBar } from "../../src/components/home/HomeProgressBar";
import { AddWordForm } from "../../src/components/mywords/AddWordForm";
import { CustomWordCard } from "../../src/components/mywords/CustomWordCard";
import { WordQuiz } from "../../src/components/mywords/WordQuiz";
import { VocabularyCard } from "../../src/components/home/VocabularyCard";
import { sampleWords } from "../../src/components/landing/samples";
import { HandwritingPad } from "../../src/components/mywords/HandwritingPad";
import type { CustomWord } from "../../src/types/customVocabulary";
import type { Vocabulary } from "../../src/types/vocabulary";

const frame = new URLSearchParams(location.search).get("f") ?? "1a";
const scene = frame[0];
// Ungu di video dibuat indigo gelap lewat variabel tema Tailwind; src/ tidak disentuh.
const DARK_INDIGO = { 400: "#6366f1", 500: "#4338ca", 600: "#312e81", 700: "#2a2770", 800: "#1e1b4b" };
Object.entries(DARK_INDIGO).forEach(([shade, hex]) => document.documentElement.style.setProperty(`--color-indigo-${shade}`, hex));
localStorage.setItem("theme", "light"); // jangan ikut mode gelap komputer
localStorage.setItem("vocantaraLanguage", "id");
Math.random = () => 0.9; // soal quiz pertama selalu "tangguh" -> "resilient"

const WORD: CustomWord = { id: "ad", word: "resilient", meaning: "tangguh", mastered: false, writeCount: 0, createdAt: 0 };
const WORDS = [WORD];
const noop = () => {};
const never = () => false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
const guide = (name: string) => $(`[data-guide="${name}"]`);

const type = async (name: string, text: string) => {
  const input = guide(name) as HTMLInputElement;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  set.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await sleep(60);
};
const focus = (name: string) => guide(name).setAttribute("data-guide-focus", "");

/**
 * "resilient" dalam huruf cetak lepas, tiap huruf digambar sendiri (dua e dan dua i sengaja beda),
 * supaya terlihat seperti tulisan orang. Garis dasar y = 0. Isi: [goresan, x, geser y, putaran derajat].
 */
const HAND: [string[], number, number, number][] = [
  [["M1,-31 C2,-21 3,-10 3,1", "M3,-17 C6,-26 13,-33 21,-29"], 0, 0, -2],
  [["M2,-15 C9,-15 18,-17 23,-20 C23,-30 14,-34 7,-28 C-1,-21 0,-3 10,0 C16,2 22,-2 25,-6"], 25, 1, 1],
  [["M20,-28 C14,-34 4,-31 4,-24 C4,-16 19,-17 19,-8 C19,1 7,3 0,-3"], 56, 0, 3],
  [["M2,-29 C3,-19 2,-9 4,1", "M3,-42 C4,-43 5,-42 4,-40"], 84, -1, 0],
  [["M4,-63 C2,-43 2,-20 4,-4 C5,1 8,1 11,-1"], 97, 1, 2],
  [["M3,-28 C2,-18 3,-8 3,0", "M4,-40 C6,-42 7,-40 5,-38"], 115, 0, 3],
  [["M1,-14 C8,-13 17,-15 21,-19 C21,-29 11,-32 5,-26 C-2,-18 1,-1 11,0 C16,1 20,-1 24,-5"], 127, -1, -2],
  [["M2,-29 C4,-19 3,-9 4,1", "M4,-16 C8,-25 15,-31 20,-28 C26,-24 22,-9 25,0"], 158, 0, 0],
  [["M9,-50 C7,-34 7,-17 9,-5 C10,1 16,1 20,-3", "M-3,-31 C5,-32 13,-34 22,-34"], 190, 1, 2],
];
type Point = [number, number];
/** `part` = seberapa banyak yang sudah ditulis (0..1). */
const ink = (x0: number, y0: number, k: number, part = 1): Point[][] => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const all = HAND.flatMap(([strokes, dx, dy, deg]) =>
    strokes.map((d) => {
      path.setAttribute("d", d);
      const len = path.getTotalLength();
      const steps = Math.max(2, Math.ceil(len / 1.5));
      const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      return Array.from({ length: steps + 1 }, (_, i): Point => {
        const p = path.getPointAtLength((len * i) / steps);
        const [x, y] = [dx + p.x * cos - p.y * sin, dy + p.x * sin + p.y * cos];
        return [x0 + (x - y * 0.06) * k, y0 + (y - x * 0.012) * k];
      });
    }),
  );
  let left = Math.round(all.reduce((n, stroke) => n + stroke.length, 0) * part);
  return all.flatMap((stroke) => {
    const shown = stroke.slice(0, Math.max(0, left));
    left -= stroke.length;
    return shown.length > 1 ? [shown] : [];
  });
};

// Tanpa jaringan: pengenal tulisan tangan dijawab dengan data contoh.
window.fetch = async () => (frame === "5b" && (await sleep(60000)), new Response(JSON.stringify(["SUCCESS", [["x", ["resilient"]]]])));
Element.prototype.setPointerCapture = () => {}; // pointer buatan tidak bisa di-capture

/** Menulis di HandwritingPad asli; mengembalikan titik layar terakhir (ujung pen). */
const handwrite = (part = 1, k = 1.22): Point => {
  const canvas = $("canvas");
  const box = canvas.getBoundingClientRect();
  const sx = box.width / canvas.offsetWidth;
  const sy = box.height / canvas.offsetHeight;
  const fire = (kind: string, [x, y]: Point) =>
    // Pad menggambar y tanpa skala induknya, jadi y dikirim dalam piksel lokal.
    canvas.dispatchEvent(new PointerEvent(kind, { bubbles: true, pointerId: 1, clientX: box.left + x * sx, clientY: box.top + y }));
  let last: Point = [0, 0];
  for (const stroke of ink(62, 90, k, part)) {
    fire("pointerdown", stroke[0]);
    stroke.slice(1).forEach((p) => fire("pointermove", p));
    last = stroke[stroke.length - 1];
    fire("pointerup", last);
  }
  return [box.left + last[0] * sx, box.top + last[1] * sy];
};
const penMode = async () => {
  // Di penutup, pad di tablet sudah tampil; di adegan 4 kartu dipindah ke mode pen dulu.
  if (scene === "5") $('button[title="Tulis dengan pen"]').click();
  await sleep(250);
};
const toQuestion = async () => {
  guide("flip").click();
  await sleep(100);
  guide("remember").click();
  await sleep(400);
};
const answerRight = async () => {
  await type("answer", "resilient");
  guide("check").click();
  await sleep(700);
  return guide("check");
};

/** Membawa komponen ke keadaan frame ini; mengembalikan yang ditunjuk kursor (elemen) atau pen (titik). */
const scripts: Record<string, () => Promise<HTMLElement | Point | null>> = {
  "1a": async () => null,
  "1b": async () => null,
  "1c": async () => $("[data-word]"),
  "2a": async () => $("[data-app]"),
  "2b": async () => $('a[href="/my-words"]'),
  "2c": async () => $('[data-guide="word"]'),
  "3a": async () => (focus("word"), await type("word", "resil"), guide("word")),
  "3b": async () => (await type("word", "resilient"), await sleep(2300), guide("meaning")),
  "3c": async () => {
    await type("word", "resilient");
    await sleep(3700);
    $("[data-page]").style.transform = "translateY(-389px)"; // halaman digulir ke kartu latihan
    await sleep(100);
    return guide("write");
  },
  "4a": async () => {
    await type("write", "resiliant");
    (guide("write") as HTMLInputElement).form!.requestSubmit();
    await sleep(300);
    return guide("write");
  },
  "4b": async () => {
    for (let i = 0; i < 2; i++) (await type("write", "resilient"), await sleep(900));
    focus("write");
    await type("write", "resili");
    await sleep(600);
    return guide("write");
  },
  "4c": async () => {
    for (let i = 0; i < 3; i++) (await type("write", "resilient"), await sleep(i < 2 ? 900 : 200));
    return guide("write");
  },
  "5a": async () => (await penMode(), handwrite(0.42)),
  "5b": async () => {
    await penMode();
    const tip = handwrite();
    await sleep(900); // "Membaca tulisan..."
    return tip;
  },
  "5c": async () => {
    await penMode();
    const [x, y] = handwrite();
    await sleep(1400);
    return [x + 50, y + 40];
  },
  "6a": async () => guide("flip"),
  "6b": async () => (guide("flip").click(), await sleep(1000), guide("remember")),
  "7a": async () => {
    await toQuestion();
    const zap = $('button[aria-label^="Lihat contekan"]');
    zap.style.opacity = "1"; // sama dengan tampilan hover aslinya
    await sleep(100);
    return zap;
  },
  "7b": async () => {
    await toQuestion();
    $('button[aria-label^="Lihat contekan"]').click();
    await sleep(500);
    return $('[role="status"]');
  },
  "7c": async () => {
    await toQuestion();
    $('button[aria-label^="Lihat contekan"]').click();
    await sleep(300);
    return answerRight();
  },
  "8": async () => null,
  "9a": async () => (await sleep(5300), null), // kartu hero sedang menulis sendiri
  "9b": async () => {
    $('[data-tablet] button[title="Tulis dengan pen"]').click();
    await sleep(250);
    return handwrite();
  },
};

/** Belah ketupat kecil di pertemuan garis, seperti `Divider` di Landing.tsx. */
const Diamond = ({ x, y }: { x: number; y: number }) => (
  <span className="absolute w-[11px] h-[11px] rotate-45 bg-gray-300" style={{ left: x - 5, top: y - 5 }} />
);
const SPLIT = 480;
/** Latar hero landing: bingkai garis tipis, kiri gray-50, kanan gray-100. `box` = tepi perangkat yang garisnya diteruskan. */
const HeroFrame = ({ split = SPLIT, box }: { split?: number | null; box?: [number, number, number, number] }) => {
  const line = "absolute bg-gray-300/80";
  return (
    <div className="absolute inset-0 bg-white" aria-hidden="true">
      <div className="absolute inset-5 bg-gray-50" />
      {split !== null && <div className="absolute top-5 bottom-5 right-5 bg-gray-100" style={{ left: split }} />}
      {box && (
        <>
          {[box[0], box[2]].map((x) => <span key={x} className="absolute top-5 bottom-5 w-px bg-gray-300/50" style={{ left: x }} />)}
          {[box[1], box[3]].map((y) => <span key={y} className="absolute right-5 h-px bg-gray-300/50" style={{ top: y, left: split ?? 20 }} />)}
        </>
      )}
      {[20, 1260, ...(split !== null ? [split] : [])].map((x) => <span key={x} className={`${line} top-0 bottom-0 w-px`} style={{ left: x }} />)}
      {[20, 700].map((y) => <span key={y} className={`${line} left-0 right-0 h-px`} style={{ top: y }} />)}
      {[20, 1260, ...(split !== null ? [split] : [])].flatMap((x) => [20, 700].map((y) => <Diamond key={`${x}-${y}`} x={x} y={y} />))}
    </div>
  );
};

const MacWindow = ({ width, height, path = "/my-words", className = "", children }: { width: number; height: number; path?: string; className?: string; children: ReactNode }) => (
  <div className={`flex flex-col rounded-[14px] overflow-hidden bg-gray-100 ring-1 ring-black/15 shadow-[0_32px_70px_-12px_rgba(30,27,75,0.5)] ${className}`} style={{ width, height }}>
    <div className="h-[42px] shrink-0 bg-white border-b border-gray-200 flex items-center px-4 gap-2">
      {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="w-[13px] h-[13px] rounded-full" style={{ background: c }} />)}
      <span className="mx-auto w-[46%] h-[26px] rounded-md bg-gray-100 text-gray-500 text-[13px] flex items-center justify-center">vocantara-dev.vercel.app{path}</span>
      <span className="w-[55px]" />
    </div>
    <div className="flex-1 relative overflow-hidden flex items-center justify-center">{children}</div>
  </div>
);

const Tablet = ({ width, height, className = "", children }: { width: number; height: number; className?: string; children: ReactNode }) => (
  <div className={`rounded-[38px] bg-neutral-900 p-[18px] ring-2 ring-neutral-500 shadow-[0_36px_70px_-14px_rgba(30,27,75,0.5)] relative ${className}`} style={{ width, height }}>
    <span className="absolute left-1/2 top-[6px] w-[6px] h-[6px] rounded-full bg-neutral-700" />
    <div className="w-full h-full rounded-[22px] bg-gray-100 overflow-hidden relative flex items-center justify-center">{children}</div>
  </div>
);

/** Ujung pen tepat di (x, y), badan miring ke kanan bawah. */
const Pen = ({ x, y }: { x: number; y: number }) => (
  <svg className="absolute overflow-visible" style={{ left: x, top: y, filter: "drop-shadow(-10px 14px 8px rgba(0,0,0,0.28))" }} width="1" height="1" aria-hidden="true">
    <g transform="rotate(-42)">
      <path d="M0,0 L-4,15 H4 Z" fill="#9ca3af" />
      <path d="M-4,15 L-11,46 H11 L4,15 Z" fill="#f3f4f6" />
      <rect x="-11" y="46" width="22" height="330" rx="3" fill="#ffffff" />
      <rect x="4" y="46" width="7" height="330" fill="#e5e7eb" />
      <rect x="-11" y="330" width="22" height="5" fill="#d1d5db" />
    </g>
  </svg>
);

const Title = ({ children }: { children: ReactNode }) => (
  <h1 className="absolute left-12 top-1/2 -translate-y-1/2 text-[50px] leading-[1.12] font-medium tracking-tight text-gray-900 whitespace-nowrap">{children}</h1>
);
const Scale = ({ width, by, children }: { width: number; by: number; children: ReactNode }) => (
  <div className="shrink-0" style={{ width, transform: `scale(${by})` }}>{children}</div>
);
const MacScene = ({ title, path, children }: { title: ReactNode; path?: string; children: ReactNode }) => (
  <div className="h-full relative">
    <HeroFrame box={[518, 48, 1222, 672]} />
    <Title>{title}</Title>
    <MacWindow width={704} height={624} path={path} className="absolute left-[518px] top-12">{children}</MacWindow>
  </div>
);

const Lines = ({ widths }: { widths: number[] }) => (
  <div className="space-y-[19px]">
    {widths.map((w, i) => <div key={i} className="h-[6px] rounded-full bg-gray-200/80" style={{ width: `${w}%` }} />)}
  </div>
);

/** Buku terbuka yang sederhana: dua halaman putih melengkung, lipatan lembut, sampul tipis. */
// Buku 3D: sampul tertutup (1a), membuka (1b), kamera mendekat ke kalimat (1c).
// Dibuat besar lalu dikecilkan supaya teks tetap tajam; animasinya nanti tinggal transisi antar-pose ini.
const POSE: Record<string, { book: string; cover: number; hinge: number; leaf: number; thick: number }> = {
  "1a": { book: "translate(210px,178px) scale3d(.4,.4,.4) rotateX(4deg) rotateY(-28deg) rotateZ(2deg)", cover: 0, hinge: 104, leaf: 0, thick: 100 },
  "1b": { book: "translate(345px,178px) scale3d(.4,.4,.4) rotateX(4deg) rotateY(-12deg)", cover: -142, hinge: 50, leaf: -112, thick: 100 },
  "1c": { book: "translate(210px,170px)", cover: -180, hinge: 0, leaf: -180, thick: 8 },
};
const Book = () => {
  const pose = POSE[frame] ?? POSE["1a"];
  const found = frame === "1c";
  const { thick } = pose;
  const face = "absolute inset-0 [backface-visibility:hidden]";
  return (
    <div className="h-full relative overflow-hidden">
      <HeroFrame split={null} />
      <h1 className="absolute z-10 top-[52px] inset-x-0 text-center text-[50px] leading-tight font-medium tracking-tight text-gray-900">Ketemu kata yang nggak kamu ngerti?</h1>
      <div className="absolute inset-0" style={{ perspective: 2200, perspectiveOrigin: "50% 50%" }}>
        <div className="absolute left-0 top-0 w-[860px] h-[1160px] [transform-style:preserve-3d]" style={{ transform: pose.book, transformOrigin: found ? "0 0" : "50% 0" }}>
          {/* sampul belakang dan bayangan */}
          <div className="absolute inset-0 rounded-r-[22px] bg-indigo-700" style={{ boxShadow: "50px 70px 110px rgba(30,27,75,.38)" }} />
          {/* tepi kertas di sisi kanan */}
          {frame === "1a" && <div className="absolute top-[14px] bottom-[14px] right-[14px]" style={{ width: thick, transformOrigin: "100% 50%", transform: "rotateY(90deg)", background: "repeating-linear-gradient(90deg,#f9fafb 0 5px,#d1d5db 5px 7px)" }} />}
          {/* halaman kanan */}
          <div className="absolute top-[14px] bottom-[14px] left-0 right-[14px] rounded-r-[12px] bg-white" style={{ transform: `translateZ(${thick}px)`, backgroundImage: "linear-gradient(90deg,#d1d5db 0,#f3f4f6 4%,#fff 13%)" }}>
            <div className="absolute left-[110px] right-[80px] top-[64px]">
              <p className="font-serif text-[25px] text-gray-400 mb-8">Chapter Seven</p>
              <Lines widths={[100, 62]} />
              <p className="font-serif text-[62px] leading-[1.4] text-gray-900 my-10 whitespace-nowrap">
                <span data-start>She</span> stayed{" "}
                <span data-word className="relative inline-block">
                  {found && <span className="absolute -inset-x-2 top-[12px] bottom-[6px] -rotate-1 rounded-[3px_9px_4px_8px] bg-yellow-300" />}
                  <span className="relative">resilient</span>
                  {found && (
                    <span className="absolute -top-7 -right-12 w-14 h-14 rounded-full bg-indigo-600 text-white font-sans text-[32px] font-semibold flex items-center justify-center leading-none shadow-lg">?</span>
                  )}
                </span>
                <br />through every storm.
              </p>
              <Lines widths={[100, 94, 98, 90, 97, 93, 99, 91, 96, 58, 100, 95, 92, 98, 90, 97, 94, 99, 72]} />
            </div>
          </div>
          {/* selembar halaman yang ikut membuka */}
          {frame !== "1a" && (
            <div className="absolute top-[14px] bottom-[14px] left-0 right-[14px] [transform-style:preserve-3d]" style={{ transformOrigin: "0 50%", transform: `translateZ(${thick + 2}px) rotateY(${pose.leaf}deg)` }}>
              <div className={`${face} rounded-r-[12px]`} style={{ background: "linear-gradient(90deg,#d1d5db,#f9fafb 20%,#fff)" }} />
              <div className={`${face} rounded-l-[12px]`} style={{ transform: "rotateY(180deg)", background: "linear-gradient(270deg,#d1d5db,#f3f4f6 12%,#fff 45%,#f3f4f6)" }} />
            </div>
          )}
          {/* sampul depan */}
          <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transformOrigin: "0 50%", transform: `translateZ(${pose.hinge}px) rotateY(${pose.cover}deg)` }}>
            <div className={`${face} rounded-r-[22px] rounded-l-[8px] bg-indigo-600 text-white`} style={{ backgroundImage: "linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.12) 3.5%,rgba(0,0,0,.22) 6.5%,transparent 9%,rgba(255,255,255,.07) 60%,transparent)" }}>
              <div className="absolute left-[130px] right-[80px] top-[130px]">
                <p className="font-serif text-[118px] leading-[1.08] tracking-tight">Through<br />Every<br />Storm</p>
                <span className="block mt-16 w-[110px] h-[8px] rounded-full bg-yellow-300" />
              </div>
              <p className="absolute left-[130px] bottom-[110px] font-serif text-[44px] text-indigo-200">A novel</p>
            </div>
            <div className={`${face} rounded-l-[22px] bg-indigo-700`} style={{ transform: "rotateY(180deg)" }}>
              <div className="absolute inset-[18px] right-0 rounded-l-[10px] bg-indigo-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const extra = (id: string, word: string, pronunciation: string, meaning: string, example: string): Vocabulary =>
  ({ id, word, partOfSpeech: "adjective", pronunciation, meaning, example }) as Vocabulary;
const FIVE: Vocabulary[] = [
  extra("kind", "kind", "/kaɪnd/", "Friendly and caring about other people.", "It was kind of you to help."),
  ...sampleWords,
  extra("curious", "curious", "/ˈkjʊəriəs/", "Wanting to know or learn about something.", "He is curious about the world."),
];

const Cards = () => (
  <div className="h-full relative overflow-hidden">
    <HeroFrame split={null} box={[60, 178, 1220, 672]} />
    <h1 className="relative pt-10 text-center text-[50px] leading-[1.12] font-medium tracking-tight text-gray-900">
      Butuh kata baru?<br />Sekali klik, dapat 5
    </h1>
    <MacWindow width={1160} height={494} path="/app" className="absolute left-[60px] top-[178px]">
      <div className="absolute top-5 left-1/2 flex gap-3 w-[1318px] origin-top" style={{ transform: "translateX(-50%) scale(0.86)" }}>
        {FIVE.map((item) => (
          <div key={item.id} className="w-[254px] shrink-0">
            <VocabularyCard item={item} filterInfo={null} onDelete={noop} onTranslatePart={noop} translating={{}} translations={{}} practiceInput="" onPracticeInputChange={noop} />
          </div>
        ))}
      </div>
    </MacWindow>
  </div>
);

/** Penutup: susunan hero landing page. Kiri teks, kanan tablet dengan kartu latihan asli. */
const Closing = () => (
  <div className="h-full relative overflow-hidden">
    <HeroFrame split={640} />
    <div className="absolute left-16 top-[104px] w-[560px]">
      <div className="flex items-center gap-3">
        <img src="/vocantara_logo.png" alt="" className="h-12" />
        <span className="text-[30px] font-bold text-indigo-600">Vocantara</span>
      </div>
      <h1 className="mt-10 text-[64px] leading-[1.08] font-medium tracking-tight text-gray-900">Hafal kosakata<br />Inggris lewat<br />menulis</h1>
      <div className="mt-10 inline-flex items-center h-[62px] px-7 rounded-lg bg-indigo-600 text-white text-[27px] font-semibold">vocantara-dev.vercel.app</div>
      <p className="mt-4 text-[23px] text-gray-600">Coba sekarang, tanpa login</p>
    </div>
    <div className="absolute left-[641px] top-[21px] w-[619px] h-[679px] overflow-hidden">
      <Tablet width={556} height={476} className="!absolute left-[32px] top-[101px]">
        <div data-tablet className="w-[420px] shrink-0" style={{ transform: "scale(1.16)" }}>
          <CustomWordCard demo item={{ ...WORD, writeCount: 2 }} onDelete={noop} onWriteCorrect={noop} />
        </div>
      </Tablet>
    </div>
  </div>
);

/** Landing page asli di dalam jendela; kartu latihan di hero-nya menulis sendiri. */
const LandingHero = () => (
  <div className="h-full relative">
    <HeroFrame split={null} box={[60, 44, 1220, 676]} />
    <MacWindow width={1160} height={632} path="" className="absolute left-[60px] top-11">
      <div className="absolute left-0 top-0 w-[1280px] origin-top-left" style={{ transform: "scale(0.90625)" }}><Landing /></div>
    </MacWindow>
  </div>
);

/** Ikon aplikasi asli dari public/. */
const AppIcon = () => (
  <div className="h-full relative">
    <HeroFrame box={[740, 190, 1000, 450]} />
    <Title>Catat di<br />Vocantara</Title>
    <div data-app className="absolute left-[740px] top-[190px] w-[260px]">
      <img src="/web-app-manifest-512x512.png" alt="" className="w-[260px] h-[260px] rounded-[58px] shadow-[0_34px_60px_-14px_rgba(30,27,75,0.6)] ring-1 ring-black/10" />
      <p className="mt-7 text-center text-[30px] font-medium text-gray-900">Vocantara</p>
    </div>
  </div>
);

/** Halaman utama dari komponen aslinya. */
const HomePage = () => (
  <div className="absolute left-0 top-0 origin-top-left" style={{ width: 838, transform: "scale(0.84)" }}>
    <HomeActions loading={false} onGenerate={noop} onClear={noop} />
    <HomeProgressBar progressWords={12} progressLevel={1} progressPercent={40} levelThresholds={[0, 30, 60]} />
    <div className="grid grid-cols-3 gap-3 px-5">
      {sampleWords.map((item) => (
        <VocabularyCard key={item.id} item={item} filterInfo={null} onDelete={noop} onTranslatePart={noop} translating={{}} translations={{}} practiceInput="" onPracticeInputChange={noop} />
      ))}
    </div>
  </div>
);

const Frame = () => {
  const [item, setItem] = useState(scene === "5" ? { ...WORD, writeCount: 2 } : WORD);
  const [saved, setSaved] = useState(false);
  const [pen, setPen] = useState<Point | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    stage.current!.inert = true;
    void (async () => {
      await document.fonts.ready;
      await sleep(300);
      const target = await scripts[frame]();
      if (Array.isArray(target)) setPen(target);
      else if (target) {
        const b = target.getBoundingClientRect();
        setCursor({ x: b.left + b.width * (scene === "1" ? 0.55 : 0.62), y: b.top + b.height * (scene === "1" ? 0.85 : 0.6) });
      }
      await sleep(60);
      (window as unknown as { __ready: boolean }).__ready = true;
    })();
  }, []);
  return (
    <div ref={stage} className="relative w-[1280px] h-[720px] overflow-hidden">
      {scene === "1" && <Book />}
      {frame === "2a" && <AppIcon />}
      {frame === "2b" && <MacScene title={<>Buka menu<br />Kata Saya</>} path="/app"><HomePage /></MacScene>}
      {(frame === "2c" || scene === "3") && (
        <MacScene title={scene === "2" ? <>Buka menu<br />Kata Saya</> : <>Catat. Artinya<br />terisi otomatis.</>}>
          <div data-page className="absolute inset-x-0 top-0 flex flex-col items-center">
            {/* Halaman Kata Saya: progres, form, lalu kartu latihan di bawahnya. */}
            <div className="w-full h-[120px]"><HomeProgressBar progressWords={12} progressLevel={1} progressPercent={40} levelThresholds={[0, 30, 60]} /></div>
            <div className="w-[490px] h-[470px] origin-top" style={{ transform: "scale(1.24)" }}>
              <AddWordForm demoTranslation="tangguh" isDuplicate={never} onAdd={async () => setSaved(true)} />
            </div>
            {saved && (
              <div className="pop-in w-[420px] origin-top" style={{ marginTop: 20 }}>
                <div className="origin-top" style={{ transform: "scale(1.3)" }}>
                  <CustomWordCard demo item={WORD} onDelete={noop} onWriteCorrect={noop} />
                </div>
              </div>
            )}
          </div>
        </MacScene>
      )}
      {scene === "4" && (
        <MacScene title={<>Tulis ulang sampai<br />3 kali benar</>}>
          <Scale width={420} by={1.48}>
            <CustomWordCard demo item={item} onDelete={noop} onWriteCorrect={() => setItem((p) => ({ ...p, writeCount: p.writeCount + 1 }))} />
          </Scale>
        </MacScene>
      )}
      {scene === "5" && (
        <div className="h-full relative">
          <HeroFrame box={[508, 65, 1232, 655]} />
          <Title>Pakai iPad?<br />Tulis pakai pen</Title>
          <Tablet width={724} height={590} className="!absolute left-[508px] top-[65px]">
            <Scale width={450} by={1.36}>
              <CustomWordCard demo item={item} onDelete={noop} onWriteCorrect={() => setItem((p) => ({ ...p, writeCount: p.writeCount + 1 }))} />
            </Scale>
          </Tablet>
        </div>
      )}
      {(scene === "6" || scene === "7") && (
        <MacScene title={scene === "6" ? <>Uji ingatanmu<br />lewat quiz</> : <>Lupa? Klik petir,<br />lihat contekan</>}>
          <Scale width={560} by={1.04}>
            <div className="relative h-[556px] [&>.fixed]:bg-transparent [&>.fixed]:backdrop-blur-none [&>.fixed]:p-0">
              <WordQuiz words={WORDS} onFinish={noop} onClose={noop} />
            </div>
          </Scale>
        </MacScene>
      )}
      {scene === "8" && <Cards />}
      {frame === "9a" && <LandingHero />}
      {frame === "9b" && <Closing />}
      {pen && <Pen x={pen[0]} y={pen[1]} />}
      {cursor && frame === "7a" && (
        <span className="absolute w-[84px] h-[84px] rounded-full border-[5px] border-yellow-400 -translate-x-1/2 -translate-y-1/2" style={{ left: cursor.x - 4, top: cursor.y - 4 }} />
      )}
      {cursor && <MousePointer2 size={38} className="absolute fill-gray-900 text-white drop-shadow-md" style={{ left: cursor.x, top: cursor.y }} />}
    </div>
  );
};

createRoot(document.getElementById("root")!).render(<MemoryRouter><Frame /></MemoryRouter>);
