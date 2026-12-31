import React from "react";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import type { Language } from "../../hooks/useLanguage";
import type { LandingContent } from "./content";

interface LandingNavProps {
  t: LandingContent;
  language: Language;
  onLanguageChange: (language: Language) => void;
}

export const LandingNav: React.FC<LandingNavProps> = ({ t, language, onLanguageChange }) => {
  const { isDarkMode, toggleTheme } = useTheme();
  const themeLabel = isDarkMode ? t.toLight : t.toDark;

  return (
    <header className="flex items-center gap-1 sm:gap-3 h-16 sm:h-20 px-3 sm:px-10 bg-white dark:bg-neutral-900">
      <Link to="/" className="flex items-center gap-1.5 sm:gap-2 mr-auto">
        <img src="/vocantara_logo.png" alt="" className="w-9 h-9 object-contain" />
        <span className="max-[359px]:hidden text-base sm:text-lg font-bold text-indigo-600 dark:text-indigo-400">Vocantara</span>
      </Link>

      <div className="inline-flex rounded-lg bg-gray-100 dark:bg-neutral-800 p-0.5" role="group" aria-label={t.languageLabel}>
        {(["id", "en"] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => onLanguageChange(code)}
            aria-pressed={language === code}
            aria-label={code === "id" ? "Bahasa Indonesia" : "English"}
            className={`w-8 sm:w-10 h-8 rounded-md text-xs font-semibold ${
              language === code
                ? "bg-white dark:bg-neutral-700 text-indigo-600 dark:text-indigo-300 shadow-sm"
                : "text-gray-600 dark:text-neutral-400"
            }`}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={themeLabel}
        title={themeLabel}
        className="w-9 h-9 inline-flex items-center justify-center rounded-full text-indigo-500 dark:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800"
      >
        {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <Link
        to="/login"
        className="h-9 px-3 sm:px-4 inline-flex items-center rounded-md border border-gray-300 dark:border-neutral-600 text-sm font-semibold text-gray-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-800 whitespace-nowrap"
      >
        {t.login}
      </Link>
    </header>
  );
};
