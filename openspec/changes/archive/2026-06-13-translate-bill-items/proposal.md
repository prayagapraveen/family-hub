## Why

Scanned bills keep their item names in the language printed on the receipt (a Migros receipt reads `Milch`, `Brot`, `Eier`). A family member who runs the app in another language may not recognise those words. This is **Phase B** of the multi-language effort (Phase A, `app-localization`, translated the app's own UI). It is a **niche convenience** — only the subset of users whose app language differs from their receipts' language benefit — so it must stay cheap, opt-in, and never get in the way of everyone else.

## What Changes

- **Bundled bilingual dictionary** of common grocery item names across the five supported languages (`de`, `fr`, `it`, `es`, `en`). No network, no API, no ML — a static lookup shipped in the bundle.
- **Item-name lookup helper** that, given a scanned item name and the user's chosen language, returns a translation **only when** the item is recognised in the dictionary **and** its source language differs from the user's language. Matching is case/whitespace-insensitive (reusing the existing `normalizedName`).
- **Secondary translation line** under the original item name on the **Bill detail** screen: the original label stays primary; the translation in the user's chosen language renders beneath it in a smaller, muted font.
- **Same-language suppression**: when the receipt's item language equals the user's app language, nothing extra is shown (the original is already understood).
- **Opt-in toggle** in Settings → Preferences ("Translate scanned item names"), persisted via the existing settings/AsyncStorage flow, **default off** so the feature is invisible to the majority who don't need it.

## Capabilities

### New Capabilities
- `bill-item-translation`: a bundled, dictionary-based translation of scanned bill item names into the user's chosen language, shown as a secondary line under the original, suppressed when languages match, and gated behind an opt-in setting.

### Modified Capabilities
<!-- None. Phase A `localization` is unchanged; this is additive and the app-localization change is not yet archived, so no delta is created against it. -->

## Impact

- **New code**: `src/utils/billDictionary.ts` (the static dictionary data + a `translateItemName(name, targetLang)` lookup returning `{ text, sourceLang } | null`); unit tests under `__tests__/utils/`.
- **Modified code**: `src/screens/Spending/BillDetailScreen.tsx` (render the secondary translation line per item, behind the setting + same-language guard); `src/store/slices/settingsSlice.ts` (add a persisted `translateBillItems` boolean + updater); `src/screens/Settings/SettingsScreen.tsx` (an opt-in toggle row); `src/i18n/locales/*.json` (one new label key per language for the toggle).
- **No data-model or Firestore changes**: nothing new is stored on `Bill`/`BillItem`; translation is computed at render time. Source language is inferred from the dictionary match, not persisted.
- **No new dependencies**: pure local data + existing i18n.
- **No breaking changes**: default-off and additive; existing bill display is untouched when the toggle is off or no dictionary match exists.
- **Known limitation (by design)**: coverage is limited to dictionary entries (common groceries). Unknown items simply show no translation — acceptable for a non-primary feature; the dictionary can grow over time.
