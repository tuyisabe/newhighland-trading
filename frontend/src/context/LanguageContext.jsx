import React, { createContext, useContext, useState, useCallback } from 'react';
import translations from '../i18n/translations';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'nh_lang';

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && translations[saved] ? saved : 'en';
  });

  const setLang = useCallback((nextLang) => {
    if (!translations[nextLang]) return;
    localStorage.setItem(STORAGE_KEY, nextLang);
    setLangState(nextLang);
  }, []);

  const t = useCallback(
    (key, fallback = '') => translations[lang]?.[key] || translations.en[key] || fallback || key,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
