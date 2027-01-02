import type { CSSProperties, ReactNode } from "react";
import type { CustomWord } from "../src/types/customVocabulary";

export const WORD: CustomWord = { id: "ad", word: "resilient", meaning: "tangguh", mastered: false, writeCount: 0, createdAt: 0 };
export const WORDS = [WORD];
export const noop = () => {};
export const never = () => false;

export type Box = [number, number, number, number];
/** Letak garis bagi kiri/kanan. 1260 = tanpa pembagian. */
export const SPLIT = 480;
export const NO_SPLIT = 1260;
export const MAC: Box = [518, 48, 1222, 672];

const move: CSSProperties = { transition: "left 500ms cubic-bezier(.45,0,.2,1), top 500ms cubic-bezier(.45,0,.2,1), opacity 300ms" };
const Diamond = ({ x, y }: { x: number; y: number }) => <span className="absolute w-[11px] h-[11px] rotate-45 bg-gray-300" style={{ left: x - 5, top: y - 5, ...move }} />;

/** Latar hero landing: bingkai garis tipis dan belah ketupat. Garis bagi dan garis perangkat bergeser halus saat nilainya berubah. */
export const Backdrop = ({ split, box }: { split: number; box: Box | null }) => {
  const line = "absolute bg-gray-300/80";
  const b = box ?? MAC;
  return (
    <div className="absolute inset-0 bg-white" aria-hidden="true">
      <div className="absolute inset-5 bg-gray-50" />
      <div className="absolute top-5 bottom-5 right-5 bg-gray-100" style={{ left: split, ...move }} />
      {[b[0], b[2]].map((x, i) => <span key={`x${i}`} className="absolute top-5 bottom-5 w-px bg-gray-300/50" style={{ left: x, opacity: box ? 1 : 0, ...move }} />)}
      {[b[1], b[3]].map((y, i) => <span key={`y${i}`} className="absolute right-5 h-px bg-gray-300/50" style={{ top: y, left: split === NO_SPLIT ? 20 : split, opacity: box ? 1 : 0, ...move }} />)}
      {[20, NO_SPLIT].map((x) => <span key={x} className={`${line} top-0 bottom-0 w-px`} style={{ left: x }} />)}
      <span className={`${line} top-0 bottom-0 w-px`} style={{ left: split, ...move, opacity: split === NO_SPLIT ? 0 : 1 }} />
      {[20, 700].map((y) => <span key={y} className={`${line} left-0 right-0 h-px`} style={{ top: y }} />)}
      {[20, NO_SPLIT].flatMap((x) => [20, 700].map((y) => <Diamond key={`${x}-${y}`} x={x} y={y} />))}
      {[20, 700].map((y) => <Diamond key={`s${y}`} x={split} y={y} />)}
    </div>
  );
};

export const MacWindow = ({ width, height, path = "/my-words", className = "", children }: { width: number; height: number; path?: string; className?: string; children: ReactNode }) => (
  <div className={`flex flex-col rounded-[14px] overflow-hidden bg-gray-100 ring-1 ring-black/15 shadow-[0_32px_70px_-12px_rgba(30,27,75,0.5)] ${className}`} style={{ width, height }}>
    <div className="h-[42px] shrink-0 bg-white border-b border-gray-200 flex items-center px-4 gap-2">
      {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="w-[13px] h-[13px] rounded-full" style={{ background: c }} />)}
      <span className="mx-auto w-[46%] h-[26px] rounded-md bg-gray-100 text-gray-500 text-[13px] flex items-center justify-center">vocantara-dev.vercel.app{path}</span>
      <span className="w-[55px]" />
    </div>
    <div className="flex-1 relative overflow-hidden flex items-center justify-center">{children}</div>
  </div>
);

export const Tablet = ({ width, height, className = "", children }: { width: number; height: number; className?: string; children: ReactNode }) => (
  <div className={`rounded-[38px] bg-neutral-900 p-[18px] ring-2 ring-neutral-500 shadow-[0_36px_70px_-14px_rgba(30,27,75,0.5)] relative ${className}`} style={{ width, height }}>
    <span className="absolute left-1/2 top-[6px] w-[6px] h-[6px] rounded-full bg-neutral-700" />
    <div className="w-full h-full rounded-[22px] bg-gray-100 overflow-hidden relative flex items-center justify-center">{children}</div>
  </div>
);

/** Ujung pen tepat di titik (0, 0) elemennya, badan miring ke kanan bawah. */
export const Pen = () => (
  <svg className="absolute overflow-visible" style={{ filter: "drop-shadow(-10px 14px 8px rgba(0,0,0,0.28))" }} width="1" height="1" aria-hidden="true">
    <g transform="rotate(-42)">
      <path d="M0,0 L-4,15 H4 Z" fill="#9ca3af" />
      <path d="M-4,15 L-11,46 H11 L4,15 Z" fill="#f3f4f6" />
      <rect x="-11" y="46" width="22" height="330" rx="3" fill="#ffffff" />
      <rect x="4" y="46" width="7" height="330" fill="#e5e7eb" />
      <rect x="-11" y="330" width="22" height="5" fill="#d1d5db" />
    </g>
  </svg>
);

/** `wait` = belum tampil; dimunculkan skrip adegan. */
export const Title = ({ id = "title", wait, children }: { id?: string; wait?: boolean; children: ReactNode }) => (
  <div className="absolute left-12 top-1/2 -translate-y-1/2">
    <h1 id={id} className="text-[50px] leading-[1.12] font-medium tracking-tight text-gray-900 whitespace-nowrap" style={{ opacity: wait ? 0 : 1 }}>{children}</h1>
  </div>
);
export const Scale = ({ width, by, children }: { width: number; by: number; children: ReactNode }) => (
  <div className="shrink-0" style={{ width, transform: `scale(${by})` }}>{children}</div>
);
/** Jendela Mac di kanan; `id="device"` untuk animasi masuk dan keluar. */
export const MacRight = ({ path, children }: { path?: string; children: ReactNode }) => (
  <div id="device" className="absolute left-[518px] top-12"><MacWindow width={704} height={624} path={path}>{children}</MacWindow></div>
);

export const Lines = ({ widths }: { widths: number[] }) => (
  <div className="space-y-[19px]">
    {widths.map((w, i) => <div key={i} className="h-[6px] rounded-full bg-gray-200/80" style={{ width: `${w}%` }} />)}
  </div>
);

