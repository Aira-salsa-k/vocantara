import type { Vocabulary } from "../../types/vocabulary";

export interface SampleWord extends Vocabulary {
  /** Indonesian translation of the word and of its example sentence. */
  translation: string;
  exampleTranslation: string;
}

/** Sample data for the live components on the landing page. Nothing here is ever saved. */
export const sampleWords: SampleWord[] = [
  {
    id: "landing-brave",
    word: "brave",
    partOfSpeech: "adjective",
    pronunciation: "/breɪv/",
    meaning: "Ready to face danger or pain without showing fear.",
    example: "She was brave enough to try again.",
    translation: "berani",
    exampleTranslation: "Dia cukup berani untuk mencoba lagi.",
  },
  {
    id: "landing-journey",
    word: "journey",
    partOfSpeech: "noun",
    pronunciation: "/ˈdʒɜːni/",
    meaning: "The act of travelling from one place to another.",
    example: "Every journey starts with one step.",
    translation: "perjalanan",
    exampleTranslation: "Setiap perjalanan dimulai dari satu langkah.",
  },
  {
    id: "landing-grow",
    word: "grow",
    partOfSpeech: "verb",
    pronunciation: "/ɡrəʊ/",
    meaning: "To become bigger or more developed.",
    example: "Small habits grow over time.",
    translation: "tumbuh",
    exampleTranslation: "Kebiasaan kecil tumbuh seiring waktu.",
  },
];
