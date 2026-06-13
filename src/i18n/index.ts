import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import es from './locales/es.json';

export const SUPPORTED_LANGUAGES = ['en', 'de', 'fr', 'it', 'es'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

// Native display names for the language picker.
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  es: 'Español',
};

const isSupported = (lng: string | null | undefined): lng is Language =>
  !!lng && (SUPPORTED_LANGUAGES as readonly string[]).includes(lng);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    de: { translation: de },
    fr: { translation: fr },
    it: { translation: it },
    es: { translation: es },
  },
  lng: 'en',
  fallbackLng: 'en',
  supportedLngs: SUPPORTED_LANGUAGES as unknown as string[],
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

/** Resolve the language to use: saved preference → device locale → English. */
export function resolveInitialLanguage(
  saved: string | null | undefined,
  deviceTag: string | null | undefined,
): Language {
  if (isSupported(saved)) return saved;
  const device = (deviceTag ?? '').slice(0, 2).toLowerCase();
  if (isSupported(device)) return device;
  return 'en';
}

export function setLanguage(lng: Language): void {
  if (i18n.language !== lng) i18n.changeLanguage(lng);
}

export default i18n;
