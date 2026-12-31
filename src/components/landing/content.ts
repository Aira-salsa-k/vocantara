import type { Language } from "../../hooks/useLanguage";

interface Feature {
  title: string;
  desc: string;
}

export interface LandingContent {
  login: string;
  start: string;
  openMyWords: string;
  heroTitle: string;
  heroDesc: string;
  sampleLabel: string;
  nextWord: string;
  statsLabel: string;
  stats: { value: string; label: string }[];
  featuresTitle: string;
  featuresDesc: string;
  /** Four short steps, from new word to remembered. */
  journey: string[];
  generate: Feature;
  myWords: Feature;
  quiz: Feature;
  sentence: Feature;
  closingTitle: string;
  closingDesc: string;
  pause: string;
  play: string;
  toDark: string;
  toLight: string;
  languageLabel: string;
}

export const landingContent: Record<Language, LandingContent> = {
  id: {
    login: "Masuk",
    start: "Mulai Belajar",
    openMyWords: "Buka Kata Saya",
    heroTitle: "Hafal kosakata Inggris lewat menulis",
    heroDesc: "Dapatkan kata baru, tulis ulang sampai ingat, lalu uji lewat quiz. Bisa dicoba tanpa login.",
    sampleLabel: "Contoh kata",
    nextWord: "Hebat! Kata berikutnya",
    statsLabel: "Cara belajarnya",
    stats: [
      { value: "5 kata", label: "baru tiap generate" },
      { value: "3 kali", label: "tulis ulang per kata" },
      { value: "2 cara latihan", label: "ketik atau tulis tangan" },
    ],
    featuresTitle: "Dari kata baru sampai benar-benar hafal",
    featuresDesc: "Empat cara berlatih dalam satu tempat.",
    journey: ["Kata baru", "Tulis", "Quiz", "Rangkai kalimat"],
    generate: {
      title: "Generate Vocabulary",
      desc: "Lima kata baru sekali klik, lengkap dengan arti, contoh kalimat, dan terjemahan.",
    },
    myWords: {
      title: "Kata Saya",
      desc: "Simpan katamu sendiri, artinya terisi otomatis. Tulis ulang sampai 3 kali benar.",
    },
    quiz: {
      title: "Quiz",
      desc: "Mulai dari flashcard, lalu tes isian. Ada 7 contekan kalau kamu lupa.",
    },
    sentence: {
      title: "Merangkai Kalimat",
      desc: "Pakai kata-katamu dalam satu kalimat, lalu cek tata bahasanya.",
    },
    closingTitle: "Mulai dari lima kata hari ini",
    closingDesc: "Login kalau ingin progres dan level kamu tersimpan.",
    pause: "Jeda animasi",
    play: "Putar animasi",
    toDark: "Ganti ke mode gelap",
    toLight: "Ganti ke mode terang",
    languageLabel: "Bahasa",
  },
  en: {
    login: "Log in",
    start: "Start Learning",
    openMyWords: "Open My Words",
    heroTitle: "Learn English words by writing",
    heroDesc: "Get new words, rewrite them until they stick, then test yourself with a quiz. No login needed to try it.",
    sampleLabel: "Sample words",
    nextWord: "Great! Next word",
    statsLabel: "How it works",
    stats: [
      { value: "5 words", label: "in every batch" },
      { value: "3 times", label: "to rewrite each word" },
      { value: "2 ways", label: "type or write by hand" },
    ],
    featuresTitle: "From new word to one you really know",
    featuresDesc: "Four ways to practice in one place.",
    journey: ["New word", "Write", "Quiz", "Build sentences"],
    generate: {
      title: "Generate Vocabulary",
      desc: "Five new words in one click, with meanings, example sentences, and Indonesian translations.",
    },
    myWords: {
      title: "My Words",
      desc: "Save your own words and the meaning fills in for you. Rewrite each one until you get it right 3 times.",
    },
    quiz: {
      title: "Quiz",
      desc: "Start with flashcards, then type the answers. You get 7 hints for when you forget.",
    },
    sentence: {
      title: "Build Sentences",
      desc: "Use your words together in one sentence, then check the grammar.",
    },
    closingTitle: "Start with five words today",
    closingDesc: "Log in if you want to keep your progress and level.",
    pause: "Pause animation",
    play: "Play animation",
    toDark: "Switch to dark mode",
    toLight: "Switch to light mode",
    languageLabel: "Language",
  },
};
