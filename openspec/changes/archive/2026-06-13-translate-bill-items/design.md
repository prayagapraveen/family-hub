## Context

Phase A (`app-localization`) made the app UI translatable into `en/de/fr/it/es` with a persisted, user-selectable language (`i18n.language`, mirrored in `settings.language`). Scanned bills, however, store item names verbatim from the receipt (`BillItem.name` plus a case/whitespace-insensitive `normalizedName`), so a user reading the app in one language still sees receipt items in the receipt's language.

This change adds an optional, dictionary-backed translation of those item names. It must be cheap (no network/ML), opt-in (most users don't need it), and unobtrusive (original stays primary). The receipt image and any source-language metadata are **not** stored — translation is a pure render-time concern.

## Goals / Non-Goals

**Goals:**
- Show a translation of a scanned item name in the user's chosen language, beneath the original, in a smaller muted font — on the Bill detail screen.
- Translate only when (a) the feature is enabled, (b) the item is found in the bundled dictionary, and (c) the item's source language differs from the user's language.
- Keep it fully offline and dependency-free; degrade silently for unknown items.
- Make it opt-in and default-off so non-users never see it.

**Non-Goals:**
- Translating arbitrary/unknown item text, store names, notes, or any free text (dictionary-only).
- Machine translation, LLMs, or any network call.
- Persisting a detected bill language or any new Firestore/`Bill` field.
- Re-translating historical data or editing stored names (display-only overlay).
- Translating item names inside the Bill-review modal or shopping list (the translation surfaces on Bill detail and the Insights top-item lists only).

## Decisions

### D1 — Dictionary shape: canonical entries with per-language forms
A single static array of canonical grocery entries, each holding the word in every supported language, e.g. `{ de: 'milch', fr: 'lait', it: 'latte', es: 'leche', en: 'milk' }`. At module load we build a **reverse index**: `normalizedForm → { entryIndex, lang }`. Lookup normalizes the scanned name (same normalization as `normalizedName`) and hits the index in O(1).
- *Why:* one entry expresses all directions (de→en, fr→de, …) without N² tables; adding a word is a single line.
- *Alternative considered:* per-pair phrase tables (`de_en.json`) — rejected as redundant and hard to keep consistent across five languages.

### D2 — Source language inferred from the match, not stored
The reverse index tells us which language a scanned token matched (`lang`). That is treated as the item's source language. The "don't show when languages match" rule is then simply `matchedLang !== userLang`.
- *Why:* avoids any new persisted field or scan-time language detection; works retroactively on existing bills.
- *Trade-off:* a word identical across languages (e.g. a brand, or `pizza`) may match an arbitrary language; mitigated by only storing entries where a translation is actually useful and by the same-language guard collapsing most no-op cases.

### D3 — `translateItemName(name, targetLang)` helper
Pure function in `src/utils/billDictionary.ts` returning `{ text, sourceLang } | null`:
1. normalize `name`; 2. look up the reverse index; 3. if no hit → `null`; 4. if `entry.lang === targetLang` → `null` (same language); 5. if `entry[targetLang]` missing → `null`; 6. else return the target form (display-cased) + `sourceLang`.
- *Why:* all the gating logic lives in one tested unit; the screen just renders `result?.text`.

### D4 — Opt-in setting, default off, reuse existing settings flow
Add `translateBillItems: boolean` to `SettingsState` (default `false`), an `updateTranslateBillItems` thunk persisting through the existing `SETTINGS_KEY` AsyncStorage blob, and a toggle row in Settings → Preferences. BillDetail reads the flag; when off, no lookup runs.
- *Why:* matches every other preference; keeps the feature invisible and zero-cost for the majority.
- *Alternative considered:* always-on (no toggle) — rejected; the user explicitly framed this as a subset-only feature, and a toggle also doubles as the kill-switch if a dictionary entry is wrong.

### D5 — Render: secondary line under the original
In `BillDetailScreen`, each item keeps its original `name` as the primary label; when a translation is returned, render a second `Text` below it using a smaller/muted style (e.g. `caption` in `textSecondary`). The user's language is `i18n.language`, so the component already re-renders on language switch (it uses `useTranslation`).

## Risks / Trade-offs

- **Low coverage** → By design: unknown items show nothing. Ship a focused seed list (common groceries) and grow it; document that it is best-effort.
- **Wrong/ambiguous match** (cross-language homographs) → Same-language guard hides the most common no-ops; keep the dictionary curated; the opt-in toggle lets a user turn it off entirely.
- **Casing/diacritics in matching** → Normalize consistently (lowercase + trim + collapse whitespace) for the index keys; store display forms separately so the shown translation is properly cased.
- **Scope creep into Insights** → Explicitly deferred; the helper is reusable later without rework.

## Migration Plan

Additive and default-off; no migration. Deploy is a normal web build. Rollback = revert the change or leave the toggle off (it ships off). No data is written, so nothing to clean up.

## Open Questions

- Initial dictionary breadth — start with ~30–50 common grocery staples across the five languages; expand based on real receipts. (Not a blocker; the structure supports incremental growth.)
- Whether to surface the same overlay in Insights' top-items lists later — out of scope here, revisit after real-world use.
