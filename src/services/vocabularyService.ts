import { z } from "zod";
import { OFFLINE_WORDLIST, OFFLINE_TRANSLATION_MAP } from "../data/offlineWordList";
import { OFFLINE_VOCABULARY } from "../data/offlineVocabulary";
import type { NewVocabulary, VocabularySource } from "../types/vocabulary";

// ─── Tuning ──────────────────────────────────────────────────────────────────
const RANDOM_WORD_TIMEOUT_MS = 2_500;
const DEFINITION_TIMEOUT_MS = 3_000;
/** Synonyms/antonyms are optional extras — never let them slow a card down. */
const RELATED_TIMEOUT_MS = 1_500;
/** Hard ceiling for one "Generate" click. Whatever isn't done by then is replaced by bundled words. */
const GENERATE_BUDGET_MS = 7_000;
/** After this, stop waiting for API words if the offline list already filled the batch. */
const PREFER_API_WINDOW_MS = 3_500;
/** How long a provider is skipped after an outage (5xx / network / timeout). */
const PROVIDER_COOLDOWN_MS = 60_000;
/** Extra offline candidates looked up in parallel to absorb words that have no definition. */
const OFFLINE_OVERSAMPLE = 3;
const MAX_RELATED_WORDS = 5;

// ─── Zod schemas (validate untrusted API payloads) ───────────────────────────
const RandomWordsSchema = z.array(z.string());

const DictionaryDefinitionSchema = z.object({
  definition: z.string().min(1),
  example: z.string().optional(),
  synonyms: z.array(z.string()).default([]),
  antonyms: z.array(z.string()).default([]),
});

const DictionaryEntrySchema = z.object({
  word: z.string(),
  phonetic: z.string().optional(),
  phonetics: z.array(z.object({ text: z.string().optional() })).default([]),
  meanings: z
    .array(
      z.object({
        partOfSpeech: z.string().default(""),
        definitions: z.array(DictionaryDefinitionSchema).default([]),
        synonyms: z.array(z.string()).default([]),
        antonyms: z.array(z.string()).default([]),
      }),
    )
    .default([]),
});
const DictionaryResponseSchema = z.array(DictionaryEntrySchema).min(1);
type DictionaryEntry = z.infer<typeof DictionaryEntrySchema>;

const DatamuseWordSchema = z.object({
  word: z.string(),
  tags: z.array(z.string()).default([]),
  defs: z.array(z.string()).default([]),
});
const DatamuseResponseSchema = z.array(DatamuseWordSchema);
const DatamuseRelatedSchema = z.array(z.object({ word: z.string() }));

// ─── Errors ──────────────────────────────────────────────────────────────────
class HttpError extends Error {
  constructor(readonly status: number, url: string) {
    super(`HTTP ${status} for ${url}`);
    this.name = "HttpError";
  }
}

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "AbortError";

/** True when the failure means "the service is unhealthy" rather than "this word has no entry". */
const isOutage = (error: unknown): boolean => {
  if (error instanceof HttpError) return error.status >= 500 || error.status === 429;
  if (error instanceof z.ZodError) return false;
  return true; // network error, CORS failure, timeout
};

// ─── Circuit breaker ─────────────────────────────────────────────────────────
type ProviderName = "randomWordApi" | "dictionaryApi" | "datamuse";
const providerDownUntil = new Map<ProviderName, number>();

const isProviderAvailable = (name: ProviderName): boolean =>
  (providerDownUntil.get(name) ?? 0) <= Date.now();

const markProviderDown = (name: ProviderName): void => {
  providerDownUntil.set(name, Date.now() + PROVIDER_COOLDOWN_MS);
  console.warn(`[vocabulary] ${name} unavailable, skipping for ${PROVIDER_COOLDOWN_MS / 1000}s`);
};

// ─── Fetch helpers ───────────────────────────────────────────────────────────
/**
 * Child AbortSignal that fires on timeout OR when the parent aborts.
 * Hand-rolled instead of `AbortSignal.any` / `AbortSignal.timeout` for older Safari support.
 */
