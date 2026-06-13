## 1. i18n framework

- [x] 1.1 Add deps: `i18next`, `react-i18next`, `expo-localization`
- [x] 1.2 Create `src/i18n/index.ts` — init i18next (`fallbackLng: 'en'`, `supportedLngs: [en,de,fr,it,es]`, interpolation/plurals), register resources, and export helpers (`resolveInitialLanguage`, `setLanguage`)
- [x] 1.3 Create `src/i18n/locales/en.json` as the authoritative key set (start with `common.*`); create empty/mirrored `de.json`, `fr.json`, `it.json`, `es.json`
- [x] 1.4 Import the i18n init once at app entry so `useTranslation()` works everywhere

## 2. Language preference + default

- [x] 2.1 Add a `language` field to the settings slice + persist it through the existing `loadPreferences`/AsyncStorage (`SETTINGS_KEY`) flow; add an `updateLanguage` action/thunk that also calls `i18n.changeLanguage`
- [x] 2.2 On startup (`AppInitializer`, after `loadPreferences`), apply: saved preference → device locale (via `expo-localization`, if supported) → English
- [x] 2.3 Add `Language` to `SettingsStackParamList` + `SettingsStackNavigator`; add a `Language` row to `SettingsScreen`
- [x] 2.4 Build `src/screens/Settings/LanguageScreen.tsx` — list the five languages by native name, check the active one, switch + persist on select

## 3. String externalization (screen by screen)

- [x] 3.1 Navigation: tab labels and stack titles (`MainTabNavigator`, all `*StackNavigator` `title`s, side rail)
- [x] 3.2 Common/shared: buttons, confirmations (`confirmDestructive`), empty states, validation messages (validation.ts now i18n)
- [x] 3.3 Auth + Onboarding screens — incl. validation.ts (i18n singleton) + web-safe onboarding alerts
- [x] 3.4 Calendar + Event screens (incl. quick-add modal) — also wires date-fns locale so weekday/month names translate
- [x] 3.5 Shopping screens + modals (list, add/edit, manage shops, receipt review)
- [x] 3.6 Spending screens (bills list, bill detail, bill review, insights) — incl. interpolation/plurals ("Last 30 days", "N bills", "added by {name}")
- [x] 3.7 Family + Settings screens (family list, add/edit member, invitation share, title presets, labels, theme, notifications)

## 4. Translations

- [x] 4.1 Fill `de.json`, `fr.json`, `it.json`, `es.json` from the finalized `en.json` keys
- [x] 4.2 Add a key-parity check (test/script) that fails if any language is missing keys present in `en.json`

## 5. Verification

- [x] 5.1 `npm run type-check` passes; full test suite green
- [~] 5.2 Manual: switch through all five languages in Settings; confirm immediate re-render, persistence across reload, device-locale default on a fresh load, and no blank/untranslated strings on each screen
