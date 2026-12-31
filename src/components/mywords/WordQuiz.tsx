import React, { useMemo, useRef, useState, useEffect } from "react";
import { ArrowRight, Check, RotateCcw, X, Zap } from "lucide-react";
import type { CustomWord } from "../../types/customVocabulary";
import { normalizeText } from "../../hooks/useCustomVocabulary";

type Stage = "flashcard" | "input" | "result";

/** How many answers the user may peek at per quiz. */
const MAX_HINTS = 7;

interface InputQuestion {
  wordId: string;
  direction: "toWord" | "toMeaning";
  prompt: string;
  answer: string;
}

interface WordQuizProps {
  words: CustomWord[];
  /** Called once with the ids of words that passed every input question. */
  onFinish: (passedIds: string[]) => Promise<void> | void;
  onClose: () => void;
}

const shuffle = <T,>(list: readonly T[]): T[] => {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const levenshtein = (a: string, b: string): number => {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
};

/** English spelling must be exact; a meaning may be any listed alternative, with one typo allowed. */
const isCorrect = (question: InputQuestion, input: string): boolean => {
  const given = normalizeText(input);
  if (!given) return false;
  if (question.direction === "toWord") return given === normalizeText(question.answer);

  const alternatives = [
    question.answer,
    ...question.answer.split(/[,;/]|\batau\b|\bor\b/i),
  ]
    .map(normalizeText)
    .filter(Boolean);
  return alternatives.some((alt) => alt === given || (alt.length >= 5 && levenshtein(alt, given) <= 1));
};

const buildQuestions = (words: CustomWord[]): InputQuestion[] =>
  shuffle(
    words.flatMap((w) => [
      { wordId: w.id, direction: "toWord" as const, prompt: w.meaning, answer: w.word },
      { wordId: w.id, direction: "toMeaning" as const, prompt: w.word, answer: w.meaning },
    ]),
  );

export const WordQuiz: React.FC<WordQuizProps> = ({ words, onFinish, onClose }) => {
  const [round, setRound] = useState(0); // bump to restart with a new shuffle
  const deck = useMemo(() => shuffle(words), [words, round]);
  const questions = useMemo(() => buildQuestions(words), [words, round]);

  const [stage, setStage] = useState<Stage>("flashcard");

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [remembered, setRemembered] = useState<Set<string>>(new Set());

  // Input state
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set());
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [hintShown, setHintShown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (stage === "input") inputRef.current?.focus();
  }, [stage, qIndex]);

  const restart = () => {
    setRound((r) => r + 1);
    setStage("flashcard");
    setCardIndex(0);
    setFlipped(false);
    setRemembered(new Set());
    setQIndex(0);
    setAnswer("");
    setChecked(null);
    setWrongIds(new Set());
    setHintsLeft(MAX_HINTS);
    setHintShown(false);
  };

  // ── Flashcard ──
  const rateCard = (ok: boolean) => {
    const card = deck[cardIndex];
    if (ok) setRemembered((prev) => new Set(prev).add(card.id));
    setFlipped(false);
    if (cardIndex + 1 < deck.length) setCardIndex((i) => i + 1);
    else setStage("input");
  };

  // ── Input ──
  const question = questions[qIndex];
  const submitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (checked !== null) {
      next();
      return;
    }
    if (!answer.trim()) return;
    const ok = isCorrect(question, answer);
    setChecked(ok);
    if (!ok) setWrongIds((prev) => new Set(prev).add(question.wordId));
  };

  const showHint = () => {
    if (hintShown || hintsLeft === 0) return;
    setHintShown(true);
    setHintsLeft((n) => n - 1);
    inputRef.current?.focus();
  };

  const next = async () => {
    setAnswer("");
    setHintShown(false);
    setChecked(null);
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      return;
    }
    setStage("result");
    const passed = words.filter((w) => !wrongIds.has(w.id)).map((w) => w.id);
    setSaving(true);
    try {
      await onFinish(passed);
    } finally {
      setSaving(false);
    }
  };

  const passedWords = words.filter((w) => !wrongIds.has(w.id));
  const failedWords = words.filter((w) => wrongIds.has(w.id));

  const stageOrder: Stage[] = ["flashcard", "input", "result"];
  const stepClass = (s: Stage) => {
    const diff = stageOrder.indexOf(s) - stageOrder.indexOf(stage);
    return `shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition ${
      diff === 0
        ? "bg-indigo-600 text-white"
        : diff < 0
          ? "bg-gray-100 text-gray-700 dark:bg-neutral-700 dark:text-neutral-200"
          : "bg-gray-100 dark:bg-neutral-700 text-gray-400 dark:text-neutral-500"
    }`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="pop-in w-full max-w-lg bg-white dark:bg-neutral-800 rounded-2xl shadow-xl p-5 sm:p-7 relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-700"
          aria-label="Tutup quiz"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 mb-4 pr-8">
          {(["flashcard", "input", "result"] as const).map((s, i) => {
            const order = ["flashcard", "input", "result"].indexOf(stage);
            const done = i < order;
            return (
              <React.Fragment key={s}>
                {i > 0 && (
                  <span className={`h-0.5 flex-1 rounded ${done || i === order ? "bg-gray-400 dark:bg-neutral-500" : "bg-gray-200 dark:bg-neutral-700"}`} />
                )}
                <span className={stepClass(s)}>
                  {`${i + 1}. `}
                  {s === "flashcard" ? "Flashcard" : s === "input" ? "Tes Input" : "Hasil"}
                </span>
              </React.Fragment>
            );
          })}
        </div>

        {stage !== "result" && (
          <div className="w-full h-1.5 bg-gray-100 dark:bg-neutral-700 rounded-full mb-5 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{
                width: `${
                  stage === "flashcard"
                    ? (cardIndex / deck.length) * 100
                    : (qIndex / questions.length) * 100
                }%`,
              }}
            />
          </div>
        )}

        {stage === "flashcard" && (
          <>
            <p className="text-sm text-gray-500 dark:text-neutral-400 mb-3">
              Kartu {cardIndex + 1} dari {deck.length} — klik kartu untuk melihat arti.
            </p>
            <button
              type="button"
              data-guide="flip"
              onClick={() => setFlipped((f) => !f)}
              className="w-full h-52 [perspective:1000px] focus:outline-none"
            >
              <div
                className={`relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d] ${
                  flipped ? "[transform:rotateY(180deg)]" : ""
                }`}
              >
                <div className="absolute inset-0 [backface-visibility:hidden] rounded-xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-gray-900 dark:text-white flex flex-col items-center justify-center p-4">
                  <span className="text-xs uppercase tracking-widest opacity-75 mb-2">English</span>
                  <span className="text-3xl font-bold break-words text-center">{deck[cardIndex]?.word}</span>
                  <span className="absolute bottom-3 text-[0.7rem] text-gray-400">Ketuk untuk membalik</span>
                </div>
                <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-xl bg-gray-50 dark:bg-neutral-700 text-gray-900 dark:text-white flex flex-col items-center justify-center p-4 border border-gray-200 dark:border-neutral-600">
                  <span className="text-xs uppercase tracking-widest opacity-75 mb-2">Arti</span>
                  <span className="text-2xl font-semibold break-words text-center">{deck[cardIndex]?.meaning}</span>
                </div>
              </div>
            </button>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button
                onClick={() => rateCard(false)}
                disabled={!flipped}
                className="h-11 rounded-lg border border-gray-300 dark:border-neutral-600 text-gray-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-700 font-semibold text-sm disabled:opacity-40"
              >
                Belum ingat
              </button>
              <button
                data-guide="remember"
                onClick={() => rateCard(true)}
                disabled={!flipped}
                className="h-11 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-40"
              >
                Sudah ingat
              </button>
            </div>
          </>
        )}

        {stage === "input" && question && (
          <form onSubmit={submitAnswer} data-guide-direction={question.direction}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-neutral-400">
                Soal {qIndex + 1} dari {questions.length}
              </span>
              <span className="text-[0.65rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-neutral-700 dark:text-neutral-300">
                {question.direction === "toWord" ? "Indonesia → English" : "English → Indonesia"}
              </span>
            </div>
            <p className="text-sm text-gray-700 dark:text-neutral-300 mb-3">
              {question.direction === "toWord"
                ? "Tulis kata bahasa Inggris untuk arti ini:"
                : "Tulis arti kata ini dalam bahasa Indonesia:"}
            </p>
            <div className="relative rounded-xl bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 p-6 text-center text-gray-900 dark:text-white mb-4">
              <span className="block text-[0.65rem] uppercase tracking-widest text-gray-400 mb-1">
                {question.direction === "toWord" ? "Arti" : "English"}
              </span>
              <span className="block text-3xl font-bold break-words">{question.prompt}</span>
              {checked === null && !hintShown && (
                <button
                  type="button"
                  onClick={showHint}
                  disabled={hintsLeft === 0}
                  aria-label={hintsLeft > 0 ? `Lihat contekan (sisa ${hintsLeft})` : "Contekan habis"}
                  title={hintsLeft > 0 ? `Lihat contekan (sisa ${hintsLeft})` : "Contekan habis"}
                  className="absolute top-2 right-2 w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-yellow-50 dark:hover:bg-yellow-900/30 opacity-50 hover:opacity-100 focus-visible:opacity-100 disabled:opacity-30 disabled:grayscale"
                >
                  <Zap size={20} className="fill-yellow-400 text-yellow-500" />
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-yellow-400 text-gray-900 text-[0.65rem] leading-4 font-bold text-center">
                    {hintsLeft}
                  </span>
                </button>
              )}
              {hintShown && (
                <p
                  role="status"
                  className="pop-in mt-2 flex items-center justify-center gap-1.5 text-sm text-gray-600 dark:text-neutral-300"
                >
                  <Zap size={14} className="shrink-0 fill-yellow-400 text-yellow-500" />
                  <strong className="min-w-0 break-words">{question.answer}</strong>
                </p>
              )}
            </div>

            <input
              key={qIndex}
              ref={inputRef}
              data-guide="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              readOnly={checked !== null}
              placeholder={question.direction === "toWord" ? "Ketik dalam bahasa Inggris..." : "Ketik artinya..."}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`w-full border-2 rounded-xl px-4 py-3 text-base text-gray-800 dark:text-neutral-100 bg-gray-50 dark:bg-neutral-700/50 focus:outline-none transition ${
                checked === null
                  ? "border-gray-200 dark:border-neutral-600 focus:border-indigo-400"
                  : checked
                    ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                    : "border-red-400 bg-red-50 dark:bg-red-900/20 shake-x"
              }`}
            />

            {checked === true && (
              <div className="pop-in mt-3 flex items-center gap-2 rounded-xl bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 px-4 py-3 text-green-700 dark:text-green-300">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-green-500 text-white">
                  <Check size={16} />
                </span>
                <span className="font-semibold">Benar</span>
              </div>
            )}

            {checked === false && (
              <div className="pop-in mt-3 rounded-xl border border-red-200 dark:border-red-900/60 overflow-hidden text-sm">
                <div className="flex items-center gap-3 px-4 py-2.5 bg-red-50 dark:bg-red-900/30">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white shrink-0">
                    <X size={14} />
                  </span>
                  <span className="text-gray-500 dark:text-neutral-400 w-24 shrink-0">Jawabanmu</span>
                  <span className="font-semibold text-red-700 dark:text-red-300 line-through break-words">
                    {answer}
                  </span>
                </div>
                <div className="flex items-center gap-3 px-4 py-2.5 bg-green-50 dark:bg-green-900/20">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white shrink-0">
                    <Check size={14} />
                  </span>
                  <span className="text-gray-500 dark:text-neutral-400 w-24 shrink-0">Jawaban benar</span>
                  <span className="font-bold text-green-700 dark:text-green-300 break-words">{question.answer}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              data-guide="check"
              disabled={checked === null && !answer.trim()}
              className="mt-4 w-full h-11 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-40"
            >
              {checked === null ? "Cek Jawaban" : <>Lanjut <ArrowRight size={16} /></>}
            </button>
            {checked !== null && (
              <p className="mt-2 text-center text-[0.7rem] text-gray-400">Tekan Enter untuk lanjut</p>
            )}
          </form>
        )}

        {stage === "result" && (
          <div>
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-1">
              {passedWords.length}/{words.length} kata lulus
            </h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400 mb-4">
              Flashcard: {remembered.size}/{words.length} diingat. Kata yang semua soal input-nya benar
              masuk ke Progress Kata.
            </p>
            <div className="max-h-56 overflow-y-auto space-y-1.5 mb-5">
              {[...passedWords, ...failedWords].map((w) => {
                const ok = !wrongIds.has(w.id);
                return (
                  <div
                    key={w.id}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                      ok
                        ? "bg-green-50 dark:bg-green-900/30 text-green-800 dark:text-green-200"
                        : "bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-200"
                    }`}
                  >
                    <span className="font-semibold">{w.word}</span>
                    <span className="truncate ml-3 opacity-80">{w.meaning}</span>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={restart}
                disabled={saving}
                className="h-10 rounded-md border border-gray-300 dark:border-neutral-600 text-gray-700 dark:text-neutral-200 font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RotateCcw size={15} /> Ulangi
              </button>
              <button
                onClick={onClose}
                disabled={saving}
                className="h-10 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Selesai"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
