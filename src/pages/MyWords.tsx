import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, PenLine, Plus } from "lucide-react";
import Swal from "sweetalert2";
import { auth } from "../firebase";
import { useCustomVocabulary } from "../hooks/useCustomVocabulary";
import { useProgress } from "../hooks/useProgress";
import { HomeProgressBar } from "../components/home/HomeProgressBar";
import { HomeHeader } from "../components/home/HomeHeader";
import { HomeFooter } from "../components/home/HomeFooter";
import OnboardingGuide from "../components/OnboardingGuide";
import { AddWordForm } from "../components/mywords/AddWordForm";
import { CustomWordCard, WRITE_TARGET } from "../components/mywords/CustomWordCard";
import { WordQuiz } from "../components/mywords/WordQuiz";
import type { CustomWord } from "../types/customVocabulary";

type Filter = "all" | "learning" | "mastered";

export const MyWords = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(auth.currentUser);
  useEffect(() => auth.onAuthStateChanged(setUser), []);

  const { words, loading, hasWord, addWord, updateWord, deleteWord, markMastered } =
    useCustomVocabulary(user);
  const { progressWords, progressLevel, progressPercent, levelThresholds } = useProgress(user);

  const [filter, setFilter] = useState<Filter>("all");
  const [showOnboarding, setShowOnboarding] = useState(false);
  /** Snapshot of the words being quizzed, so the quiz isn't disturbed when they get marked mastered. */
  const [quizWords, setQuizWords] = useState<CustomWord[] | null>(null);

  const learning = useMemo(() => words.filter((w) => !w.mastered), [words]);
  const mastered = useMemo(() => words.filter((w) => w.mastered), [words]);
  const practiced = useMemo(() => words.filter((w) => w.writeCount >= WRITE_TARGET).length, [words]);
  const visible = filter === "learning" ? learning : filter === "mastered" ? mastered : words;

  const startQuiz = (list: CustomWord[]) => {
    if (list.length === 0) return;
    setQuizWords(list);
  };

  const handleQuizFinish = async (passedIds: string[]) => {
    const newlyMastered = passedIds.filter((id) => words.find((w) => w.id === id && !w.mastered));
    if (newlyMastered.length === 0) return;
    try {
      const counted = await markMastered(newlyMastered);
      if (counted) {
        void Swal.fire({
          icon: "success",
          title: `+${newlyMastered.length} kata`,
          text: "Kata yang lulus quiz sudah masuk ke Progress Kata!",
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        const result = await Swal.fire({
          icon: "info",
          title: "Login untuk menyimpan poin",
          text: "Kata kamu sudah ditandai dikuasai, tapi poin Progress Kata hanya tersimpan jika kamu login.",
          showCancelButton: true,
          confirmButtonText: "Login",
          cancelButtonText: "Nanti saja",
          confirmButtonColor: "#4f46e5",
        });
        if (result.isConfirmed) navigate("/login");
      }
    } catch (error) {
      console.error("Error saving quiz result:", error);
      void Swal.fire({ icon: "error", title: "Gagal menyimpan hasil quiz", text: "Silakan coba lagi." });
    }
  };

  const filterButton = (value: Filter, label: string, count: number) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
        filter === value
          ? "bg-indigo-600 text-white border border-indigo-600"
          : "bg-white dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border border-gray-200 dark:border-neutral-700 hover:border-gray-300 dark:hover:border-neutral-500"
      }`}
    >
      {label} <span className="opacity-70">({count})</span>
    </button>
  );

  return (
    <>
      <HomeHeader onHelpClick={() => setShowOnboarding(true)} />

      <div className="min-h-screen w-full bg-gray-100 dark:bg-neutral-900 flex flex-col transition-colors duration-300">
        {/* Same bar as the Home actions section */}
        <section className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-700 w-full transition-colors">
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center text-center gap-3">
            <div className="flex flex-col sm:flex-row justify-center items-center gap-3 w-full">
              <Link
                to="/"
                className="flex items-center justify-center gap-2 w-full max-w-[250px] h-10 px-4 rounded-md border border-gray-300 dark:border-neutral-600 text-gray-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-800 font-semibold text-sm transition"
              >
                <ArrowLeft size={16} /> Kembali ke Home
              </Link>
              <button
                onClick={() => startQuiz(learning)}
                disabled={learning.length === 0}
                className="flex items-center justify-center gap-2 w-full max-w-[250px] h-10 px-6 rounded-md font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                <Brain className="w-4 h-4" />
                Mulai Quiz ({learning.length})
              </button>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-4xl mt-3 text-left">
              {[
                {
                  icon: Plus,
                  title: "Tambah kata",
                  desc: "Ketik atau tulis kata baru. Artinya bisa terisi otomatis.",
                  stat: `${words.length} kata tersimpan`,
                },
                {
                  icon: PenLine,
                  title: "Latihan tulis",
                  desc: `Tulis ulang setiap kata sampai ${WRITE_TARGET} kali benar.`,
                  stat: `${practiced} dari ${words.length} selesai`,
                },
                {
                  icon: Brain,
                  title: "Ikuti quiz",
                  desc: "Flashcard, lalu tes isian. Kata yang lulus masuk Progress Kata.",
                  stat: `${mastered.length} kata lulus`,
                },
              ].map(({ icon: Icon, title, desc, stat }, i) => (
                <li
                  key={title}
                  className="flex flex-col rounded-xl bg-gray-50 dark:bg-neutral-800 p-4"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="flex items-center justify-center w-9 h-9 shrink-0 rounded-lg bg-white dark:bg-neutral-900 text-indigo-600 dark:text-indigo-300 shadow-sm">
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <div className="leading-tight">
                      <p className="text-[11px] font-medium text-gray-400 dark:text-neutral-500">Langkah {i + 1}</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-neutral-100">{title}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-neutral-400 leading-relaxed flex-1">{desc}</p>
                  <p className="mt-3 pt-3 border-t border-gray-200/70 dark:border-neutral-700 text-xs font-medium text-gray-700 dark:text-neutral-300">
                    {stat}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <HomeProgressBar
          progressWords={progressWords}
          progressLevel={progressLevel}
          progressPercent={progressPercent}
          levelThresholds={levelThresholds}
        />

        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16">
          <AddWordForm
            isDuplicate={hasWord}
            onAdd={async (entry) => {
              await addWord(entry);
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-10 mb-4">
            <div className="flex flex-wrap gap-2">
              {filterButton("all", "Semua", words.length)}
              {filterButton("learning", "Dipelajari", learning.length)}
              {filterButton("mastered", "Dikuasai", mastered.length)}
            </div>
            {mastered.length > 0 && (
              <button
                onClick={() => startQuiz(words)}
                className="self-start sm:self-auto h-9 px-4 rounded-md border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-sm font-semibold transition"
                title="Ulangi semua kata, termasuk yang sudah dikuasai (tidak menambah poin lagi)"
              >
                Review semua
              </button>
            )}
          </div>

          {loading ? (
            <p className="text-center text-gray-500 dark:text-neutral-400 py-10">Memuat kata...</p>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[20vh] border-2 border-dashed border-gray-200 dark:border-neutral-700 rounded-xl bg-gray-50 dark:bg-neutral-800 p-8 text-center">
              <h2 className="text-lg font-semibold text-gray-600 dark:text-neutral-300 mb-1">
                {words.length === 0 ? "Belum ada kata." : "Tidak ada kata di kategori ini."}
              </h2>
              {words.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-neutral-400">
                  Ketik kata pertamamu di atas. Kata tersimpan otomatis.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {visible.map((item) => (
                <CustomWordCard
                  key={item.id}
                  item={item}
                  onDelete={(id) => void deleteWord(id)}
                  onWriteCorrect={(id) => {
                    // Stop writing once the target is reached: extra practice costs no Firestore writes.
                    if (item.writeCount < WRITE_TARGET) void updateWord(id, { writeCount: item.writeCount + 1 });
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <HomeFooter />
      </div>

      {quizWords && (
        <WordQuiz words={quizWords} onFinish={handleQuizFinish} onClose={() => setQuizWords(null)} />
      )}
      {showOnboarding && <OnboardingGuide onFinish={() => setShowOnboarding(false)} />}
    </>
  );
};
