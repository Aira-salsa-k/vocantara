import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Keyboard, PenLine, X } from "lucide-react";
import type { CustomWord } from "../../types/customVocabulary";
import { normalizeText } from "../../hooks/useCustomVocabulary";
import { HandwritingPad } from "./HandwritingPad";

export const WRITE_TARGET = 3;
const INPUT_MODE_KEY = "vocantaraWriteMode";

type InputMode = "keyboard" | "pen";

interface CustomWordCardProps {
  item: CustomWord;
  onDelete: (id: string) => void;
  onWriteCorrect: (id: string) => void;
}

export const CustomWordCard: React.FC<CustomWordCardProps> = ({ item, onDelete, onWriteCorrect }) => {
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [mode, setMode] = useState<InputMode>(
    () => (localStorage.getItem(INPUT_MODE_KEY) as InputMode) || "keyboard",
  );
  const feedbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const count = Math.min(item.writeCount, WRITE_TARGET);
  const writeDone = item.writeCount >= WRITE_TARGET;
  const target = normalizeText(item.word);

  useEffect(() => () => clearTimeout(feedbackTimer.current), []);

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
    setInput("");
    onWriteCorrect(item.id);
  };

  // Keyboard: submits by itself the moment the spelling is right.
  const handleChange = (value: string) => {
    setInput(value);
    setFeedback(null);
    if (normalizeText(value) === target) markCorrect();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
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
          ? "border-green-200 dark:border-green-900/60"
          : "border-gray-100 dark:border-neutral-700"
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-white break-words">{item.word}</h3>
        <div className="flex items-center gap-1 shrink-0">
          {item.mastered && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[0.65rem] font-bold rounded-full uppercase bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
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
                writeDone ? "text-green-600 dark:text-green-400" : "text-indigo-600 dark:text-indigo-300"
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
                i < count ? (writeDone ? "bg-green-500" : "bg-indigo-500") : "bg-gray-200 dark:bg-neutral-700"
              }`}
            />
          ))}
        </div>

        {mode === "keyboard" ? (
          <form onSubmit={handleSubmit}>
            <input
              className={`w-full border rounded-lg px-3 py-2 text-sm text-gray-800 dark:text-neutral-100 bg-gray-50 dark:bg-neutral-700/50 focus:outline-none focus:ring-2 transition ${
                feedback === "wrong"
                  ? "border-red-400 focus:ring-red-300"
                  : feedback === "correct"
                    ? "border-green-400 focus:ring-green-300"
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
          className={`mt-1.5 h-4 text-xs font-medium transition-opacity ${
            feedback ? "opacity-100" : "opacity-0"
          } ${feedback === "correct" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
        >
          {feedback === "correct" ? "Benar" : "Belum tepat, coba lagi."}
        </p>
      </div>
    </div>
  );
};
