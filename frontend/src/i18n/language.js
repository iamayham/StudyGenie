import { useEffect, useState } from "react";

export const LANGUAGE_STORAGE_KEY = "landingLanguage";
const LANGUAGE_EVENT = "landing-language-changed";

export const getInitialLanguage = () => {
  const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (savedLanguage === "en" || savedLanguage === "ar") {
    return savedLanguage;
  }
  const browserIsArabic =
    typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("ar");
  return browserIsArabic ? "ar" : "en";
};

export const setGlobalLanguage = (nextLanguage) => {
  if (nextLanguage !== "en" && nextLanguage !== "ar") return;
  localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
  window.dispatchEvent(new CustomEvent(LANGUAGE_EVENT, { detail: nextLanguage }));
};

export const useAppLanguage = () => {
  const [language, setLanguage] = useState(() => getInitialLanguage());

  useEffect(() => {
    const handleLanguageChanged = (event) => {
      const nextLanguage = event?.detail;
      if (nextLanguage === "en" || nextLanguage === "ar") {
        setLanguage(nextLanguage);
      }
    };

    const handleStorage = (event) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        const nextLanguage = event.newValue;
        if (nextLanguage === "en" || nextLanguage === "ar") {
          setLanguage(nextLanguage);
        }
      }
    };

    window.addEventListener(LANGUAGE_EVENT, handleLanguageChanged);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(LANGUAGE_EVENT, handleLanguageChanged);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const changeLanguage = (nextLanguage) => {
    setGlobalLanguage(nextLanguage);
  };

  return {
    language,
    isArabic: language === "ar",
    dir: language === "ar" ? "rtl" : "ltr",
    setLanguage: changeLanguage,
  };
};
