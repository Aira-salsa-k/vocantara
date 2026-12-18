import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import type { CustomWord, NewCustomWord } from "../types/customVocabulary";
import { addProgressWordsToBatch } from "../services/progressService";

const COLLECTION = "customVocabulary";
const GUEST_STORAGE_KEY = "vocantaraCustomWords";

export const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const readGuestWords = (): CustomWord[] => {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CustomWord[]) : [];
  } catch {
    return [];
  }
};

const writeGuestWords = (words: CustomWord[]) => {
  localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(words));
};

/** Session cache so revisiting the page doesn't re-read every word from Firestore. */
let sessionCache: { uid: string; words: CustomWord[] } | null = null;

export const useCustomVocabulary = (user: User | null) => {
  const cached = user && sessionCache?.uid === user.uid ? sessionCache.words : null;
  const [words, setWords] = useState<CustomWord[]>(cached ?? []);
  const [loading, setLoading] = useState(!cached);

  // Keep the cache in step with every local change (add / update / delete).
  useEffect(() => {
    if (user && !loading) sessionCache = { uid: user.uid, words };
  }, [user, words, loading]);

  const fetchWords = useCallback(async (force = true) => {
    if (!force && user && sessionCache?.uid === user.uid) {
      setWords(sessionCache.words);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (!user) {
        setWords(readGuestWords());
        return;
      }
      const snap = await getDocs(query(collection(db, COLLECTION), where("userId", "==", user.uid)));
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          word: data.word ?? "",
          meaning: data.meaning ?? "",
          mastered: !!data.mastered,
          writeCount: data.writeCount ?? 0,
          createdAt: data.createdAt?.toMillis?.() ?? data.createdAtMs ?? 0,
        } satisfies CustomWord;
      });
      setWords(list.sort((a, b) => b.createdAt - a.createdAt));
    } catch (error) {
      console.error("Error fetching custom words:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchWords(false);
  }, [fetchWords]);

  /** Keeps guest data in localStorage in sync with state. */
  const commitGuest = useCallback((updater: (prev: CustomWord[]) => CustomWord[]) => {
    setWords((prev) => {
      const next = updater(prev);
      writeGuestWords(next);
      return next;
    });
  }, []);

  const hasWord = useCallback(
    (word: string) => words.some((w) => normalizeText(w.word) === normalizeText(word)),
    [words],
  );

  const addWord = useCallback(
    async ({ word, meaning }: NewCustomWord): Promise<CustomWord> => {
      const createdAt = Date.now();
      const base = { word: word.trim(), meaning: meaning.trim(), mastered: false, writeCount: 0 };

      if (!user) {
        const entry: CustomWord = { ...base, id: `guest-${crypto.randomUUID()}`, createdAt };
        commitGuest((prev) => [entry, ...prev]);
        return entry;
      }

      const ref = await addDoc(collection(db, COLLECTION), {
        ...base,
        userId: user.uid,
        createdAt: serverTimestamp(),
        createdAtMs: createdAt,
      });
      const entry: CustomWord = { ...base, id: ref.id, createdAt };
      setWords((prev) => [entry, ...prev]);
      return entry;
    },
    [user, commitGuest],
  );

  const updateWord = useCallback(
    async (id: string, changes: Partial<Omit<CustomWord, "id" | "createdAt">>) => {
      if (!user) {
        commitGuest((prev) => prev.map((w) => (w.id === id ? { ...w, ...changes } : w)));
        return;
      }
      setWords((prev) => prev.map((w) => (w.id === id ? { ...w, ...changes } : w)));
      try {
        await updateDoc(doc(db, COLLECTION, id), changes);
      } catch (error) {
        console.error("Error updating custom word:", error);
        await fetchWords();
      }
    },
    [user, commitGuest, fetchWords],
  );

  const deleteWord = useCallback(
    async (id: string) => {
      if (!user) {
        commitGuest((prev) => prev.filter((w) => w.id !== id));
        return;
      }
      setWords((prev) => prev.filter((w) => w.id !== id));
      try {
        await deleteDoc(doc(db, COLLECTION, id));
      } catch (error) {
        console.error("Error deleting custom word:", error);
        await fetchWords();
      }
    },
    [user, commitGuest, fetchWords],
  );

  /**
   * Marks words as mastered after they pass the quiz and adds them to "Progress Kata".
   * Returns false for guests (nothing is counted until they log in).
   */
  const markMastered = useCallback(
    async (ids: string[]): Promise<boolean> => {
      const targets = words.filter((w) => ids.includes(w.id) && !w.mastered);
      if (targets.length === 0) return !!user;

      if (!user) {
        commitGuest((prev) => prev.map((w) => (ids.includes(w.id) ? { ...w, mastered: true } : w)));
        return false;
      }

      const batch = writeBatch(db);
      targets.forEach((w) => batch.update(doc(db, COLLECTION, w.id), { mastered: true }));
      addProgressWordsToBatch(batch, user.uid, targets.map((w) => w.word));
      await batch.commit();

      setWords((prev) => prev.map((w) => (ids.includes(w.id) ? { ...w, mastered: true } : w)));
      return true;
    },
    [words, user, commitGuest],
  );

  return { words, loading, hasWord, addWord, updateWord, deleteWord, markMastered };
};
