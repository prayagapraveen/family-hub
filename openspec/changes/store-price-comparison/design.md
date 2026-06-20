## Context

The Spending tab persists bills as `Bill` docs (`families/{familyId}/bills`)
with embedded `BillItem[]` (`name`, `normalizedName`, `quantity`, `unit`,
`price`). Bills are already subscribed into Redux (`billSlice`, `selectBills`)
and the `InsightsScreen` already consumes them. Two pure utils already exist and
should be reused, not duplicated:

- `commodityOf(name)` (`itemCategory.ts`) — maps brand-fragmented staples
  (milk, oil, yogurt, …) to a stable commodity key; non-staples fall back to
  their own normalized name. This **is** the "NormalisedItem" the spec describes.
- `classifyItem(name)` (`itemCategory.ts`) — keyword category
  (greens/fruits/vegetables/pulses/dairy/oil/junk/otherFood/nonFood/unknown).

Constraints: offline only (no paid model/OCR — keyword rules), `react-native-web`
primitives, pure-util-then-UI architecture, 5-locale i18n with a key-parity test,
Firestore family-scoped data, no Cloud Functions.

## Goals / Non-Goals

**Goals**
- A pure, deterministic, unit-tested comparison engine that enforces the
  fair-comparison rule (same item + category + tier + quarter+year).
- Offline tier inference with an optional user override.
- A Compare screen in the Spending stack with filters and a lowest/highest
  summary, using strictly neutral wording.

**Non-Goals**
- Price prediction, recommendations, "best store" suggestions, loyalty
  optimisation (explicit non-goals in the requirements).
- A new Firestore collection or re-processing of stored receipts.
- Cross-currency comparison (all bills here are CHF; mixed currencies are split,
  see Risks).

## Decisions

### D1: Reuse `commodityOf` as the NormalisedItem; no new collection
The spec's `NormalisedItem` / `default_category` maps onto the existing
`commodityOf` key + `classifyItem`. Building one more abstraction (a persisted
NormalisedItem registry) would duplicate working logic and add write paths.
Comparison is computed client-side from `selectBills`, which is already in state.
- *Alternative considered*: a `normalisedItems` Firestore collection with a
  curated catalog. Rejected for MVP — heavier, and the keyword utils already
  give stable keys. Can be added later if comparison coverage needs a catalog.
- *Consequence*: only items that map to a known commodity, or that share an
  identical normalized name, group together. This is exactly the desired
  behaviour (Tomato ≠ Cherry Tomato), and staples — where comparison matters
  most — are well covered.

### D2: Tier = inferred (rule-based) with an optional persisted override
New pure util `productTier.ts`:
`inferTier(name) → { tier: ProductTier; confidence: 'high' | 'low' }`.
- **premium** keywords: `bio`, `organic`, `naturaplan`, `demeter`, `m-bio`,
  `migros bio`, `terrasuisse` (treated as premium for MVP), `premium`, `oecoplan`.
- **budget** keywords: `m-budget`, `budget`, `prix garantie`, `prix garan`,
  `prix g.`, `qualité & prix`/`qualite & prix` → standard (NOT budget — see note),
  `clever`, `daily`, `first price`, `ja!`.
- otherwise → **standard** with `confidence: 'low'`.
Effective tier = `item.tier ?? inferTier(item.name).tier`. The optional
`tier?: ProductTier | null` field on `BillItem` is additive and
backward-compatible (legacy items are `undefined` → use inferred).
- *Reconciling "unknown tier → exclude" with "default → standard"*: rule-based
  always yields a tier, so there is no hard `unknown` tier state. Instead,
  `confidence: 'low'` flags inferred-default items; the UI shows a "low
  confidence" marker and lets the user correct/override. True exclusion (the
  spec's Case 2) is applied to observations that can't be **fairly** compared at
  all — `unknown` category, or missing price/quantity (see D4). This keeps the
  feature usable out of the box while honouring the "don't mislead" intent.
- *Alternative considered*: price-clustering tier detection (spec §4.2,
  optional). Deferred — needs enough same-item observations to be stable and can
  mislabel; keyword + override is predictable and offline. Noted in roadmap.

