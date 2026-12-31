import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, MousePointer2 } from "lucide-react";
import { CustomWordCard, WRITE_TARGET } from "../mywords/CustomWordCard";
import { PlayToggle } from "./PlayToggle";
import type { LandingContent } from "./content";
import type { SampleWord } from "./samples";

interface HeroPracticeProps {
  t: LandingContent;
  sample: SampleWord;
  /** The animation is running (not paused, and on screen). */
  playing: boolean;
  paused: boolean;
  onToggle: () => void;
  onNext: () => void;
}

/**
 * The real practice card, playing by itself: one typo, then the right word 3 times, then the next word.
 * Visitors can take over at any time by using the card. Remount (change `key`) per word.
 */
export const HeroPractice: React.FC<HeroPracticeProps> = ({
  t,
  sample,
  playing,
  paused,
  onToggle,
  onNext,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [clicks, setClicks] = useState(0);
  const done = count >= WRITE_TARGET;

  // The script outlives renders, so it reads the latest values through a ref.
  const latest = useRef({ count, onNext });
  useEffect(() => {
    latest.current = { count, onNext };
  });

  useEffect(() => {
    if (!playing) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });
    const getInput = () => cardRef.current?.querySelector<HTMLInputElement>('[data-guide="write"]');
    // React tracks `value` on the element, so set it through the prototype for onChange to fire.
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    const write = (input: HTMLInputElement, text: string) => {
      setValue.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const type = async (input: HTMLInputElement, text: string) => {
      for (let i = 1; i <= text.length && !cancelled; i++) {
        write(input, text.slice(0, i));
        await sleep(140);
      }
    };
    /** The fake focus ring would hide the card's own red/lime border, so drop it while feedback shows. */
    const showFeedback = async (input: HTMLInputElement, ms: number) => {
      input.removeAttribute("data-guide-focus");
      await sleep(ms);
      if (!cancelled) input.setAttribute("data-guide-focus", "");
    };

    const play = async () => {
      await sleep(600);
      const input = getInput();
      if (cancelled || !input || !cardRef.current) return;
      const card = cardRef.current.getBoundingClientRect();
      const box = input.getBoundingClientRect();
      setCursor({ x: box.left - card.left + box.width * 0.7, y: box.top - card.top + box.height * 0.6 });
      await sleep(800);
      if (cancelled) return;
      setClicks((n) => n + 1);
      input.setAttribute("data-guide-focus", "");
      await sleep(400);

      if (latest.current.count === 0) {
        // Swap the last two letters, to show what a wrong answer looks like.
        const { word } = sample;
        const typo = word.slice(0, -2) + word.slice(-1) + word.slice(-2, -1);
        await type(input, typo);
        if (cancelled) return;
        input.form?.requestSubmit();
        await showFeedback(input, 1500);
        for (let i = typo.length - 1; i >= 0 && !cancelled; i--) {
          write(input, typo.slice(0, i));
          await sleep(70);
        }
        await sleep(200);
      }

      while (!cancelled && latest.current.count < WRITE_TARGET) {
        await type(input, sample.word);
        if (cancelled) return;
        await showFeedback(input, 1000);
      }
      await sleep(1600);
      if (!cancelled) latest.current.onNext();
    };
    play();

    const card = cardRef.current;
    return () => {
      cancelled = true;
      clearTimeout(timer);
      card?.querySelector("[data-guide-focus]")?.removeAttribute("data-guide-focus");
    };
  }, [playing, sample]);

  return (
    <>
      <div ref={cardRef} className="relative">
        <CustomWordCard
          demo
          item={{
            id: sample.id,
            word: sample.word,
            meaning: sample.translation,
            mastered: false,
            writeCount: count,
            createdAt: 0,
          }}
          onDelete={onNext}
          onWriteCorrect={() => setCount((n) => n + 1)}
        />
        {!paused && (
          <div
            aria-hidden="true"
            className="absolute left-0 top-0 z-10 pointer-events-none transition-transform duration-700 ease-in-out"
            style={{ transform: cursor ? `translate(${cursor.x}px, ${cursor.y}px)` : "translate(230px, 270px)" }}
          >
            {clicks > 0 && (
              <span key={clicks} className="guide-click absolute -left-5 -top-5 w-10 h-10 rounded-full bg-indigo-500" />
            )}
            <MousePointer2 className="relative -left-1 -top-1 w-7 h-7 fill-gray-900 text-white drop-shadow-md" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="mt-3 h-10 flex items-center justify-center gap-2">
        <PlayToggle t={t} paused={paused} onToggle={onToggle} />
        {done && paused && (
          <button
            type="button"
            onClick={onNext}
            className="pop-in h-10 px-3 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
          >
            {t.nextWord} <ArrowRight size={16} />
          </button>
        )}
      </div>
    </>
  );
};
