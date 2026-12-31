import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Keyboard, PenLine, X } from "lucide-react";
import type { CustomWord } from "../../types/customVocabulary";
import { normalizeText } from "../../hooks/useCustomVocabulary";
import { HandwritingPad } from "./HandwritingPad";

export const WRITE_TARGET = 3;
/** How long a correct word stays in the field before it is cleared for the next try. */
const SHOW_CORRECT_MS = 700;
const INPUT_MODE_KEY = "vocantaraWriteMode";

type InputMode = "keyboard" | "pen";

interface CustomWordCardProps {
  item: CustomWord;
  onDelete: (id: string) => void;
  onWriteCorrect: (id: string) => void;
  /** Guide demo: always start in keyboard mode, whatever the user's saved setting. */
  demo?: boolean;
}

export const CustomWordCard: React.FC<CustomWordCardProps> = ({ item, onDelete, onWriteCorrect, demo }) => {
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [mode, setMode] = useState<InputMode>(
    () => (!demo && (localStorage.getItem(INPUT_MODE_KEY) as InputMode)) || "keyboard",
  );
  const feedbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Set while a correct word is still showing in the field. */
  const clearTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const count = Math.min(item.writeCount, WRITE_TARGET);
  const writeDone = item.writeCount >= WRITE_TARGET;
  const target = normalizeText(item.word);

  useEffect(
    () => () => {
      clearTimeout(feedbackTimer.current);
      clearTimeout(clearTimer.current);
    },
    [],
  );

  const switchMode = (next: InputMode) => {
    setMode(next);
    localStorage.setItem(INPUT_MODE_KEY, next);
    setFeedback(null);
  };

  const showFeedback = (value: "correct" | "wrong") => {
    setFeedback(value);
    clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => setFeedback(null), 1800);
  };

  const markCorrect = () => {
    showFeedback("correct");
    clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => {
      clearTimer.current = undefined;
      setInput("");
    }, SHOW_CORRECT_MS);
    onWriteCorrect(item.id);
  };

  // Keyboard: submits by itself the moment the spelling is right.
  const handleChange = (typed: string) => {
    let value = typed;
    if (clearTimer.current !== undefined) {
      // Already typing the next try: drop the finished word instead of making the user wait.
      clearTimeout(clearTimer.current);
      clearTimer.current = undefined;
      if (typed.startsWith(input)) value = typed.slice(input.length);
      else if (input.startsWith(typed)) value = "";
    }
    setInput(value);
    setFeedback(null);
    if (normalizeText(value) === target) markCorrect();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || clearTimer.current !== undefined) return;
    if (normalizeText(input) === target) markCorrect();
    else showFeedback("wrong");
  };

  // Pen: submits by itself as soon as any recognised candidate matches.
  const handleRecognized = (candidates: string[]) => {
    if (candidates.some((c) => normalizeText(c) === target)) {
      markCorrect();
      return true; // clears the pad
    }
    if (candidates.length > 0) showFeedback("wrong");
    return false;
  };

  return (
    <div
      className={`bg-white dark:bg-neutral-800 rounded-xl border shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col ${
        item.mastered
          ? "border-lime-200 dark:border-lime-900/60"
          : "border-gray-100 dark:border-neutral-700"
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-white break-words">{item.word}</h3>
        <div className="flex items-center gap-1 shrink-0">
          {item.mastered && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[0.65rem] font-bold rounded-full uppercase bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300">
              <CheckCircle2 className="w-3 h-3" /> Dikuasai
            </span>
          )}
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="p-1.5 text-gray-400 dark:text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/50 rounded-full transition"
            title="Hapus kata ini"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-dashed border-gray-200 dark:border-neutral-600 px-3 py-2 text-sm">
        <span className="font-medium text-gray-500 dark:text-neutral-400">Arti</span>
        {/* Hidden = font colour equals the card background (bg-white / dark:bg-neutral-800). */}
        <span
          className={`font-semibold transition-colors duration-300 ${
            hideMeaning
              ? "text-white dark:text-neutral-800 select-none"
              : "text-gray-800 dark:text-neutral-100"
          }`}
        >
          {item.meaning}
        </span>
        <button
          type="button"
          onClick={() => setHideMeaning((v) => !v)}
          className="ml-auto text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-300"
          title={hideMeaning ? "Tampilkan arti" : "Sembunyikan arti"}
        >
          {hideMeaning ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 dark:border-neutral-700">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-semibold text-gray-600 dark:text-neutral-300">Latihan tulis</span>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-gray-100 dark:bg-neutral-700 p-0.5">
              {(["keyboard", "pen"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  title={m === "keyboard" ? "Ketik" : "Tulis dengan pen"}
                  className={`p-1 rounded-md transition ${
                    mode === m
                      ? "bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-300 shadow-sm"
                      : "text-gray-400"
                  }`}
                >
                  {m === "keyboard" ? <Keyboard size={14} /> : <PenLine size={14} />}
                </button>
              ))}
            </div>
            <span
              className={`text-xs font-bold ${
                writeDone ? "text-lime-600 dark:text-lime-400" : "text-indigo-600 dark:text-indigo-300"
              }`}
            >
              {count}/{WRITE_TARGET}
            </span>
          </div>
        </div>

        <div className="flex gap-1 mb-3">
          {Array.from({ length: WRITE_TARGET }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                i < count ? (writeDone ? "bg-lime-400/50" : "bg-indigo-500") : "bg-gray-200 dark:bg-neutral-700"
              }`}
            />
          ))}
        </div>

        {mode === "keyboard" ? (
          <form onSubmit={handleSubmit}>
            <input
              data-guide="write"
              className={`w-full border rounded-lg px-3 py-2 text-sm text-gray-800 dark:text-neutral-100 bg-gray-50 dark:bg-neutral-700/50 focus:outline-none focus:ring-2 transition ${
                feedback === "wrong"
                  ? "border-red-400 focus:ring-red-300"
                  : feedback === "correct"
                    ? "border-lime-300/60 focus:ring-lime-300/60"
                    : "border-gray-300 dark:border-neutral-600 focus:ring-indigo-300 dark:focus:ring-indigo-500"
              }`}
              placeholder={`Ketik "${item.word}"`}
              value={input}
              onChange={(e) => handleChange(e.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </form>
        ) : (
          <HandwritingPad onRecognized={handleRecognized} height={120} />
        )}

        <p
          className={`mt-1.5 h-4 text-xs font-medium ${
            feedback === "correct" ? "text-lime-600 dark:text-lime-400" : "text-red-600 dark:text-red-400"
          }`}
        >
          {feedback === "correct" && "Benar"}
          {feedback === "wrong" && "Belum tepat, coba lagi."}
        </p>
      </div>
    </div>
  );
};
