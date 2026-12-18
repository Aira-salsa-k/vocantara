import { useCallback, useEffect, useMemo, useRef } from "react";
import type { User } from "firebase/auth";
import {
  collection,
  serverTimestamp,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import type { NewVocabulary, Vocabulary } from "../types/vocabulary";
import Swal from "sweetalert2";
import {
  generateVocabulary,
  isAbortError,
  type GeneratedVocabulary,
} from "../services/vocabularyService";
import { useVocabularyStore } from "../store/useVocabularyStore";

const VOCABULARY_COLLECTION = "vocabulary";
const WORDS_PER_GENERATE = 5;
/** Firestore allows at most 500 operations per batch. */
const MAX_BATCH_OPS = 500;
/** uid whose vocabulary is already in the store, so remounting Home doesn't re-read it. */
let loadedForUid: string | null = null;

const toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3500,
  timerProgressBar: true,
});

const sortByNewest = (list: Vocabulary[]): Vocabulary[] =>
  [...list].sort((a, b) => {
    const dateA = a.createdAt?.toDate?.() || new Date(0);
    const dateB = b.createdAt?.toDate?.() || new Date(0);
    return dateB.getTime() - dateA.getTime();
  });

/** Persists all new words in ONE round-trip and returns them with their Firestore ids. */
const saveVocabularyBatch = async (userId: string, items: NewVocabulary[]): Promise<Vocabulary[]> => {
  const batch = writeBatch(db);
  const localTimestamp = Timestamp.now();

  const saved = items.map((item) => {
    const ref = doc(collection(db, VOCABULARY_COLLECTION));
    batch.set(ref, { ...item, createdAt: serverTimestamp(), userId });
    return { ...item, id: ref.id, createdAt: localTimestamp };
  });

  await batch.commit();
  return saved;
};

const notifyGenerateResult = (results: GeneratedVocabulary[]) => {
  if (results.length === 0) {
    void toast.fire({
      icon: "warning",
      title: "Tidak ada kata atau frasa baru yang bisa dibuat. Coba lagi nanti.",
    });
    return;
  }
  const fromApi = results.filter((r) => r.source === "api").length;
  if (fromApi < results.length) {
    void toast.fire({
      icon: "info",
      title: "Sebagian kosakata/frasa diambil dari bank cadangan offline.",
    });
  }
};

export const useVocabulary = (user: User | null) => {
  const vocabulary = useVocabularyStore((state) => state.vocabulary);
  const loading = useVocabularyStore((state) => state.loading);
  const setVocabulary = useVocabularyStore((state) => state.setVocabulary);
  const setLoading = useVocabularyStore((state) => state.setLoading);
  const prependVocabulary = useVocabularyStore((state) => state.prependVocabulary);
  const removeVocabularyItem = useVocabularyStore((state) => state.removeVocabularyItem);
  const clearVocabularyList = useVocabularyStore((state) => state.clearVocabularyList);

  const generateAbortRef = useRef<AbortController | null>(null);

  // Derived state: always in sync with `vocabulary`
  const existingWords = useMemo(
    () => new Set(vocabulary.map((item) => item.word.toLowerCase())),
    [vocabulary],
  );

  const fetchVocabulary = useCallback(async (force = true): Promise<void> => {
    if (!user) return;
    // The Zustand store already holds this user's list (e.g. coming back from another page).
    if (!force && loadedForUid === user.uid) return;
    try {
      const q = query(collection(db, VOCABULARY_COLLECTION), where("userId", "==", user.uid));
      const querySnapshot = await getDocs(q);
      const vocabList = querySnapshot.docs.map((d) => ({ ...d.data(), id: d.id })) as Vocabulary[];
      setVocabulary(sortByNewest(vocabList));
      loadedForUid = user.uid;
    } catch (error) {
      console.error("Error fetching vocabulary:", error);
    }
  }, [user, setVocabulary]);

  useEffect(() => {
    void fetchVocabulary(false);
  }, [fetchVocabulary]);

  // Cancel any in-flight generation when the component using this hook unmounts.
  useEffect(() => () => generateAbortRef.current?.abort(), []);

  const handleGenerateVocabulary = useCallback(async () => {
    if (generateAbortRef.current) return; // guard against double clicks
    const controller = new AbortController();
    generateAbortRef.current = controller;
    setLoading(true);

    try {
      const results = await generateVocabulary({
        count: WORDS_PER_GENERATE,
        existingWords,
        signal: controller.signal,
      });
      const items = results.map((r) => r.item);

      const newEntries: Vocabulary[] = user
        ? await saveVocabularyBatch(user.uid, items)
        : items.map((item) => ({ ...item, id: `guest-${crypto.randomUUID()}` }));

      if (controller.signal.aborted) return;
      // Reactive Zustand update
      prependVocabulary(newEntries);
      notifyGenerateResult(results);
    } catch (error) {
      if (isAbortError(error)) return;
      console.error("Error generating vocabulary:", error);
      void toast.fire({ icon: "error", title: "Gagal menyimpan vocabulary. Silakan coba lagi." });
    } finally {
      if (generateAbortRef.current === controller) {
        generateAbortRef.current = null;
        setLoading(false);
      }
    }
  }, [existingWords, user, setLoading, prependVocabulary]);

  const handleDeleteSingleVocabulary = useCallback(
    async (vocabId: string) => {
      removeVocabularyItem(vocabId);
      if (!user) return;
      try {
        await deleteDoc(doc(db, VOCABULARY_COLLECTION, vocabId));
      } catch (error) {
        console.error("Error deleting single vocabulary:", error);
        await fetchVocabulary(); // roll back to server state
      }
    },
    [user, removeVocabularyItem, fetchVocabulary],
  );

  const handleClearVocabulary = useCallback(async () => {
    try {
      void Swal.fire({
        title: "Clearing your data...",
        text: "Please wait a moment",
        allowOutsideClick: false,
        allowEscapeKey: false,
        customClass: { popup: "swal-wide" },
        didOpen: () => {
          Swal.showLoading();
        },
      });

      if (user) {
        // Ids are already in the store: no need to re-read every document before deleting.
        const ids = useVocabularyStore
          .getState()
          .vocabulary.map((v) => v.id)
          .filter((id) => !id.startsWith("guest-"));
        for (let i = 0; i < ids.length; i += MAX_BATCH_OPS) {
          const batch = writeBatch(db);
          ids.slice(i, i + MAX_BATCH_OPS).forEach((id) => batch.delete(doc(db, VOCABULARY_COLLECTION, id)));
          await batch.commit();
        }
      }

      clearVocabularyList();

      await Swal.fire({
        icon: "success",
        iconColor: "#8f7febff",
        title: "Deleted!",
        text: "Your vocabulary has been cleared.",
        confirmButtonColor: "#2563eb",
        timer: 1300,
        showConfirmButton: false,
        customClass: { popup: "swal-wide" },
      });
    } catch (error) {
      console.error("Error clearing vocabulary:", error);
      void Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Something went wrong while clearing your vocabulary.",
        confirmButtonColor: "#2563eb",
      });
    }
  }, [user, clearVocabularyList]);

  return {
    vocabulary,
    loading,
    existingWords,
    handleGenerateVocabulary,
    handleClearVocabulary,
    handleDeleteSingleVocabulary,
  };
};
