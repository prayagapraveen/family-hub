## Why

Family Hub's UI is English-only, but the target users are a Swiss family where German, French, and Italian are everyday languages (plus Spanish for wider reach). People should be able to use the app in their own language and switch it at will. This change makes the **app's own interface** translatable into five languages with a user-controlled switcher. It is **Phase A** of the multi-language effort; translating the *content of scanned bills* (e.g. German item names → English) is a separate later phase and is explicitly out of scope here.

## What Changes

- **Internationalization framework**: add `i18next` + `react-i18next`, plus `expo-localization` to read the device locale. All user-facing UI strings move from hard-coded literals to translation keys resolved via the `useTranslation()` hook / `t('…')`.
- **Five languages**: English (`en`, the source/fallback), German (`de`), French (`fr`), Italian (`it`), Spanish (`es`). Translation resources live in JSON files, one per language.
- **Default + switch**: on first run the app picks the **device locale** if it's one of the five, else falls back to English. A new **Language** entry in Settings lets the user switch language at any time; the choice is **persisted** (via the existing AsyncStorage settings) and applied on next launch.
- **String coverage**: every screen's visible text is keyed — navigation labels/titles, tabs, buttons, form labels and placeholders, empty states, validation messages, confirmations, and the Shopping/Spending/Family/Settings/Calendar/Auth/Onboarding flows.
- **Pluralization & interpolation**: counts and inserted values (e.g. "3 bills", "added by {name}", "Last 30 days") use i18next interpolation/plurals rather than string concatenation.

Out of scope (later phases): translating **bill/receipt item names** or any scanned content; right-to-left layouts; fully localized date/number formats beyond what `date-fns` locales give for free (a nice-to-have noted in design); machine translation / LLMs.

## Capabilities

### New Capabilities
- `localization`: an i18n framework with five languages, device-default selection, a persisted user-facing language switcher, English fallback for missing keys, and translation coverage of all UI strings.

### Modified Capabilities
<!-- No baseline specs in openspec/specs/ yet. The Settings screen gains a Language entry and a picker (described in Impact), not a spec-level requirement change. -->

## Impact

- **New dependencies**: `i18next`, `react-i18next`, `expo-localization`.
- **New code**: `src/i18n/index.ts` (i18next init + resource registration + language helpers); `src/i18n/locales/{en,de,fr,it,es}.json` (translation resources, `en` authoritative); a `Language` settings sub-screen (`src/screens/Settings/LanguageScreen.tsx`) added to `SettingsStackNavigator` + `SettingsStackParamList`; an entry on `SettingsScreen`.
- **State**: a `language` field added to the settings slice and persisted through the existing `loadPreferences`/AsyncStorage `SETTINGS_KEY` mechanism. On `AppInitializer`/startup, the saved (or device-default) language is applied to i18next.
- **Touch surface**: every screen with literal UI text is edited to use `t('…')`. This is broad but mechanical — the bulk of the work. No logic changes, only string externalization.
- **No breaking changes**: behavior is identical in English; other languages are additive. No data, navigation-structure, or Firestore changes.
- **Quality note**: `en` is the source of truth; `de/fr/it/es` are translations of the same keys. Missing keys fall back to English so the app is never blank.
