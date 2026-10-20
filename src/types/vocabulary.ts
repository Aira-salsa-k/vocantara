export interface Vocabulary {
  id: string;
  word: string;
  meaning: string;
  example: string;
  partOfSpeech: string;
  pronunciation?: string;
  synonyms?: string[];
  antonyms?: string[];
  phonetic?: string;
  createdAt?: any; // Firestore timestamp
}

/** A vocabulary entry before it is persisted (no id / timestamp yet). */
export type NewVocabulary = Omit<Vocabulary, "id" | "createdAt">;

/** Where a generated word came from — used to tell the user when fallback kicked in. */
export type VocabularySource = "api" | "wordlist" | "bundled";

export interface FilterInfo {
  isBlocked: boolean;
  severity: "high" | "medium" | "low" | "none";
  label?: string;
}
