import React from "react";
import { Languages } from "lucide-react";
import { sampleWords } from "./samples";

interface SampleWordsProps {
  label: string;
  active: number;
  onSelect: (index: number) => void;
}

/** Tabbed panel in the hero: picks the word used by the live cards next to it. */
export const SampleWords: React.FC<SampleWordsProps> = ({ label, active, onSelect }) => {
  const sample = sampleWords[active];

  return (
    <div className="rounded-xl bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 overflow-hidden">
      <div className="flex gap-1 px-3 border-b border-gray-200 dark:border-neutral-700" role="group" aria-label={label}>
        {sampleWords.map(({ word }, i) => (
          <button
            key={word}
            type="button"
            aria-pressed={i === active}
            onClick={() => onSelect(i)}
            className={`h-11 px-3 -mb-px border-b-2 text-sm font-medium ${
              i === active
                ? "border-indigo-500 text-gray-900 dark:text-white"
                : "border-transparent text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            {word}
          </button>
        ))}
      </div>
      <div key={sample.word} className="pop-in px-6 py-4 space-y-2.5">
        <div className="flex items-center gap-3">
          <Languages size={16} className="shrink-0 text-indigo-500 dark:text-indigo-300" aria-hidden="true" />
          <span className="text-base font-semibold text-indigo-700 dark:text-indigo-300">{sample.translation}</span>
          <span className="px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50 rounded-full">
            {sample.partOfSpeech}
          </span>
        </div>
        <p lang="en" className="pl-7 min-h-10 sm:min-h-0 text-sm text-gray-600 dark:text-neutral-300">{sample.example}</p>
      </div>
    </div>
  );
};