const createLinkedSignal = (timeoutMs: number, parent?: AbortSignal) => {
  const controller = new AbortController();
  const abort = () => controller.abort(new DOMException("Cancelled", "AbortError"));
  const timer = setTimeout(
    () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
    timeoutMs,
  );
  const onParentAbort = () => controller.abort(parent?.reason);
  if (parent?.aborted) onParentAbort();
  else parent?.addEventListener("abort", onParentAbort, { once: true });

  return {
    signal: controller.signal,
    abort,
    dispose: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onParentAbort);
    },
  };
};

const fetchJson = async <S extends z.ZodType>(
  url: string,
  schema: S,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<z.infer<S>> => {
  const linked = createLinkedSignal(timeoutMs, signal);
  try {
    const res = await fetch(url, { signal: linked.signal });
    if (!res.ok) throw new HttpError(res.status, url);
    return schema.parse(await res.json());
  } finally {
    linked.dispose();
  }
};

/** Runs a provider call; records outages; rethrows only caller-initiated aborts. */
const callProvider = async <T>(
  name: ProviderName,
  signal: AbortSignal | undefined,
  run: () => Promise<T>,
): Promise<T | null> => {
  if (!isProviderAvailable(name)) return null;
  try {
    return await run();
  } catch (error) {
    if (signal?.aborted) throw signal.reason ?? error;
    if (isOutage(error)) markProviderDown(name);
    return null;
  }
};

// ─── Word sources ────────────────────────────────────────────────────────────
const SINGLE_WORD = /^[a-z]+(?:-[a-z]+)?$/;
const normalizeWord = (word: string) => word.trim().toLowerCase();
const isPhrase = (word: string) => /\s/.test(word);

const ALL_OFFLINE_WORDS = Array.from(new Set(OFFLINE_WORDLIST.map(normalizeWord)));
const OFFLINE_PHRASES: readonly string[] = ALL_OFFLINE_WORDS.filter((w) => isPhrase(w));
const OFFLINE_SINGLE_WORDS: readonly string[] = ALL_OFFLINE_WORDS.filter((w) => !isPhrase(w));

/** Unbiased random sample (partial Fisher–Yates) — `sort(() => Math.random() - 0.5)` is biased. */
const sampleRandom = <T>(source: readonly T[], size: number): T[] => {
  const pool = [...source];
  const n = Math.min(size, pool.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
};

const fetchRandomApiWords = async (count: number, signal?: AbortSignal): Promise<string[]> =>
  (await callProvider("randomWordApi", signal, () =>
    fetchJson(
      `https://random-word-api.herokuapp.com/word?number=${count}`,
      RandomWordsSchema,
      RANDOM_WORD_TIMEOUT_MS,
      signal,
    ),
  )) ?? [];

// ─── Definition providers ────────────────────────────────────────────────────
const uniqueLimited = (words: string[]) =>
  Array.from(new Set(words.map((w) => w.trim()).filter(Boolean))).slice(0, MAX_RELATED_WORDS);

const mapDictionaryEntry = (entry: DictionaryEntry): NewVocabulary | null => {
  const candidates = entry.meanings.flatMap((meaning) =>
    meaning.definitions.map((definition) => ({ meaning, definition })),
  );
  // Prefer a definition that ships with an example sentence — better for learners.
  const picked = candidates.find((c) => c.definition.example) ?? candidates[0];
  if (!picked) return null;

  const { meaning, definition } = picked;
  return {
    word: entry.word,
    pronunciation: entry.phonetic ?? entry.phonetics.find((p) => p.text)?.text ?? "",
    meaning: definition.definition,
    partOfSpeech: meaning.partOfSpeech,
    example: definition.example ?? "",
    synonyms: uniqueLimited([...definition.synonyms, ...meaning.synonyms]),
    antonyms: uniqueLimited([...definition.antonyms, ...meaning.antonyms]),
  };
};

const lookupDictionaryApi = (word: string, signal?: AbortSignal) =>
  callProvider("dictionaryApi", signal, async () => {
    try {
      const entries = await fetchJson(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        DictionaryResponseSchema,
        DEFINITION_TIMEOUT_MS,
        signal,
      );
      return mapDictionaryEntry(entries[0]);
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) return null; // word simply unknown
      throw error;
    }
  });

const DATAMUSE_POS: Record<string, string> = {
  n: "noun",
  v: "verb",
  adj: "adjective",
  adv: "adverb",
};

/** Leading grammatical tags, e.g. "(transitive)", "(countable, uncountable)". */
const GRAMMAR_LABELS =
  /^(?:\((?:(?:ambi|in)?transitive|(?:un)?countable|plural|singular|usually plural|uncommon|rare|informal|colloquial)(?:,\s*[^)]*)?\)\s*)+/i;

