import React from "react";

const cards = [
  { word: "brave", kind: "adjective", translation: "berani", place: "-rotate-12 translate-y-6" },
  { word: "grow", kind: "verb", translation: "tumbuh", place: "-rotate-6 translate-y-1.5" },
  { word: "journey", kind: "noun", translation: "perjalanan", place: "" },
  { word: "curious", kind: "adjective", translation: "penasaran", place: "rotate-6 translate-y-1.5" },
  { word: "kind", kind: "adjective", translation: "baik hati", place: "rotate-12 translate-y-6" },
];

/** Five small practice cards, fanned out like a hand of cards. Decoration only. */
export const WordFan: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div aria-hidden="true" className={`flex justify-center select-none pointer-events-none ${className}`}>
    {cards.map(({ word, kind, translation, place }, i) => (
      <div
        key={word}
        className={`relative w-24 sm:w-40 h-36 sm:h-52 shrink-0 p-2.5 sm:p-4 flex flex-col items-start text-left rounded-xl border border-indigo-100 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-lg shadow-indigo-500/10 ${
          i > 0 ? "-ml-9 sm:-ml-14" : ""
        } ${place}`}
      >
        <span className="text-xs sm:text-lg font-semibold leading-tight text-gray-800 dark:text-white">{word}</span>
        <span className="hidden sm:block text-sm text-gray-500 dark:text-neutral-400">{translation}</span>
        <span className="mt-1 sm:mt-2 px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[11px] font-semibold text-indigo-600 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50">
          {kind}
        </span>
        {/* The three practice marks and the field of a real practice card. */}
        <span className="mt-auto flex gap-1 w-11 sm:w-[88px]">
          {[0, 1, 2].map((mark) => (
            <span
              key={mark}
              className={`h-1 sm:h-1.5 flex-1 rounded-full ${
                mark < 3 - i ? (i === 0 ? "bg-lime-400" : "bg-indigo-500") : "bg-gray-200 dark:bg-neutral-700"
              }`}
            />
          ))}
        </span>
        <span className="mt-1.5 sm:mt-2 w-full h-6 sm:h-8 px-1.5 sm:px-2 flex items-center rounded sm:rounded-md border border-gray-200 dark:border-neutral-600 bg-gray-50 dark:bg-neutral-700/50 text-[8px] sm:text-[11px] text-gray-400 dark:text-neutral-400 whitespace-nowrap overflow-hidden">
          Ketik "{word}"
        </span>
      </div>
    ))}
  </div>
);
