import { useEffect, useState } from "react";

export type Language = "id" | "en";

const LANGUAGE_KEY = "vocantaraLanguage";

/** Landing page language: remembers the user's choice, Indonesian by default. */
export const useLanguage = () => {
  const [language, setLanguage] = useState<Language>(() =>
    localStorage.getItem(LANGUAGE_KEY) === "en" ? "en" : "id",
  );

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, language);
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language;
    return () => {
      root.lang = previous;
    };
  }, [language]);

  return { language, setLanguage };
};
