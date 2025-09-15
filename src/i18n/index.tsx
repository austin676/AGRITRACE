import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import hi from './hi.json';
import mr from './mr.json';
import or from './or.json';

type Locale = 'en' | 'hi' | 'mr' | 'or';

type Dict = typeof en;

const dictionaries: Record<Locale, Dict> = { en, hi, mr, or };

interface I18nContextValue {
  locale: Locale;
  t: (key: string) => string;
  setLocale: (l: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function lookup(dict: any, path: string): string | undefined {
  return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), dict);
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem('locale') as Locale) || 'en');

  useEffect(() => {
    localStorage.setItem('locale', locale);
  }, [locale]);

  const t = useMemo(() => {
    const dict = dictionaries[locale] || dictionaries.en;
    return (key: string) => lookup(dict, key) || key;
  }, [locale]);

  const value: I18nContextValue = useMemo(() => ({ locale, t, setLocale }), [locale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  return (
    <select
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      className="border border-gray-300 rounded-md px-2 py-1 text-sm bg-white"
    >
      <option value="en">English</option>
      <option value="hi">हिन्दी</option>
      <option value="mr">मराठी</option>
      <option value="or">ଓଡ଼ିଆ</option>
    </select>
  );
}



