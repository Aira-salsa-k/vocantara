import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Loader2 } from "lucide-react";

/** One stroke = [xs, ys, timestamps] (format used by the recognizer). */
type Stroke = [number[], number[], number[]];

interface HandwritingPadProps {
  /** Called with the recognizer's candidates (best first) after the user pauses writing. */
  onRecognized: (candidates: string[]) => boolean | void;
  language?: string;
  height?: number;
  /** Called when the user taps the eraser. */
  onClear?: () => void;
  /** Show the "Terbaca: …" line (off when the parent shows the result itself). */
  showGuess?: boolean;
  hint?: string;
}

const RECOGNIZE_DELAY_MS = 700;

/**
 * Recognises handwriting. Uses the browser's built-in Handwriting Recognition API when it exists
 * (ChromeOS / some Chrome builds), otherwise Google's public handwriting endpoint.
 */
const recognize = async (strokes: Stroke[], width: number, height: number, language: string) => {
  const nav = navigator as Navigator & {
    createHandwritingRecognizer?: (c: { languages: string[] }) => Promise<any>;
  };
  if (nav.createHandwritingRecognizer) {
    try {
      const recognizer = await nav.createHandwritingRecognizer({ languages: [language] });
      const drawing = recognizer.startDrawing({ recognitionType: "text" });
      strokes.forEach(([xs, ys, ts]) => {
        const stroke = new (window as any).HandwritingStroke();
        xs.forEach((x, i) => stroke.addPoint({ x, y: ys[i], t: ts[i] }));
        drawing.addStroke(stroke);
      });
      const results: { text: string }[] = await drawing.getPrediction();
      drawing.clear();
      recognizer.finish();
      if (results.length > 0) return results.map((r) => r.text);
    } catch {
      // fall through to the web service
    }
  }

  const res = await fetch(
    "https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        options: "enable_pre_space",
        requests: [
          {
            writing_guide: { writing_area_width: width, writing_area_height: height },
            ink: strokes,
            language,
          },
        ],
      }),
    },
  );
  const data = await res.json();
  if (data?.[0] !== "SUCCESS") return [];
  return (data[1]?.[0]?.[1] ?? []) as string[];
};

export const HandwritingPad: React.FC<HandwritingPadProps> = ({
  onRecognized,
  language = "en",
  height = 140,
  onClear,
  showGuess = true,
  hint = "Tulis dengan pen atau jari di area ini",
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [busy, setBusy] = useState(false);
  const [guess, setGuess] = useState("");
  const [error, setError] = useState("");

  const getCtx = () => canvasRef.current?.getContext("2d") ?? null;

  // Match the canvas resolution to its displayed size (sharp lines on retina screens).
  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const { width } = canvas.getBoundingClientRect();
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = getCtx();
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    strokesRef.current = [];
  }, [height]);

  useEffect(() => {
    resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      clearTimeout(timerRef.current);
    };
  }, [resize]);

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = getCtx();
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current = [];
    setGuess("");
    setError("");
  };

  const runRecognition = async () => {
    const canvas = canvasRef.current;
    if (!canvas || strokesRef.current.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const { width } = canvas.getBoundingClientRect();
      const candidates = await recognize(strokesRef.current, width, height, language);
      setGuess(candidates[0] ?? "");
      if (onRecognized(candidates) === true) clear();
    } catch {
      setError("Gagal mengenali tulisan. Periksa koneksi internet.");
    } finally {
      setBusy(false);
    }
  };

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    clearTimeout(timerRef.current);
    drawingRef.current = true;
    if (strokesRef.current.length === 0) startTimeRef.current = Date.now();
    const { x, y } = point(e);
    strokesRef.current.push([[x], [y], [Date.now() - startTimeRef.current]]);
    const ctx = getCtx();
    if (!ctx) return;
    // Read the theme on every stroke so toggling dark mode is reflected immediately.
    ctx.strokeStyle = document.documentElement.classList.contains("dark") ? "#e5e5e5" : "#262626";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const { x, y } = point(e);
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    stroke[0].push(x);
    stroke[1].push(y);
    stroke[2].push(Date.now() - startTimeRef.current);
    const ctx = getCtx();
    ctx?.lineTo(x, y);
    ctx?.stroke();
  };

  const onPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    timerRef.current = setTimeout(() => void runRecognition(), RECOGNIZE_DELAY_MS);
  };

  return (
    <div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          style={{ height, touchAction: "none" }}
          className="w-full rounded-xl border border-dashed border-gray-300 dark:border-neutral-600 bg-gray-50 dark:bg-neutral-900/50 cursor-crosshair"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        />
        <div className="pointer-events-none absolute left-4 right-4 bottom-8 border-b border-gray-200 dark:border-neutral-700" />
        <button
          type="button"
          onClick={() => {
            clear();
            onClear?.();
          }}
          className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/80 dark:bg-neutral-800/80 text-gray-500 hover:text-red-500 shadow-sm"
          title="Hapus tulisan"
        >
          <Eraser size={15} />
        </button>
      </div>
      <div className="mt-1.5 min-h-[1.25rem] text-xs text-gray-500 dark:text-neutral-400 flex items-center gap-1.5">
        {busy ? (
          <>
            <Loader2 className="w-3 h-3 animate-spin" /> Membaca tulisan...
          </>
        ) : error ? (
          <span className="text-red-500">{error}</span>
        ) : guess && showGuess ? (
          <>
            Terbaca: <b className="text-gray-700 dark:text-neutral-200">{guess}</b>
          </>
        ) : (
          hint
        )}
      </div>
    </div>
  );
};
