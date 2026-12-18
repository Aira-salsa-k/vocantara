/** A word the user typed in themselves (not generated). */
export interface CustomWord {
  id: string;
  word: string;
  meaning: string;
  /** True once the word passed the input quiz and was counted toward "Progress Kata". */
  mastered: boolean;
  /** How many times the user wrote the word correctly in the writing practice. */
  writeCount: number;
  createdAt: number; // epoch ms
}

export type NewCustomWord = Pick<CustomWord, "word" | "meaning">;
