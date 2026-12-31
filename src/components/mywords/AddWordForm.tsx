import React, { useCallback, useEffect, useRef, useState } from "react";
import { Info, Keyboard, Languages, Loader2, PenLine, Plus } from "lucide-react";
import { HandwritingPad } from "./HandwritingPad";
import { translateIndoToEngService, translateWordService } from "../../services/translate";
import { normalizeText } from "../../hooks/useCustomVocabulary";
import type { NewCustomWord } from "../../types/customVocabulary";

const AUTO_TRANSLATE_KEY = "vocantaraAutoTranslate";
const TRANSLATE_DEBOUNCE_MS = 700;
const AUTO_SAVE_MS = 2000;
const INPUT_MODE_KEY = "vocantaraAddWordMode";
const FAILED_RESULTS = new Set(["Terjemahan gagal", "Tidak ditemukan"]);

interface AddWordFormProps {
  onAdd: (entry: NewCustomWord) => Promise<void>;
  isDuplicate: (word: string) => boolean;
  /** Guide demo: use this canned translation (no network) and leave the user's saved settings alone. */
  demoTranslation?: string;
}

export const AddWordForm: React.FC<AddWordFormProps> = ({ onAdd, isDuplicate, demoTranslation }) => {
  const demo = demoTranslation !== undefined;
  const wordId = demo ? "demo-add-word" : "add-word";
  const meaningId = demo ? "demo-add-meaning" : "add-meaning";
  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [autoTranslate, setAutoTranslate] = useState(
    () => demo || localStorage.getItem(AUTO_TRANSLATE_KEY) !== "false",
  );
  const [translating, setTranslating] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedWord, setSavedWord] = useState("");
  const [mode, setMode] = useState<"keyboard" | "pen">(() =>
    !demo && localStorage.getItem(INPUT_MODE_KEY) === "pen" ? "pen" : "keyboard",
  );
  /** Pen candidates per field, so a misread word can be swapped with one tap. */
  const [candidates, setCandidates] = useState<{ word: string[]; meaning: string[] }>({ word: [], meaning: [] });
  /** Bumped after a save to give both pads a fresh, empty canvas. */
  const [padKey, setPadKey] = useState(0);
  /** Bumped whenever the auto-save countdown restarts, to restart its CSS animation. */
  const [countdownKey, setCountdownKey] = useState(0);
  const [countingDown, setCountingDown] = useState(false);

  /** Once the user types the meaning by hand, auto-translate must not overwrite it. */
  const meaningEditedRef = useRef(false);
  /** Set when we change `word` ourselves, so it isn't translated again. */
  const skipTranslateRef = useRef(false);
  const requestIdRef = useRef(0);
  const wordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!demo) localStorage.setItem(AUTO_TRANSLATE_KEY, String(autoTranslate));
  }, [autoTranslate, demo]);

  const validationError = (w: string, m: string): string => {
    if (!w.trim() || !m.trim()) return "Kata dan artinya wajib diisi.";
    if (normalizeText(w) === normalizeText(m)) return "Arti tidak boleh sama dengan katanya.";
    if (isDuplicate(w)) return `"${w.trim()}" sudah ada di daftar kata kamu.`;
    return "";
  };

  const translate = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const requestId = ++requestIdRef.current;
    const stale = () => requestId !== requestIdRef.current;
    setTranslating(true);
    setNotice("");
    try {
      const toIndo =
        demoTranslation !== undefined
          ? await new Promise<string>((resolve) => setTimeout(() => resolve(demoTranslation), 600))
          : await translateWordService(trimmed);
      if (stale()) return;
      if (FAILED_RESULTS.has(toIndo)) {
        setNotice("Terjemahan otomatis gagal, silakan isi arti secara manual.");
        return;
      }

      // Unchanged after EN→ID usually means the user typed an Indonesian word: flip it.
      if (normalizeText(toIndo) === normalizeText(trimmed)) {
        const toEng = await translateIndoToEngService(trimmed);
        if (stale()) return;
        if (!FAILED_RESULTS.has(toEng) && normalizeText(toEng) !== normalizeText(trimmed)) {
          skipTranslateRef.current = true;
          setWord(toEng);
          setMeaning(trimmed);
          meaningEditedRef.current = false;
          setNotice(`"${trimmed}" adalah bahasa Indonesia, jadi kata diubah menjadi "${toEng}".`);
          return;
        }
      }

      setMeaning(toIndo);
      meaningEditedRef.current = false;
    } finally {
      if (!stale()) setTranslating(false);
    }
  };

  // Auto-translate shortly after the user stops typing.
  useEffect(() => {
    if (skipTranslateRef.current) {
      skipTranslateRef.current = false;
      return;
    }
    if (!autoTranslate || meaningEditedRef.current || !word.trim()) return;
    const timer = setTimeout(() => void translate(word), TRANSLATE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, autoTranslate]);

  const save = useCallback(async () => {
    const problem = validationError(word, meaning);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setSaving(true);
    setCountingDown(false);
    try {
      await onAdd({ word, meaning });
      setSavedWord(word.trim());
      setPadKey((k) => k + 1);
      setCandidates({ word: [], meaning: [] });
      setWord("");
      setMeaning("");
      setNotice("");
      meaningEditedRef.current = false;
      requestIdRef.current++; // drop any translation still in flight
      setTranslating(false);
      wordInputRef.current?.focus();
    } catch (err) {
      console.error(err);
      setError("Gagal menyimpan kata. Coba lagi.");
    } finally {
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, meaning, onAdd]);

  // Auto-save 2 s after the last change, once both fields are valid.
  useEffect(() => {
    setCountingDown(false);
    if (translating || saving || validationError(word, meaning)) return;
    setCountingDown(true);
    setCountdownKey((k) => k + 1);
    const timer = setTimeout(() => void save(), AUTO_SAVE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, meaning, translating, saving]);

  useEffect(() => {
    if (!savedWord) return;
    const timer = setTimeout(() => setSavedWord(""), 2500);
    return () => clearTimeout(timer);
  }, [savedWord]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void save();
  };

  const switchMode = (next: "keyboard" | "pen") => {
    setMode(next);
    localStorage.setItem(INPUT_MODE_KEY, next);
  };

  const candidateChips = (field: "word" | "meaning") =>
    candidates[field].length > 0 && (
      <div className="flex flex-wrap items-center gap-1.5 mt-1">
        <span className="text-xs text-gray-500 dark:text-neutral-400">Bukan itu? Pilih:</span>
        {candidates[field].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              if (field === "word") setWord(c);
              else {
                meaningEditedRef.current = true;
                setMeaning(c);
              }
              setCandidates((prev) => ({ ...prev, [field]: [] }));
            }}
            className="px-2 py-0.5 rounded-md border border-gray-200 dark:border-neutral-600 text-xs text-gray-700 dark:text-neutral-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
          >
            {c}
          </button>
        ))}
      </div>
    );

  /** Pen mode shows the recognised text as plain text instead of a keyboard input. */
  const penResult = (value: string, placeholder: string) => (
    <div
      className={`mt-1.5 min-h-[3rem] flex items-center rounded-lg border border-gray-200 dark:border-neutral-600 px-4 py-2.5 text-base ${
        value ? "text-gray-900 dark:text-white font-medium" : "text-gray-400 dark:text-neutral-500"
      }`}
      aria-live="polite"
    >
      {value || placeholder}
    </div>
  );

  const inputClass =
    "w-full border border-gray-200 dark:border-neutral-600 rounded-lg px-4 py-3 text-base text-gray-800 dark:text-neutral-100 bg-gray-50 dark:bg-neutral-700/50 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 focus:bg-white dark:focus:bg-neutral-700 transition";

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-neutral-800 rounded-xl border border-gray-100 dark:border-neutral-700 shadow-sm p-5 sm:p-6 max-w-xl mx-auto w-full"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Tambah Kata</h2>
        <div className="flex items-center gap-4">
        <div className="inline-flex rounded-lg bg-gray-100 dark:bg-neutral-700 p-0.5" role="group" aria-label="Cara input">
          {(["keyboard", "pen"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                mode === m
                  ? "bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm"
                  : "text-gray-500 dark:text-neutral-400 hover:text-gray-700"
              }`}
            >
              {m === "keyboard" ? <Keyboard size={14} /> : <PenLine size={14} />}
              {m === "keyboard" ? "Keyboard" : "Pen"}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <span className="text-xs font-medium text-gray-600 dark:text-neutral-300">Terjemah otomatis</span>
          <input
            type="checkbox"
            className="sr-only peer"
            checked={autoTranslate}
            onChange={(e) => setAutoTranslate(e.target.checked)}
          />
          <span className="relative w-9 h-5 rounded-full bg-gray-300 dark:bg-neutral-600 peer-checked:bg-indigo-600 transition after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
        </label>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <label htmlFor={wordId} className="text-sm font-medium text-gray-700 dark:text-neutral-300">
            Kata atau frasa (bahasa Inggris)
          </label>
          {mode === "keyboard" ? (
            <input
            id={wordId}
            data-guide="word"
            ref={wordInputRef}
            className={`${inputClass} mt-1.5`}
            value={word}
            onChange={(e) => {
              setWord(e.target.value);
              setError("");
            }}
            placeholder="contoh: resilient"
            maxLength={80}
            autoComplete="off"
            autoCapitalize="off"
          />
          ) : (
            penResult(word, "Tulisan kata akan muncul di sini")
          )}
          {mode === "pen" && (
            <div className="mt-2">
              <HandwritingPad
                key={`word-${padKey}`}
                language="en"
                height={110}
                showGuess={false}
                hint="Tulis kata bahasa Inggris"
                onClear={() => {
                  setWord("");
                  setCandidates((c) => ({ ...c, word: [] }));
                }}
                onRecognized={(list) => {
                  if (list[0]) {
                    setWord(list[0]);
                    setError("");
                  }
                  setCandidates((c) => ({ ...c, word: list.slice(1, 5) }));
                  return false; // keep the ink so the user can keep writing
                }}
              />
              {candidateChips("word")}
            </div>
          )}
        </div>

        <div>
          <label htmlFor={meaningId} className="text-sm font-medium text-gray-700 dark:text-neutral-300 flex items-center gap-1.5">
            Arti (bahasa Indonesia)
            {translating && <Loader2 className="w-3 h-3 animate-spin text-gray-400" />}
            {mode === "pen" && (
              <button
                type="button"
                onClick={() => void translate(word)}
                disabled={!word.trim() || translating}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-indigo-600 dark:text-neutral-400 dark:hover:text-indigo-300 disabled:opacity-40"
              >
                <Languages className="w-3.5 h-3.5" /> Terjemahkan
              </button>
            )}
          </label>
          {mode === "keyboard" ? (
          <div className="flex gap-2 mt-1.5">
            <input
              id={meaningId}
              data-guide="meaning"
              className={inputClass}
              value={meaning}
              onChange={(e) => {
                meaningEditedRef.current = true;
                setMeaning(e.target.value);
                setError("");
              }}
              placeholder={translating ? "Menerjemahkan..." : "contoh: tangguh"}
              maxLength={160}
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => void translate(word)}
              disabled={!word.trim() || translating}
              title="Terjemahkan sekarang"
              className="shrink-0 px-4 rounded-lg border border-gray-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-gray-500 dark:text-neutral-300 hover:text-indigo-600 hover:border-indigo-300 dark:hover:text-indigo-300 disabled:opacity-40 transition"
            >
              <Languages className="w-5 h-5" />
            </button>
          </div>
          ) : (
            penResult(meaning, translating ? "Menerjemahkan..." : "Tulis arti, atau biarkan terisi otomatis")
          )}
          {mode === "pen" && (
            <div className="mt-2">
              <HandwritingPad
                key={`meaning-${padKey}`}
                language="id"
                height={110}
                showGuess={false}
                hint="Tulis artinya dalam bahasa Indonesia"
                onClear={() => {
                  setMeaning("");
                  meaningEditedRef.current = false;
                  setCandidates((c) => ({ ...c, meaning: [] }));
                }}
                onRecognized={(list) => {
                  if (list[0]) {
                    meaningEditedRef.current = true;
                    setMeaning(list[0]);
                    setError("");
                  }
                  setCandidates((c) => ({ ...c, meaning: list.slice(1, 5) }));
                  return false;
                }}
              />
              {candidateChips("meaning")}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-gray-600 dark:text-neutral-300 bg-gray-50 dark:bg-neutral-700/50 border border-gray-200 dark:border-neutral-600 rounded-lg px-3 py-2">
          <Info className="w-3.5 h-3.5 mt-px shrink-0" /> {notice}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        data-guide="save"
        disabled={saving}
        className="relative overflow-hidden mt-5 w-full h-11 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
      >
        {countingDown && (
          <span
            key={countdownKey}
            className="absolute inset-y-0 left-0 bg-white/15 autosave-progress"
            style={{ animationDuration: `${AUTO_SAVE_MS}ms` }}
          />
        )}
        <span className="relative inline-flex items-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {saving ? "Menyimpan..." : countingDown ? "Tersimpan otomatis..." : "Simpan Kata"}
        </span>
      </button>

      <p
        className={`mt-2 h-4 text-center text-xs font-medium text-green-600 dark:text-green-400 transition-opacity ${
          savedWord ? "opacity-100" : "opacity-0"
        }`}
      >
        Tersimpan: {savedWord}
      </p>
    </form>
  );
};