### D3: Quarter bucketing
`quarterOf(isoDate) → { year, quarter }` where `quarter = floor((month-1)/3)+1`.
Group key = `${normalisedKey}|${category}|${tier}|${year}-Q${quarter}`.

### D4: Unit normalisation by dimension
`toCanonical(quantity, unit)` maps to a base unit per dimension:
mass `{g,kg}→kg`, volume `{ml,L}→L`, count `{pcs}→pcs`, `{pack}→pack`.
`pricePerUnit = price / canonicalQuantity`. Observations are only comparable
within the same dimension; cross-dimension (kg vs pcs) never compare. `pack` is
its own dimension (a pack's piece count is unknown, so it is not converted to
pcs). Observations with null/zero quantity or null price are dropped before
grouping (the spec's exclusion rule).

### D5: Comparison builder + output shape
`buildComparison(bills, filters) → ComparisonGroup`:
```
filters: { item: string; category: ItemCategory; tier: ProductTier; year: number; quarter: 1|2|3|4 }
ComparisonGroup: {
  rows: Array<{ store, date, quantity, unit, price, pricePerUnit, currency }>
  lowest: row | null
  highest: row | null
  unitDimension: 'kg'|'L'|'pcs'|'pack'
  sufficient: boolean   // rows.length >= 2
}
```
Plus `availableSelections(bills)` to populate filter dropdowns (only
item/tier/quarter combinations that have ≥1 eligible observation), so users never
pick an empty comparison. Rows sorted by `pricePerUnit` ascending; ties broken by
date. When a selection mixes units of different dimensions, the builder picks the
dominant dimension and reports the others as excluded (logged via the empty
state), rather than silently blending.

### D6: UI placement
Add `PriceComparison` to `SpendingStackParamList` and the Spending navigator;
entry point is a card/button on `InsightsScreen` ("Compare prices across
stores"). The screen: a filter bar (item, tier [default Standard], category,
quarter, year) → a comparison table (lowest row highlighted with a ✅/colour) →
a summary block ("Lowest recorded price: …" / "Highest recorded price: …").
Tier override editing lives in the existing `BillReviewModal` / `BillDetailScreen`
item rows (a 3-way Budget/Standard/Premium chip), writing back to the bill item.

### D7: Wording guard
All result copy comes from `priceComparison.*` i18n keys limited to "lowest
recorded price" / "highest recorded price" phrasing. No key may contain "best",
"recommend", or an imperative. A lightweight test asserts the en strings contain
neither "best store" nor "should buy".

## Risks / Trade-offs

- **Sparse data → few comparisons** → Most families won't have the same staple
  from 2+ stores in one quarter early on. Mitigation: `availableSelections`
  only offers selectable comparisons; otherwise show a clear "insufficient data"
  empty state (spec requirement) instead of a lonely single row.
- **Tier mislabelling by keywords** → Mitigation: `confidence: 'low'` marker +
  user override; conservative keyword list (Swiss store brands), default
  standard. Price-clustering deferred.
- **Commodity coverage gaps** → items outside the ~18 commodities only group by
  exact normalized name, so brand-different non-staples won't merge. Acceptable:
  comparison targets staples; gap is additive to extend later.
- **`pack` ambiguity** → a "6-pack" vs "1 pcs" can't be fairly per-unit'd.
  Mitigation: pack is its own dimension and not converted to pcs.
- **Mixed currencies** → split by currency in the group key would over-fragment;
  for MVP assume CHF (all current data) and, if a non-CHF observation appears,
  exclude it from a CHF group rather than convert. Noted as open question.

## Migration Plan

- Additive only: new `tier?` field defaults to `undefined`; existing bills and
  insights are unaffected. No Firestore rule change, no data backfill.
- Ship the pure utils + tests first, then the screen, then the override editor.
- Rollback = remove the nav entry/screen; the optional field can stay (ignored).

## Open Questions

- Cross-currency: convert (needs FX rates, online) or exclude non-matching
  currency? MVP excludes; revisit if multi-currency families appear.
- Should the user override persist per bill item (current plan) or per
  normalised-item+store at family level (less editing, but a new doc)? MVP =
  per-item override on the bill.
- Is "Terrasuisse" premium or standard? Treated as premium for MVP; easy to
  re-map in the keyword list.
