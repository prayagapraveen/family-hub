## Context

The app is React Native Web (browser) + Firebase, English-only with hard-coded UI strings. Settings already persist via the settings slice + `AsyncStorage` (`SETTINGS_KEY`, `loadPreferences`). The Settings screen is a list of nav rows into sub-screens (Notification Preferences, Theme, Labels, Title presets). This change externalizes UI strings into an i18n layer and adds a language switcher — Phase A; translating scanned bill content is deferred.

## Goals / Non-Goals

**Goals:**
- One i18n framework, five languages (en/de/fr/it/es), English as source + fallback.
- Default to the device locale; let the user switch and persist the choice.
- Cover all UI strings via keys, with interpolation/plurals for dynamic text.
- Keep English behavior byte-identical; other languages are additive.

**Non-Goals:**
- Translating bill/receipt item names or any scanned content (Phase B).
- RTL layouts; full date/number locale formatting beyond `date-fns` locales (noted as optional).
- Any backend, LLM, or data changes.

## Decisions

### Library: `i18next` + `react-i18next` (+ `expo-localization`)
The de-facto standard for React/React Native, works under react-native-web, supports interpolation, plurals, namespaces, and a fallback chain. `expo-localization` reads the device locale for the first-run default.
**Why over hand-rolling:** plurals and fallback are easy to get wrong; i18next is battle-tested and the `useTranslation()` hook is ergonomic. Alternatives (LinguiJS, a custom dict) rejected — react-i18next has the widest RN support and simplest integration here.

### Resource layout: one JSON per language, flat-ish nested keys
`src/i18n/locales/{en,de,fr,it,es}.json`, keyed by area then string (e.g. `shopping.scanReceipt`, `common.cancel`, `spending.lastNDays`). `en.json` is authoritative; the others mirror its keys. A single default namespace keeps it simple; split later only if files get unwieldy.
**Why:** flat-per-language files are easy to translate and diff; nested keys group by screen for findability.

### Init + language resolution
`src/i18n/index.ts` initializes i18next with all resources, `fallbackLng: 'en'`, and `supportedLngs`. Resolution order at startup: **saved preference → device locale (if supported) → English**. Changing language calls `i18n.changeLanguage(lng)` and writes the choice to the settings slice (persisted via the existing AsyncStorage flow). `AppInitializer` applies the resolved language on boot (after `loadPreferences`).
**Why store in the existing settings slice:** reuse the proven persistence; no new storage mechanism.

### String externalization
Replace literals with `t('key')` via `useTranslation()`. Dynamic text uses interpolation (`t('spending.addedBy', { name })`) and plurals (`t('spending.billCount', { count })`). This is the broad, mechanical bulk of the change — no logic edits. Work screen-by-screen; `en.json` grows as the source, then de/fr/it/es are filled from it.
**Translation source:** en authored by us; de/fr/it/es produced as part of the change (human/assisted translation of the en keys). Missing keys fall back to English, so partial translations never break the UI.

### Switcher UX
A **Language** row in Settings → a `LanguageScreen` listing the five languages (native names: Deutsch, Français, Italiano, Español, English) with the active one checked. Selecting one switches immediately and persists.

### Dates/numbers (optional, noted)
`date-fns` formatting can take a locale; wiring the active language's `date-fns` locale is a small, optional enhancement for fully localized dates. Currency stays `CHF`. Left as a follow-up within this change if time permits, not required for Phase A's core.

## Risks / Trade-offs

- **Large mechanical surface** (every screen's strings) → do it screen-by-screen; the fallback means partially-keyed screens still work, so it can land incrementally.
- **Translation quality** for de/fr/it/es → en is authoritative; translations are reviewable JSON; native-speaker review recommended before shipping. Fallback prevents blanks.
- **Missed literals** → a "no untranslated literal" review per screen; optionally a lint/grep pass for stray quotes in JSX text.
- **Bundle size** (5 resource files) → small (UI strings only); acceptable, and could lazy-load non-active languages later if needed.
- **Key drift** between languages → keep `en.json` as the contract; a simple key-parity check (script/test) can flag missing keys.

## Migration Plan

- Additive: new deps, i18n module, locale files, a settings sub-screen, and string externalization. No data/navigation-structure/Firestore changes; English behavior unchanged.
- Rollout can be incremental (screen by screen) thanks to English fallback.
- Rollback: keep English the default; the switcher and non-en files are inert if removed.

## Open Questions

- Do/should we wire `date-fns` locales for fully localized dates now, or defer? (Leaning: defer; low priority for Phase A.)
- One namespace or split per feature area? (Leaning: one namespace to start.)
- Who reviews de/fr/it/es translations before release? (Recommend a native-speaker pass; fallback covers gaps meanwhile.)