const lookupDatamuse = (word: string, signal?: AbortSignal) =>
  callProvider("datamuse", signal, async () => {
    const base = "https://api.datamuse.com/words";
    const q = encodeURIComponent(word);
    const [defsResult, synResult, antResult] = await Promise.allSettled([
      fetchJson(`${base}?sp=${q}&md=dpr&ipa=1&max=1`, DatamuseResponseSchema, DEFINITION_TIMEOUT_MS, signal),
      fetchJson(`${base}?rel_syn=${q}&max=${MAX_RELATED_WORDS}`, DatamuseRelatedSchema, RELATED_TIMEOUT_MS, signal),
      fetchJson(`${base}?rel_ant=${q}&max=${MAX_RELATED_WORDS}`, DatamuseRelatedSchema, RELATED_TIMEOUT_MS, signal),
    ]);
    if (defsResult.status === "rejected") throw defsResult.reason;

    const entry = defsResult.value[0];
    if (!entry || normalizeWord(entry.word) !== normalizeWord(word)) return null;

    // Datamuse defs look like "v\t(transitive) To give up ..."
    const parsed = entry.defs
      .map((raw) => {
        const [posCode = "", ...rest] = raw.split("\t");
        return { posCode, meaning: rest.join("\t").replace(GRAMMAR_LABELS, "").trim() };
      })
      .filter((d) => d.meaning.length > 0);
    // Prefer a general sense over domain-specific ones like "(mineralogy) ...".
    const picked = parsed.find((d) => !d.meaning.startsWith("(")) ?? parsed[0];
    if (!picked) return null;
    const { posCode, meaning } = picked;

    const ipa = entry.tags.find((t) => t.startsWith("ipa_pron:"))?.slice("ipa_pron:".length);
    const related = (r: typeof synResult) =>
      r.status === "fulfilled" ? uniqueLimited(r.value.map((w) => w.word)) : [];

    return {
      word: entry.word,
      pronunciation: ipa ? `/${ipa}/` : "",
      meaning,
      partOfSpeech: DATAMUSE_POS[posCode] ?? "",
      example: "",
      synonyms: related(synResult),
      antonyms: related(antResult),
    } satisfies NewVocabulary;
  });

/** dictionaryapi.dev (richer: examples) → Datamuse (broader coverage, independent infra). */
const lookupDefinition = async (word: string, signal?: AbortSignal): Promise<NewVocabulary | null> =>
  (await lookupDictionaryApi(word, signal)) ?? (await lookupDatamuse(word, signal));

// ─── Public API ──────────────────────────────────────────────────────────────
export interface GeneratedVocabulary {
  item: NewVocabulary;
  source: VocabularySource;
}

export interface GenerateVocabularyOptions {
  count: number;
  /** Lower-cased words the user already has; they will not be generated again. */
  existingWords: ReadonlySet<string>;
  signal?: AbortSignal;
}

/**
 * Resolves an offline candidate:
 * - Single words attempt rich dictionary lookup first.
 * - Phrases or words without dictionary entries fall back cleanly
 *   (preserving Indonesian hints if available, or providing an entry for translation).
 */
const resolveOfflineCandidate = async (
  word: string,
  signal: AbortSignal,
): Promise<NewVocabulary> => {
  if (!isPhrase(word)) {
    try {
      const item = await lookupDefinition(word, signal);
      if (item) return item;
    } catch {
      // dictionary lookup failed / aborted, continue to fallback
    }
  }

  return {
    word,
    pronunciation: "",
    meaning: OFFLINE_TRANSLATION_MAP[word] ?? "",
    partOfSpeech: isPhrase(word) ? "phrase" : "vocabulary",
    example: "",
    synonyms: [],
    antonyms: [],
  };
};

/**
 * Ordered, de-duplicated selection of at most `count` fresh results.
 * Intentionally mixes in phrases when available so the vocabulary bank is diverse.
 */
