## Why

The Spending tab already stores every scanned bill with priced line items, but
it can only tell a family how much they *spent* — never whether a staple was
cheaper at another store. The raw data to answer "where has milk been cheapest
this quarter?" is already there; it just isn't surfaced. The risk in surfacing
it naively is misleading comparisons (organic vs budget milk, a 1 kg bag vs a
500 g bag, this quarter vs last). This change adds a **fair** cross-store price
comparison: same product, same category, same quality tier, same quarter — so
the insight is trustworthy rather than apples-to-oranges.

## What Changes

- Add a **tier** concept (`budget` / `standard` / `premium`) to bill items,
  inferred offline from the item name (e.g. Coop *Prix Garantie* / Migros
  *M-Budget* → budget; *Bio* / *Naturaplan* / *Demeter* → premium; otherwise
  standard), with an optional user override persisted on the line item.
- Add a pure **price-comparison engine** that, for a chosen normalised item +
  category + tier + quarter, normalises each observation to a price-per-base-unit
  (g→kg, ml→L) and reports every store's recorded price plus the **lowest** and
  **highest recorded** price-per-unit.
- Add a **Compare** screen to the Spending stack with filters (item, tier,
  category, quarter, year; **tier defaults to Standard**), a comparison table,
  and a lowest/highest summary. The lowest row is highlighted.
- Reuse the existing normalisation (`commodityOf`), categorisation
  (`classifyItem`), and bill data already in Redux — **no new Firestore
  collection** and no receipt re-processing.
- Enforce data-integrity rules: items of unknown category, missing
  price/quantity, or incompatible units are **excluded**; mixed tiers are split,
  never blended; different product variants (Tomato vs Cherry Tomato) are not
  compared.
- Strict wording: only "Lowest recorded price" / "Highest recorded price".
  **No** "best store", recommendations, or "you should buy from…".

## Capabilities

### New Capabilities
- `price-comparison`: Fair cross-store comparison of equivalent bill items —
  tier inference + override, unit normalisation, quarter/category/tier filtering,
  lowest/highest-recorded-price reporting, and the Compare UI.

### Modified Capabilities
<!-- None. No main specs are synced yet (openspec/specs/ is empty); the existing
     spending/receipt behavior is unchanged. The optional `tier` field added to
     BillItem is additive and backward-compatible. -->

## Impact

- **Types**: `src/types/bill.ts` — add optional `tier?: ProductTier | null` to
  `BillItem`; new `ProductTier` type.
- **New pure utils**: `src/utils/productTier.ts` (tier inference),
  `src/utils/priceComparison.ts` (unit normalisation, quarter bucketing,
  comparison builder). Unit-tested.
- **Reused utils**: `commodityOf` / `classifyItem` (`itemCategory.ts`),
  `normalizeTitle` (`defaultEmojis.ts`).
- **Navigation**: add `PriceComparison` to `SpendingStackParamList` + the
  Spending navigator; entry point from `InsightsScreen`.
- **New screen**: `src/screens/Spending/PriceComparisonScreen.tsx`.
- **Bill edit**: a tier picker in `BillReviewModal` / `BillDetailScreen` to set
  the optional override (writes back to the bill item).
- **i18n**: new `priceComparison.*` + `productTier.*` keys across en/de/fr/it/es
  (key-parity test must stay green).
- **No** new dependencies, no Firestore rule changes, no server/Cloud Functions.
