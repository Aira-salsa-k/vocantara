import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MousePointer2 } from "lucide-react";
import type { CustomWord } from "../../types/customVocabulary";
import { AddWordForm } from "./AddWordForm";
import { CustomWordCard, WRITE_TARGET } from "./CustomWordCard";
import { WordQuiz } from "./WordQuiz";

export type GuideStep = "add" | "write" | "quiz";

/** The demo is laid out at this fixed size, then scaled down to fit the popup. */
const STAGE_WIDTH = 480;
const STAGE_HEIGHT = 540;
const MOVE_MS = 700;

const SAMPLE: CustomWord = {
  id: "guide-demo",
  word: "brave",
  meaning: "berani",
  mastered: false,
  writeCount: 0,
  createdAt: 0,
};

const noop = () => {};
const never = () => false;

interface GuideDemoProps {
  step: GuideStep;
  paused: boolean;
  onCaption: (text: string) => void;
  /** Called when the demo has played to the end. */
  onEnd: () => void;
}

/**
 * Plays one step of the guide: the real component, operated by a fake cursor.
 * Everything runs on local sample data, so nothing is saved. Remount (change `key`) to replay.
 */
export const GuideDemo: React.FC<GuideDemoProps> = ({ step, paused, onCaption, onEnd }) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [cursor, setCursor] = useState({ x: STAGE_WIDTH * 0.8, y: STAGE_HEIGHT * 0.85 });
  const [clicks, setClicks] = useState(0);
  const [item, setItem] = useState(SAMPLE);
  const [showSavedCard, setShowSavedCard] = useState(false);
  const savedRef = useRef(false);

  // The script outlives renders, so it reads the latest props through refs.
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onCaption, onEnd });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onCaption, onEnd };
  });

  useLayoutEffect(() => {
    // Users watch the demo; only the script operates it. Also stops it from stealing focus.
    if (stageRef.current) stageRef.current.inert = true;
    const fit = () => {
      const width = frameRef.current?.clientWidth ?? STAGE_WIDTH;
      // Leave ~370px for the popup's own text and buttons, so short screens don't need to scroll.
      const height = Math.max(240, Math.min(window.innerHeight * 0.52, window.innerHeight - 370));
      setScale(Math.min(1, width / STAGE_WIDTH, height / STAGE_HEIGHT));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const STOP = new Error("guide demo stopped");
    const say = (text: string) => callbacksRef.current.onCaption(text);

    /** Waits, not counting time spent paused. */
    const sleep = async (ms: number) => {
      let left = ms;
      while (left > 0 || pausedRef.current) {
        const slice = pausedRef.current ? 100 : Math.min(left, 100);
        await new Promise((resolve) => setTimeout(resolve, slice));
        if (cancelled) throw STOP;
        if (!pausedRef.current) left -= slice;
      }
    };
    const waitFor = async <T,>(get: () => T | null | undefined | false): Promise<T> => {
      for (;;) {
        const value = get();
        if (value) return value;
        await sleep(50);
      }
    };
    const find = (name: string) =>
      waitFor(() => stageRef.current?.querySelector<HTMLElement>(`[data-guide="${name}"]`));

    const moveTo = async (name: string) => {
      const target = await find(name);
      const stage = stageRef.current!.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const ratio = stage.width / STAGE_WIDTH; // measured, so it includes any popup animation
      setCursor({
        x: (box.left - stage.left + box.width * 0.5) / ratio,
        y: (box.top - stage.top + box.height * 0.6) / ratio,
      });
      await sleep(MOVE_MS + 100);
      return find(name);
    };
    const click = async (name: string) => {
      const target = await moveTo(name);
      setClicks((n) => n + 1);
      stageRef.current
        ?.querySelectorAll("[data-guide-focus]")
        .forEach((el) => el.removeAttribute("data-guide-focus"));
      if (target instanceof HTMLInputElement) target.setAttribute("data-guide-focus", "");
      else target.click();
      await sleep(450);
    };
    const type = async (name: string, text: string) => {
      const input = (await find(name)) as HTMLInputElement;
      // React tracks `value` on the element, so set it through the prototype for onChange to fire.
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      for (let i = 1; i <= text.length; i++) {
        setValue.call(input, text.slice(0, i));
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await sleep(130);
      }
    };

    const scripts: Record<GuideStep, () => Promise<void>> = {
      add: async () => {
        say("Klik kolom kata");
        await click("word");
        say(`Ketik kata Inggris, misalnya "${SAMPLE.word}"`);
        await type("word", SAMPLE.word);
        say("Artinya terisi otomatis");
        await moveTo("meaning");
        await waitFor(() => stageRef.current?.querySelector<HTMLInputElement>('[data-guide="meaning"]')?.value);
        await sleep(500);
        say("Kata tersimpan sendiri, tanpa klik");
        await moveTo("save");
        await waitFor(() => savedRef.current);
        await sleep(1000);
        setShowSavedCard(true);
        say("Kata baru muncul di daftar kamu");
        await sleep(2500);
      },
      write: async () => {
        say("Klik kolom latihan di kartu kata");
        await click("write");
        for (let i = 1; i <= WRITE_TARGET; i++) {
          say(`Ketik ulang katanya (${i} dari ${WRITE_TARGET})`);
          await type("write", SAMPLE.word);
          await sleep(900);
        }
        say(`Sudah ${WRITE_TARGET} kali benar, latihan selesai`);
        await sleep(2500);
      },
      quiz: async () => {
        say("Ingat artinya, lalu klik kartu");
        await sleep(600);
        await click("flip");
        await sleep(900);
        say('Kalau ingat, klik "Sudah ingat"');
        await click("remember");
        for (let i = 1; i <= 2; i++) {
          say("Jawab soal dengan mengetik");
          await click("answer");
          const direction = stageRef.current
            ?.querySelector("[data-guide-direction]")
            ?.getAttribute("data-guide-direction");
          await type("answer", direction === "toWord" ? SAMPLE.word : SAMPLE.meaning);
          say("Cek jawabanmu");
          await click("check");
          await sleep(700);
          say("Benar! Lanjut");
          await click("check");
        }
        say("Lulus! Kata masuk Progress Kata");
        await sleep(2800);
      },
    };

    const play = async () => {
      await sleep(500);
      await scripts[step]();
      callbacksRef.current.onEnd();
    };
    play().catch((error) => {
      if (error !== STOP) console.error(error);
    });
    return () => {
      cancelled = true;
    };
  }, [step]);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className="w-full flex justify-center overflow-hidden rounded-xl bg-gray-100 dark:bg-neutral-900"
      style={{ height: STAGE_HEIGHT * scale }}
    >
      <div className="shrink-0" style={{ width: STAGE_WIDTH * scale }}>
        {/* The transform also keeps WordQuiz's `fixed` overlay inside this box; its dim backdrop is hidden. */}
        <div
          ref={stageRef}
          className="relative origin-top-left overflow-hidden pointer-events-none select-none text-left [&>.fixed]:bg-transparent [&>.fixed]:backdrop-blur-none"
          style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})` }}
        >
          <div className="h-full flex items-center justify-center p-5">
            {step === "add" && !showSavedCard && (
              <AddWordForm
                demoTranslation={SAMPLE.meaning}
                isDuplicate={never}
                onAdd={async () => {
                  savedRef.current = true;
                }}
              />
            )}
            {(step === "write" || showSavedCard) && (
              <div className="w-[340px] shrink-0 scale-125">
                <CustomWordCard
                  demo
                  item={item}
                  onDelete={noop}
                  onWriteCorrect={() => setItem((prev) => ({ ...prev, writeCount: prev.writeCount + 1 }))}
                />
              </div>
            )}
          </div>
          {step === "quiz" && <WordQuiz words={SAMPLE_LIST} onFinish={noop} onClose={noop} />}

          <div
            className="absolute left-0 top-0 z-[60] ease-in-out"
            style={{
              transform: `translate(${cursor.x}px, ${cursor.y}px)`,
              transitionProperty: "transform",
              transitionDuration: `${MOVE_MS}ms`,
            }}
          >
            {clicks > 0 && (
              <span key={clicks} className="guide-click absolute -left-5 -top-5 w-10 h-10 rounded-full bg-indigo-500" />
            )}
            <MousePointer2 className="relative -left-1 -top-1 w-8 h-8 fill-gray-900 text-white drop-shadow-md" strokeWidth={1.5} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** Stable reference: WordQuiz reshuffles whenever its `words` prop changes. */
const SAMPLE_LIST = [SAMPLE];
