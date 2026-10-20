import { create } from "zustand";
import type { Vocabulary } from "../types/vocabulary";

interface VocabularyState {
  vocabulary: Vocabulary[];
  loading: boolean;
  setVocabulary: (vocabulary: Vocabulary[]) => void;
  setLoading: (loading: boolean) => void;
  prependVocabulary: (items: Vocabulary[]) => void;
  removeVocabularyItem: (id: string) => void;
  clearVocabularyList: () => void;
}

export const useVocabularyStore = create<VocabularyState>((set) => ({
  vocabulary: [],
  loading: false,

  setVocabulary: (vocabulary) => set({ vocabulary }),

  setLoading: (loading) => set({ loading }),

  prependVocabulary: (items) =>
    set((state) => ({
      vocabulary: [...items, ...state.vocabulary],
    })),

  removeVocabularyItem: (id) =>
    set((state) => ({
      vocabulary: state.vocabulary.filter((item) => item.id !== id),
    })),

  clearVocabularyList: () => set({ vocabulary: [] }),
}));
