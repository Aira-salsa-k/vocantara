import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, X } from "lucide-react";
import { WRITE_TARGET } from "./CustomWordCard";
import { GuideDemo, type GuideStep } from "./GuideDemo";

interface MyWordsGuideProps {
  totalWords: number;
  practicedWords: number;
  masteredWords: number;
  onClose: () => void;
}

export const MyWordsGuide: React.FC<MyWordsGuideProps> = ({
  totalWords,
  practicedWords,
  masteredWords,
  onClose,
}) => {
  const [index, setIndex] = useState(0);
  /** Bumped to replay the demo from the start. */
  const [run, setRun] = useState(0);
  const [caption, setCaption] = useState("");
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const steps: { id: GuideStep; title: string; desc: string; stat: string }[] = [
    {
      id: "add",
      title: "Tambah kata",
      desc: "Ketik atau tulis kata baru. Artinya bisa terisi otomatis.",
      stat: `${totalWords} kata tersimpan`,
    },
    {
      id: "write",
      title: "Latihan tulis",
      desc: `Tulis ulang setiap kata sampai ${WRITE_TARGET} kali benar.`,
      stat: `${practicedWords} dari ${totalWords} selesai`,
    },
    {
      id: "quiz",
      title: "Ikuti quiz",
      desc: "Flashcard, lalu tes isian. Kata yang lulus masuk Progress Kata.",
      stat: `${masteredWords} kata lulus`,
    },
  ];
  const step = steps[index];
  const isLast = index === steps.length - 1;

  const goTo = (next: number) => {
    setIndex(next);
    setCaption("");
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-center items-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-words-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-neutral-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[95vh] overflow-y-auto p-4 sm:p-5 transition-colors"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 id="my-words-guide-title" className="text-lg font-bold text-gray-800 dark:text-neutral-100">
            Cara pakai
          </h2>
          <button
            onClick={onClose}
            autoFocus
            className="text-gray-400 dark:text-neutral-400 hover:text-gray-800 dark:hover:text-neutral-200 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-700"
            aria-label="Tutup cara pakai"
          >
            <X size={22} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 dark:bg-neutral-700 p-1 mb-3">
          {steps.map(({ id, title }, i) => (
            <button
              key={id}
              onClick={() => goTo(i)}
              aria-current={i === index ? "step" : undefined}
              className={`rounded-md px-1 py-1.5 text-xs sm:text-sm font-semibold ${
                i === index
                  ? "bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-300 shadow-sm"
                  : "text-gray-600 dark:text-neutral-300"
              }`}
            >
              {i + 1}. {title}
            </button>
          ))}
        </div>

        <GuideDemo
          key={`${step.id}-${run}`}
          step={step.id}
          paused={paused}
          onCaption={setCaption}
          onEnd={() => setRun((n) => n + 1)}
        />

        <div className="flex items-center gap-2 mt-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 pl-3 pr-1.5 py-1.5 min-h-11">
          <p aria-hidden="true" className="flex-1 text-sm font-medium text-indigo-800 dark:text-indigo-200">
            {caption || "Contoh pemakaian"}
          </p>
          <button
            onClick={() => setPaused((p) => !p)}
            className="shrink-0 p-2 rounded-md text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
            aria-label={paused ? "Putar contoh" : "Jeda contoh"}
            title={paused ? "Putar" : "Jeda"}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>

        <p className="mt-3 text-sm text-gray-600 dark:text-neutral-300 leading-relaxed">{step.desc}</p>
        <p className="mt-1 text-xs font-medium text-gray-500 dark:text-neutral-400">Progres kamu: {step.stat}</p>

        <div className="flex justify-between items-center mt-4">
          <button
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="h-10 px-3 rounded-lg inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-700 disabled:invisible"
          >
            <ArrowLeft size={16} /> Sebelumnya
          </button>
          <button
            onClick={() => (isLast ? onClose() : goTo(index + 1))}
            className="h-10 px-5 rounded-lg inline-flex items-center gap-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            {isLast ? "Mulai" : "Lanjut"} {!isLast && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
};
