import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const SUPPORTED_LANGUAGES = ["en", "mr", "hi"];
const LanguageContext = createContext({
  language: "en",
  setLanguage: () => {},
});

function readSavedLanguage() {
  try {
    const saved = localStorage.getItem("speedo_lang");
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : "en";
  } catch {
    return "en";
  }
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(readSavedLanguage);

  const setLanguage = React.useCallback((nextLanguage) => {
    if (!SUPPORTED_LANGUAGES.includes(nextLanguage)) return;
    setLanguageState(nextLanguage);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("speedo_lang", language);
    } catch {
      // Storage can be unavailable in private browsing; the in-memory choice still works.
    }
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({ language, setLanguage }),
    [language, setLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
