import { enUS, de, fr, it, es, type Locale } from 'date-fns/locale';
import i18n from './index';

const LOCALES: Record<string, Locale> = { en: enUS, de, fr, it, es };

/**
 * date-fns `Locale` for the active app language, so `format()` renders weekday
 * and month names in the chosen language. Defaults to English. Read this at
 * render time (components using `useTranslation` re-render on language change).
 */
export function getDateFnsLocale(): Locale {
  return LOCALES[i18n.language] ?? enUS;
}
