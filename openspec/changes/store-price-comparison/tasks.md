## 1. Types & tier inference

- [x] 1.1 `src/types/bill.ts`: add `ProductTier = 'budget' | 'standard' | 'premium'` and an optional `tier?: ProductTier | null` field on `BillItem` (additive, backward-compatible)
- [x] 1.2 `src/utils/productTier.ts`: `inferTier(name) → { tier: ProductTier; confidence: 'high' | 'low' }` with curated EN + DE/Swiss budget/premium keyword sets (M-Budget/Prix Garantie → budget; Bio/Naturaplan/Demeter/Oecoplan → premium; else standard/low); `effectiveTier(item)` = `item.tier ?? inferTier(item.name).tier`
- [x] 1.3 Unit test `productTier`: premium/budget keyword hits (high confidence), default standard (low confidence), override precedence, case/whitespace-insensitivity

## 2. Comparison engine (pure util)

- [x] 2.1 `src/utils/priceComparison.ts`: `quarterOf(iso) → { year, quarter }`; `toCanonical(quantity, unit) → { quantity, unit, dimension }` (g→kg, ml→L; pcs and pack each own dimension); `pricePerUnit` helper
- [x] 2.2 `priceComparison.ts`: `buildComparison(bills, filters)` → grouped rows (store, date, quantity, unit, price, pricePerUnit, currency) filtered by normalised item (`commodityOf`) + category (`classifyItem`) + effective tier + quarter+year; compute `lowest`/`highest`/`unitDimension`/`sufficient` (≥2 rows); exclude null-price/zero-qty/`unknown`-category; never blend tiers or unit dimensions
- [x] 2.3 `priceComparison.ts`: `availableSelections(bills)` → distinct {item, category, tier, year, quarter} combos that have ≥1 eligible observation, for populating filters
- [x] 2.4 Unit test `priceComparison`: g/kg + ml/L normalisation; price_per_unit correctness; tier split (mixed tiers not blended); variant not compared (Tomato vs Cherry Tomato); different quarter/category not compared; cross-dimension (kg vs pcs) excluded; missing price/qty and `unknown` category excluded; lowest/highest selection; single-observation → `sufficient: false`

## 3. Navigation & screen

- [x] 3.1 Add `PriceComparison: undefined` to `SpendingStackParamList` (`navigation/types.ts`) and register the screen in the Spending navigator
- [x] 3.2 `src/screens/Spending/PriceComparisonScreen.tsx`: filter bar (item, tier [default `standard`], category, quarter, year) driven by `availableSelections`; comparison table (store, date, qty/unit, price, price/unit) with the lowest row highlighted; summary block using only "Lowest recorded price" / "Highest recorded price"; "insufficient data to compare" empty state; wrap in `ResponsiveContainer`; use RN primitives
- [x] 3.3 Add an entry point on `InsightsScreen` ("Compare prices across stores") that navigates to `PriceComparison`

## 4. Tier override editing

- [x] 4.1 Add a 3-way Budget/Standard/Premium tier chip to bill item rows in `BillDetailScreen` (the persistent path) that sets `item.tier`; show the inferred tier as the default selection with a low-confidence hint. NOTE: pre-save editing in `BillReviewModal` deferred (would need `AddBillInput` to carry `tier`) — see roadmap; the saved-bill detail screen delivers user correction.
- [x] 4.2 Persist the override: write the updated `tier` back to the bill item via a new `billService.updateBillItems` + `updateBillItems` thunk; no Firestore rule change needed (items embedded in the bill doc, covered by the family rule)

## 5. Localization

- [x] 5.1 Add `priceComparison.*` and `productTier.*` keys to `en.json` (filters, table headers, tier labels, lowest/highest summary, low-confidence hint, empty state) — wording limited to "lowest/highest recorded price", no "best"/"recommend"/imperative; translate `de/fr/it/es`
- [x] 5.2 Run the locale key-parity test green

## 6. Tests, docs & verification

- [x] 6.1 `npm test` (incl. new util tests + locale parity) and `npm run type-check` at the existing baseline
- [x] 6.2 Add a guard test asserting en `priceComparison.*` strings contain no "best store" / "should buy" / recommendation wording
- [x] 6.3 `docs/price-comparison-roadmap.md`: deferred — price-clustering tier detection, a curated NormalisedItem catalog, cross-currency conversion, broader commodity coverage
- [ ] 6.4 Manual: scan/enter the same staple (e.g. milk) from two stores in one quarter → comparison shows both with correct price/unit and highlights the lowest; mixed tiers split; unknown/missing excluded; default tier is Standard; empty state when <2 observations
