## 1. Dictionary + lookup helper

- [x] 1.1 Create `src/utils/billDictionary.ts` with a static array of canonical grocery entries, each carrying the word in `en/de/fr/it/es` (seed ~30–50 common staples: milk, bread, eggs, butter, cheese, water, coffee, sugar, salt, rice, pasta, chicken, apples, bananas, etc.)
- [x] 1.2 Build a module-load reverse index `normalizedForm → { entryIndex, lang }`, reusing the same normalization as `normalizedName` (lowercase + trim + collapse internal whitespace); export the normalizer if not already shared
- [x] 1.3 Export `translateItemName(name, targetLang): { text, sourceLang } | null` implementing the gates: no match → null; matched lang === targetLang → null; no `entry[targetLang]` form → null; else return the target-language display form + `sourceLang`
- [x] 1.4 Add `__tests__/utils/billDictionary.test.ts` covering: known cross-language match (Milch→Milk), same-language suppression (Milch + de → null), unknown item → null, case/whitespace-insensitive match, missing-target-form → null

## 2. Opt-in setting

- [x] 2.1 Add `translateBillItems: boolean` to `SettingsState` (default `false`) in `settingsSlice.ts`; persist it in the `SETTINGS_KEY` blob and read it back in `loadPreferences.fulfilled`
- [x] 2.2 Add an `updateTranslateBillItems` thunk (persist + return) and its `extraReducers` case, mirroring the existing preference updaters
- [x] 2.3 Add a localized toggle row "Translate scanned item names" to Settings → Preferences in `SettingsScreen.tsx`, wired to the new flag/thunk
- [x] 2.4 Add the toggle label key to all five locale files (`en/de/fr/it/es`) and keep key parity green

## 3. Bill detail rendering

- [x] 3.1 In `BillDetailScreen.tsx`, read the `translateBillItems` flag and the active language (`i18n.language`); when the flag is off, render exactly as today
- [x] 3.2 For each item, when the flag is on AND the line has both a price and a quantity, call `translateItemName(item.name, lang)` and, if non-null, render the translation as a secondary `Text` beneath the original in a smaller muted style (e.g. `caption` / `textSecondary`); never replace the original name. Lines missing money/qty are treated as non-items and never translated.
- [x] 3.3 Verify the lines re-render on language switch and disappear when the new language matches the item's source language (component reads `i18n.language`, so it re-renders on switch)
- [x] 3.4 Apply the same translation line to the Insights top-cost / most-bought item rows (`InsightsScreen.tsx`), behind the same flag + same-language guard

## 4. Verification

- [x] 4.1 `npm test` (incl. new dictionary tests + locale parity) green; `npm run type-check` at the existing baseline (no new errors)
- [ ] 4.2 Manual: enable the setting, open a German receipt as an English user → translations appear under items; switch app language to German → translations disappear for German items; disable the setting → no translation lines anywhere
