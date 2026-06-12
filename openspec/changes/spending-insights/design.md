## Context

`shopping-list-from-bills` added on-device receipt OCR (`receiptOcrService`) + a pure parser (`receiptParse`) that feeds the shopping list and **discards prices**. This change reuses that scanning pipeline to *record paid bills* and surface spending insights. The app is client-only (React Native Web + Firebase); the family-scoped data model and shop labels from `add-shopping-list` are reused.

Phase 1 is scoped to what is computable with **pure functions over stored bills** — no AI, no backend, no cost. Categorization and nutrition are deferred to later phases.

## Goals / Non-Goals

**Goals:**
- Record paid bills (store, date, total, priced items) from a scan — **data only, never the image**.
- A new Spending section: a Bills list + bill detail + an Insights view.
- Free, private, client-side insights: weekly/monthly spend, top-5 costs, top-5 repeated, per-item price history, unusually-high flag.
- Reuse the OCR/parser, shop labels, and family-scoped patterns already in place.

**Non-Goals:**
- Food categorization (veg/fruit/protein) and nutrition/macro breakdown (later phases).
- Any AI/backend/paid model, multi-currency conversion, OCR accuracy work beyond capturing price/total.
- Paid-tier gating (no billing exists; flagged as the natural future home for one).

## Decisions

### Data model — one document per bill, items embedded
`families/{familyId}/bills/{billId}` holds the bill plus an **embedded `items[]`** array (each `{name, normalizedName, quantity, unit, price}`). A receipt is far under Firestore's 1 MB doc limit, and insights need the whole bill anyway, so embedding beats a subcollection (one read, no fan-out). `normalizedName` (via the existing `normalizeTitle`) is stored so repetition/price grouping is a cheap equality, not re-normalization on every render.
**Why no image:** privacy and storage — the extracted data is all the insights need.

### Parser extension is additive
`receiptParse` already strips trailing prices; extend it to **return** the stripped price as `item.price` and to detect the **bill total** (a line whose keyword is total/summe/betrag with a trailing amount). `ExtractedItem` gains optional `price`; `ExtractedReceipt` gains optional `total`. The shopping-list import simply ignores the new fields — no change there. This keeps one parser, one set of heuristics to tune.

### Insights are pure functions over the bills array
`src/utils/spendingInsights.ts` takes `Bill[]` and returns the computed views — `spendByMonth`, `spendByWeek`, `topCosts(n)`, `topRepeated(n)`, `priceHistory(normalizedName)`, `flagHighBills(factor)`. All pure and unit-tested; the screen just renders. The family's bill volume is small (tens–hundreds), so client-side aggregation over the live `billSlice` array is ample — no server aggregation, no extra indexes beyond the bills-by-date subscription.
**Anomaly rule:** flag a bill if its total exceeds `factor × mean(total)` for the same store over prior bills, requiring a minimum count (e.g. ≥ 3 prior bills) so a sparse store isn't falsely flagged. `factor` and the min-count are constants. Mean+factor is chosen over stddev for explainability ("above your usual COOP shop"); easy to swap later.

### Navigation — a 5th "Spending" tab
Add `SpendingTab` + `SpendingStackNavigator` (Bills list → Bill detail; Insights). Five tabs is the practical max for the mobile bottom bar but fits; the desktop side rail has room. Reuses the existing tab/stack patterns.

### Scan-to-bill reuses the receipt review pattern
The Spending "Scan a paid bill" flow reuses `receiptOcrService.recognize`, then a bill-review surface (store + date + total + priced, editable rows) — distinct from the shopping import because it captures price/total and writes a `bill`, not shopping items. Store matching reuses the shop-label match/create logic.

## Risks / Trade-offs

- **Price/total OCR accuracy** (misread amounts) → the review screen makes total and per-item price **editable** before save; insights are only as good as the confirmed data, which is acceptable for a personal-finance overview.
- **Item grouping across stores/languages** (same product, different receipt text) → `normalizedName` groups exact normalized matches only; near-duplicates ("Milk" vs "Vollmilch") won't merge in Phase 1. Acceptable; fuzzy/again-categorization is a later phase.
- **Anomaly false positives/negatives** → conservative min-history + an explainable factor; tune constants on real data.
- **5-tab crowding on small screens** → acceptable within bottom-bar limits; revisit if a 6th section ever lands (could nest Spending under Shopping).
- **Scope creep toward categories/nutrition** → explicitly Phase 2/3; Phase 1 stores the priced items that those phases will later classify, so no rework.

## Migration Plan

- Additive: new collection, new tab, new code. Reuses existing OCR/parser (extended additively) and shop labels. **No Firestore rules change** (family `{collection}/{docId}` rule covers `bills`); add a bills-by-date composite index if the query needs it (`firestore.indexes.json`, deploy via `npm run deploy:rules`).
- Rollback: hide the Spending tab; orphaned `bills` docs are harmless.

## Open Questions

- Manual bill entry (no scan) in Phase 1, or scan-only? (Leaning: scan-only first; manual entry is a small later add.)
- Insights layout: a single scrollable Insights screen, or sub-tabs (Spend / Items / Prices)? (Leaning: one scrollable screen of cards for Phase 1.)
- Anomaly `factor` default (e.g. 1.5× vs 2× the store mean) and min prior-bill count — tune on real family data.
