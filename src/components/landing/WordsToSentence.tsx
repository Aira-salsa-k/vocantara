import React, { useEffect, useRef, useState } from "react";
import { useDemoPlayback } from "../../hooks/useDemoPlayback";
import { SentencePracticeSection } from "../home/SentencePracticeSection";
import { LiveVocabularyCard } from "./LiveVocabularyCard";
import { PlayToggle } from "./PlayToggle";
import type { LandingContent } from "./content";
import { sampleWords } from "./samples";

const words = sampleWords.slice(0, 2);
/** The demo sentence. A number is the index of a word that flies in from its card. */
const script: (string | number)[] = ["Her ", 0, " ", 1, " starts today."];
const FLY_MS = 900;

const findWords = (sentence: string) => {
  const typed = new Set(sentence.toLowerCase().match(/[a-z']+/g) ?? []);
  return words.map((s) => s.word).filter((word) => typed.has(word));
};

/** Step heading: a numbered dot, whose line leads on to the next step. */
const StepHeading: React.FC<{ step: number; title: string; desc: string; last?: boolean }> = ({
  step,
  title,
  desc,
  last,
}) => (
  <div className="pb-8">
    <div className="flex items-center" aria-hidden="true">
      <span
        className={`w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-sm font-semibold ${
          last
            ? "bg-indigo-600 text-white"
            : "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200"
        }`}
      >
        {step}
      </span>
      {!last && (
        <span className="hidden xl:block flex-1 h-0.5 bg-linear-to-r from-indigo-100 to-indigo-600 dark:from-indigo-900" />
      )}
    </div>
    <h3 className="mt-5 text-2xl sm:text-3xl font-medium tracking-tight text-gray-900 dark:text-white">{title}</h3>
    <p className="mt-2 max-w-md text-base leading-relaxed text-gray-600 dark:text-neutral-400">{desc}</p>
  </div>
);

/** The two halves meet in the middle on wide screens, forming one panel. */
const panel = "bg-gray-100 dark:bg-neutral-950/60 rounded-2xl p-4 sm:p-6";

/**
 * Generate and sentence practice as one story: two word cards on the left, whose words fly into
 * the sentence on the right. Using any of the components stops the animation.
 */
export const WordsToSentence: React.FC<{ t: LandingContent }> = ({ t }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const practiceRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chipRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const { playing, paused, toggle, takeOverProps } = useDemoPlayback(rootRef);
  const [sentence, setSentence] = useState("");
  /** Only the word match is scored here; the grammar check needs the app. */
  const [matched, setMatched] = useState<string[] | null>(null);
  const [activeCard, setActiveCard] = useState<number | null>(null);
  /** Bumped when a card is dismissed, to bring back a fresh one. */
  const [cardKeys, setCardKeys] = useState([0, 0]);

  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let flight: Animation | undefined;
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    const fly = async (index: number, textBefore: string) => {
      const root = rootRef.current;
      const from = cardRefs.current[index]?.querySelector("h3")?.getBoundingClientRect();
      const field = practiceRef.current?.querySelector("textarea")?.getBoundingClientRect();
      const chip = chipRefs.current[index];
      if (!root || !from || !field || !chip) return;
      const base = root.getBoundingClientRect();
      // Roughly where the next letter goes: the field's padding plus ~8px per letter.
      const at = (x: number, y: number, scale: number) =>
        `translate(${x - base.left}px, ${y - base.top}px) scale(${scale})`;
      const start = at(from.left - 12, from.top - 4, 1);
      const end = at(field.left + 4 + textBefore.length * 8, field.top + 4, 0.85);
      flight = chip.animate(
        [
          { transform: start, opacity: 0 },
          { transform: start, opacity: 1, offset: 0.2 },
          { transform: end, opacity: 1, offset: 0.95 },
          { transform: end, opacity: 0 },
        ],
        { duration: FLY_MS, easing: "ease-in-out" },
      );
      await sleep(FLY_MS);
    };

    const play = async () => {
      while (!cancelled) {
        let text = "";
        setSentence("");
        setMatched(null);
        await sleep(900);
        for (const part of script) {
          if (cancelled) return;
          if (typeof part === "number") {
            setActiveCard(part);
            await sleep(350);
            if (cancelled) return;
            await fly(part, text);
            if (cancelled) return;
            text += words[part].word;
            setSentence(text);
            await sleep(350);
            if (cancelled) return;
            setActiveCard(null);
          } else {
            for (const letter of part) {
              if (cancelled) return;
              text += letter;
              setSentence(text);
              await sleep(90);
            }
          }
        }
        await sleep(600);
        if (cancelled) return;
        practiceRef.current
          ?.querySelector('button[type="submit"]')
          ?.animate([{ scale: 1 }, { scale: 0.96 }, { scale: 1 }], 300);
        await sleep(300);
        if (cancelled) return;
        setMatched(findWords(text));
        await sleep(3500);
      }
    };
    play();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      flight?.cancel();
      setActiveCard(null);
    };
  }, [playing]);

  return (
    <div
      ref={rootRef}
      className="relative overflow-hidden lg:col-span-2 grid grid-cols-1 xl:grid-cols-2 gap-y-12 px-4 sm:px-10 py-12 sm:py-16 bg-white dark:bg-neutral-900"
    >
      <article className="flex flex-col min-w-0">
        <StepHeading step={1} {...t.generate} />
        {/* Side by side; on phones the second card is a swipe away. */}
        <div
          {...takeOverProps}
          className={`${panel} flex-1 flex gap-4 overflow-x-auto snap-x scroll-px-4 xl:rounded-r-none xl:pr-2 xl:overflow-visible`}
        >
          {words.map((sample, i) => (
            <div
              key={sample.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={`flex-1 min-w-[264px] snap-start rounded-xl [&>div]:h-full ring-2 transition-all duration-300 ${
                activeCard === i ? "ring-indigo-500 -translate-y-1" : "ring-transparent"
              }`}
            >
              <LiveVocabularyCard
                key={cardKeys[i]}
                sample={sample}
                onDismiss={() => setCardKeys((keys) => keys.map((k, j) => (j === i ? k + 1 : k)))}
              />
            </div>
          ))}
        </div>
      </article>

      <article className="relative flex flex-col min-w-0">
        <PlayToggle
          t={t}
          paused={paused}
          onToggle={toggle}
          className="absolute top-0 right-0"
        />
        <StepHeading step={2} last {...t.sentence} />
        <div ref={practiceRef} className={`${panel} flex-1 xl:rounded-l-none xl:pl-2`}>
          {/* Shorter field than in the app, and room kept for the score so nothing moves when it appears. */}
          <div
            {...takeOverProps}
            className="h-full [&>section]:max-w-none [&>section]:h-full [&>section]:min-h-[484px] sm:[&>section]:min-h-[426px] [&_textarea]:h-[190px]"
          >
            <SentencePracticeSection
              vocabulary={words}
              sentenceInput={sentence}
              setSentenceInput={(value) => {
                setSentence(value);
                setMatched(null);
              }}
              grammarLoading={false}
              sentenceScore={matched ? matched.length : null}
              matchedWords={matched ?? []}
              grammarFeedback=""
              grammarSuggestion=""
              onSubmit={(e) => {
                e.preventDefault();
                setMatched(findWords(sentence));
              }}
            />
          </div>
        </div>
      </article>

      {words.map(({ id, word }, i) => (
        <span
          key={id}
          ref={(el) => {
            chipRefs.current[i] = el;
          }}
          aria-hidden="true"
          className="absolute left-0 top-0 z-20 origin-top-left opacity-0 pointer-events-none px-3 py-1 rounded-full bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-500/30"
        >
          {word}
        </span>
      ))}
    </div>
  );
};
