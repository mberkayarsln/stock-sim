import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { tr } from './tr';
import { en } from './en';

export type Language = 'tr' | 'en';
export type LanguagePref = Language | 'system';

const STORAGE_KEY = 'language_pref';

export function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
}

function resolve(pref: LanguagePref): Language {
  return pref === 'system' ? deviceLanguage() : pref;
}

i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

interface LanguageState {
  pref: LanguagePref;
  language: Language;
  setPref: (pref: LanguagePref) => void;
}

export const useLanguage = create<LanguageState>((set) => ({
  pref: 'system',
  language: deviceLanguage(),
  setPref: (pref) => {
    const language = resolve(pref);
    i18n.changeLanguage(language);
    set({ pref, language });
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => undefined);
  },
}));

export async function restoreLanguage(): Promise<void> {
  try {
    const stored = (await AsyncStorage.getItem(STORAGE_KEY)) as LanguagePref | null;
    if (stored === 'tr' || stored === 'en' || stored === 'system') {
      const language = resolve(stored);
      await i18n.changeLanguage(language);
      useLanguage.setState({ pref: stored, language });
    }
  } catch {
    return;
  }
}

export function currentLanguage(): Language {
  return i18n.language === 'tr' ? 'tr' : 'en';
}

export function localeTag(): string {
  return currentLanguage() === 'tr' ? 'tr-TR' : 'en-US';
}

export { i18n };
