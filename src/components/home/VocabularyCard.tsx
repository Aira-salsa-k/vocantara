import React, { useState } from "react";
import { X, Copy, Check, Languages, Quote } from "lucide-react";
import { Vocabulary, FilterInfo } from "../../types/vocabulary";

interface VocabularyCardProps {
  item: Vocabulary;
  filterInfo: FilterInfo | null;
  onDelete: (id: string) => void;
  onTranslatePart: (id: string, text: string, type: "word" | "example") => void;
  translating: { [id: string]: { word?: boolean; example?: boolean } };
  translations: { [id: string]: { word?: string; example?: string } };
  practiceInput: string;
  onPracticeInputChange: (id: string, value: string) => void;
}

export const VocabularyCard: React.FC<VocabularyCardProps> = ({
  item,
  filterInfo,
  onDelete,
  onTranslatePart,
  translating,
  translations,
  practiceInput,
  onPracticeInputChange,
}) => {
  const isBlocked = filterInfo?.isBlocked;
  const [copied, setCopied] = useState(false);

  const translateRows = [
    {
      type: "word" as const,
      text: item.word,
      label: "Translate Word",
      Icon: Languages,
      buttonClass:
        "text-indigo-700/85 dark:text-indigo-300/85 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-500/[0.07] dark:bg-indigo-400/[0.08] hover:bg-indigo-500/[0.12] dark:hover:bg-indigo-400/[0.14]",
    },
    ...(item.example
      ? [
          {
            type: "example" as const,
            text: item.example,
            label: "Translate Example",
            Icon: Quote,
            buttonClass:
              "text-yellow-800/85 dark:text-yellow-300/85 hover:text-yellow-800 dark:hover:text-yellow-300 bg-yellow-400/[0.14] dark:bg-yellow-400/[0.08] hover:bg-yellow-400/25 dark:hover:bg-yellow-400/[0.14]",
          },
        ]
      : []),
  ];

  const handleCopy = async () => {
    const pos = item.partOfSpeech || (item.word.includes(" ") ? "phrase" : "vocabulary");
    let copyText = `Word: ${item.word} (${pos})\n`;
    if (item.pronunciation) {
      copyText += `Pronunciation: ${item.pronunciation}\n`;
    }
    if (item.meaning) {
      copyText += `Meaning: ${item.meaning}\n`;
    }
    
    if (translations[item.id]?.word) {
      copyText += `Translation: ${translations[item.id].word}\n`;
    }
    
    try {
      await navigator.clipboard.writeText(copyText.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <div className="group bg-white dark:bg-neutral-800 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden border border-gray-100 dark:border-neutral-700">
      <div className="p-4 sm:p-5 flex flex-col h-full ">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white break-word">
              {item.word}
            </h3>
            {filterInfo && filterInfo.label && !isBlocked && (
              <span
                className={`px-2 py-0.5 text-[0.65rem] font-bold rounded uppercase tracking-wider ${
                  filterInfo.label === "Medical Term"
                    ? "bg-teal-100 text-teal-700"
                    : "bg-orange-100 text-orange-700"
                }`}
              >
                [{filterInfo.label}]
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-900/50 rounded-full whitespace-nowrap mr-1">
              {item.partOfSpeech || (item.word.includes(" ") ? "phrase" : "vocabulary")}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className={`p-1.5 rounded-full transition-all duration-200 ${
                copied
                  ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/50"
                  : "text-gray-400 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/50"
              }`}
              title="Copy vocabulary info"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              className="p-1.5 text-gray-400 dark:text-neutral-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 rounded-full transition-all duration-200"
              title="Hapus kata ini"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="space-y-3 flex-grow">
          {isBlocked ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 p-3 rounded-lg flex flex-col items-center justify-center h-full text-center">
              <span className="text-red-500 dark:text-red-400 text-xl">⚠️</span>
              <p className="text-sm text-red-600 dark:text-red-300 font-medium">
                {filterInfo.label}
              </p>
            </div>
          ) : (
            <>
              {item.pronunciation && (
                <p className="text-sm text-gray-600 dark:text-neutral-300">
                  <span className="font-medium text-gray-700 dark:text-neutral-200">Pronunciation:</span>{" "}
                  {item.pronunciation}
                </p>
              )}
              <p className="text-sm text-gray-600 dark:text-neutral-300">
                <span className="font-medium text-gray-700 dark:text-neutral-200">Meaning:</span>{" "}
                {item.meaning ? (
                  item.meaning
                ) : (
                  <span className="text-gray-400 dark:text-neutral-400 italic">
                    Definisi belum tersedia — gunakan tombol Translate di bawah
                  </span>
                )}
              </p>
              {item.example && (
                <div className="pt-3 border-t border-gray-100 dark:border-neutral-700">
                  <p className="text-sm text-gray-500 dark:text-neutral-400 italic">"{item.example}"</p>
                </div>
              )}
            </>
          )}
        </div>

        {!isBlocked && (
          <div className="mt-4 rounded-lg border border-indigo-500/10 dark:border-indigo-400/10 divide-y divide-indigo-500/10 dark:divide-indigo-400/10 overflow-hidden">
            {translateRows.map(({ type, text, label, Icon, buttonClass }) => {
              const loading = !!translating[item.id]?.[type];
              const translation = translations[item.id]?.[type];
              return (
                <div key={type}>
                  <button
                    type="button"
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs font-semibold transition disabled:opacity-50 ${buttonClass}`}
                    onClick={() => onTranslatePart(item.id, text, type)}
                    disabled={loading}
                  >
                    <Icon size={15} className="shrink-0" aria-hidden="true" />
                    {loading ? "Translating..." : label}
                  </button>
                  {translation && (
                    <p className="pop-in pl-[37px] pr-3 py-2 text-sm text-gray-700 dark:text-neutral-200 break-words">
                      {translation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isBlocked && (
          <div className="mt-4">
            <textarea
              className="w-full border border-gray-300 dark:border-neutral-600 rounded-lg p-3 text-gray-800 dark:text-neutral-200 bg-gray-100 dark:bg-neutral-700/50 focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 transition-all duration-300"
              placeholder={`Latihan menulis: ${item.word}`}
              value={practiceInput}
              onChange={(e) => onPracticeInputChange(item.id, e.target.value)}
              rows={3}
            />
          </div>
        )}
      </div>
    </div>
  );
};
