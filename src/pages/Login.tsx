import React from "react";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { AuthForm } from "../components/Auth";
import { WordFan } from "../components/landing/WordFan";
import { useTheme } from "../hooks/useTheme";

export const Login = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  const themeLabel = isDarkMode ? "Ganti ke mode terang" : "Ganti ke mode gelap";

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-neutral-900 transition-colors">
      {/* Same frame as the landing page: thin strips left and right. */}
      <div className="flex-1 flex flex-col mx-2 sm:mx-4 lg:mx-0 border-x border-gray-200 dark:border-neutral-700">
        <header className="flex items-center justify-between h-16 sm:h-20 px-4 sm:px-10 border-b border-gray-200 dark:border-neutral-700">
          <Link to="/" className="flex items-center gap-2">
            <img src="/vocantara_logo.png" alt="" className="w-9 h-9 object-contain" />
            <span className="text-base sm:text-lg font-bold text-indigo-600 dark:text-indigo-400">Vocantara</span>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-indigo-500 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2">
          <div className="min-w-0 flex items-start lg:items-center justify-center px-4 sm:px-10 py-10 sm:py-12 bg-gray-50 dark:bg-neutral-900">
            <AuthForm />
          </div>
          <div className="hidden lg:flex min-w-0 flex-col items-center justify-center overflow-hidden px-10 py-12 text-center bg-gray-100 dark:bg-neutral-950/60 border-l border-gray-200 dark:border-neutral-700">
            <WordFan className="scale-75 xl:scale-90" />
            <p className="mt-10 max-w-sm text-2xl font-medium tracking-tight leading-snug text-balance text-gray-900 dark:text-white">
              Tulis ulang sampai ingat, lalu uji lewat quiz
            </p>
            <p className="mt-2 text-gray-600 dark:text-neutral-400">Progres dan level kamu tersimpan di akunmu.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
