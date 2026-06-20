# Price Comparison Roadmap

Deferred items for the fair cross-store price-comparison feature
(`store-price-comparison`). The MVP ships offline, keyword-based tiering and a
client-side comparison engine over existing bills.

## Deferred

- **Price-clustering tier detection** (spec §4.2, optional). Infer budget /
  standard / premium from the price distribution of the same normalised item,
  to catch tiers the keyword list misses. Needs enough same-item observations to
  be stable; risks mislabelling with sparse data. MVP uses keyword + user
  override only.
- **Curated NormalisedItem catalog.** A maintained product registry (with
  synonyms and default categories) instead of relying on `commodityOf`'s ~18
  commodity keys + exact-name fallback. Would widen comparison coverage beyond
  staples and merge more brand variants.
- **Cross-currency comparison.** MVP assumes CHF and excludes a non-CHF
  observation from a CHF group rather than converting. Adding FX conversion
  needs an online rate source and a base-currency setting.
- **Broader commodity / unit coverage.** More commodities, and smarter unit
  handling (e.g. pack→piece counts when a pack size is known, per-100 g
  normalisation).
- **Trend over quarters.** Show a staple's lowest-recorded price across several
  quarters (the MVP compares within a single quarter only).
- **Independent category filter.** MVP derives category from the selected item
  (item → category is deterministic), so category is shown as a label rather
  than an independent picker. A standalone category filter could be added if
  multi-category normalised items ever exist.
- **Tier editing at scan/review time.** The MVP persists the tier override on
  the saved bill (Bill detail screen). Editing tier in the pre-save
  `BillReviewModal` would need `AddBillInput` to carry `tier` through `addBill`.
