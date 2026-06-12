## Why

The app can already read a receipt to *plan* the next shop (`shopping-list-from-bills`). But once you've actually paid, that same receipt is a record of **what your family spends and buys** — and today that information is thrown away. Families have no easy view of "how much did we spend this month", "what do we buy over and over", "is this milk getting more expensive", or "that was an unusually big shop". Capturing paid bills and surfacing simple spending insights turns receipts the family already has into a useful, private money/habits view.

This is **Phase 1** of a larger Spending vision. It deliberately covers only what is computable with **pure logic over stored bills — no AI, no backend, no cost**. Food-category breakdowns (veg/fruit/protein) and nutrition estimates are **later phases** and are explicitly out of scope here.

## What Changes

- **New "Spending" section** (its own tab beside Calendar / Shopping / Family / Settings).
- **Scan a paid bill** there: reuse the existing on-device OCR/parser, **extended to also capture the price per line and the bill total** (the shopping-list import ignores prices; bills need them).
- A **review-and-save** step (like the receipt import, now showing price) saves a **structured bill**: store, date, total, and line items `{name, quantity, unit, price}`. The **image is never stored** — only the extracted data.
- A **Bills list** (most recent first) and a **bill detail** view.
- **Spending insights**, all computed client-side from stored bills:
  - **Weekly / monthly spend** totals and a simple trend.
  - **Top 5 costs** — the items you spend the most on (cumulative).
  - **Top 5 repeated items** — what you buy most often.
  - **Price tracking** — for a given item, its recent prices per store (▲▼ vs last time).
  - **"This bill is unusually high"** — flag a bill whose total is well above your rolling average for that store.

Out of scope for Phase 1: food categorization (veg/fruit/etc.), nutrition/macro breakdown, manual bill entry, editing historical bills beyond delete, multi-currency normalization, and any paid-tier gating (no billing exists yet — though this section is the natural candidate for one later).

## Capabilities

### New Capabilities
- `bills`: capture (scan → review → save), store (`families/{familyId}/bills`), list, view, and delete structured paid bills with priced line items.
- `spending-insights`: pure, client-side analytics over stored bills — weekly/monthly spend, top-5 costs, top-5 repeated items, per-item price history, and an unusually-high-bill flag.

### Modified Capabilities
<!-- No baseline specs in openspec/specs/ yet. This extends the receipt parser from `shopping-list-from-bills` (to also emit price + total) additively — the shopping-list import is unaffected. -->

## Impact

- **Builds on `shopping-list-from-bills`**: extends `receiptParse`/`receiptOcrService` so `ExtractedItem` gains an optional `price` and `ExtractedReceipt` gains an optional `total`. Additive — the shopping-list import keeps ignoring price.
- **New data**: `families/{familyId}/bills/{billId}` documents (store/`shopId`, `storeName`, `purchasedAt`, `total`, `currency`, embedded `items[]`, `addedBy`, timestamps). Embedded item array (a receipt is well under Firestore's 1 MB doc limit). Covered by the existing family-scoped `{collection}/{docId}` rule — **no rules change**. A composite index may be needed for the bills-by-date query.
- **Client code**: new `src/types/bill.ts`; `src/services/firebase/billService.ts` (subscribe/add/delete); `src/store/slices/billSlice.ts`; pure `src/utils/spendingInsights.ts` (all analytics, unit-tested); a `BillsScreen` + `BillDetailScreen` + an `InsightsScreen` (or tabs within the section); a new `SpendingTab` + `SpendingStackNavigator`. Reuses the receipt OCR/parser, shop labels, and `MemberAvatar`.
- **No cost / no backend / private**: everything is pure computation over Firestore data in the browser; the bill *image* is never persisted.
- **No breaking changes**: existing Calendar, Shopping, Family, Settings are untouched; the section is additive. Adding a 5th tab is at the practical limit of a mobile bottom bar — acceptable, and the side rail (desktop) has room.