const pickFresh = (
  groups: GeneratedVocabulary[][],
  count: number,
  existingWords: ReadonlySet<string>,
): GeneratedVocabulary[] => {
  const picked: GeneratedVocabulary[] = [];
  const seen = new Set<string>();

  const tryAdd = (result: GeneratedVocabulary) => {
    if (picked.length >= count) return false;
    const key = normalizeWord(result.item.word);
    if (seen.has(key) || existingWords.has(key)) return false;
    seen.add(key);
    picked.push(result);
    return true;
  };

  const all = groups.flat();

  // Actively mix in at least 1-2 phrases if present in candidates
  const phraseCandidates = all.filter((r) => isPhrase(r.item.word));
  for (const p of phraseCandidates.slice(0, 2)) {
    tryAdd(p);
  }

  // Fill remainder with words (API, offline single words, bundled)
  for (const result of all) {
    if (picked.length >= count) break;
    tryAdd(result);
  }

  return picked;
};

/**
 * Produces `count` new vocabulary entries as fast as possible.
 *
 * - API words and offline candidates (words + phrases) are processed **in parallel**.
 * - Words without dictionary definitions are NOT discarded — they are included with
 *   available translation hints or left open for the in-app "Translate Word" feature.
 * - Bounded by `GENERATE_BUDGET_MS`; any shortfall is filled from `OFFLINE_VOCABULARY`.
 */
export const generateVocabulary = async ({
  count,
  existingWords,
  signal,
}: GenerateVocabularyOptions): Promise<GeneratedVocabulary[]> => {
  const run = createLinkedSignal(GENERATE_BUDGET_MS, signal);
  const isFresh = (w: string) => !existingWords.has(w);

  const apiResults: GeneratedVocabulary[] = [];
  const offlineResults: GeneratedVocabulary[] = [];
  let apiPhaseDone = false;
  let preferApiWindowOver = false;

  const finishIfEnough = () => {
    const apiEnough = pickFresh([apiResults], count, existingWords).length >= count;
    const totalEnough = pickFresh([apiResults, offlineResults], count, existingWords).length >= count;
    if (apiEnough || ((apiPhaseDone || preferApiWindowOver) && totalEnough)) run.abort();
  };
  const preferApiTimer = setTimeout(() => {
    preferApiWindowOver = true;
    finishIfEnough();
  }, PREFER_API_WINDOW_MS);

  const resolveApiInto = (words: string[]) =>
    Promise.all(
      words.map(async (w) => {
        try {
          const item = await lookupDefinition(w, run.signal);
          if (item) {
            apiResults.push({ item, source: "api" });
            finishIfEnough();
          }
        } catch {
          // budget exhausted or aborted
        }
      }),
    );

  const resolveOfflineInto = (words: string[]) =>
    Promise.all(
      words.map(async (w) => {
        try {
          const item = await resolveOfflineCandidate(w, run.signal);
          offlineResults.push({ item, source: "wordlist" });
          finishIfEnough();
        } catch {
          // aborted
        }
      }),
    );

  try {
    // Mix phrases and single words into offline candidates
    const phraseQuota = Math.max(1, Math.round(count * 0.3));
    const wordQuota = count - phraseQuota;

    const freshPhrases = OFFLINE_PHRASES.filter(isFresh);
    const freshWords = OFFLINE_SINGLE_WORDS.filter(isFresh);

    const pickedPhrases = sampleRandom(freshPhrases, phraseQuota + 1);
    const pickedWords = sampleRandom(freshWords, wordQuota + OFFLINE_OVERSAMPLE);

    const offlineCandidates = [...pickedPhrases, ...pickedWords];

    const apiPhase = fetchRandomApiWords(count, run.signal)
      .catch((): string[] => [])
      .then((words) =>
        resolveApiInto(
          words.map(normalizeWord).filter((w) => SINGLE_WORD.test(w) && isFresh(w)),
        ),
      )
      .finally(() => {
        apiPhaseDone = true;
        finishIfEnough();
      });

    await Promise.all([apiPhase, resolveOfflineInto(offlineCandidates)]);
    signal?.throwIfAborted();

    const bundled = sampleRandom(OFFLINE_VOCABULARY, OFFLINE_VOCABULARY.length).map(
      (item): GeneratedVocabulary => ({ item, source: "bundled" }),
    );
    return pickFresh([apiResults, offlineResults, bundled], count, existingWords);
  } finally {
    clearTimeout(preferApiTimer);
    run.dispose();
  }
};
