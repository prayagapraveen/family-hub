## Context

Family Hub stores all shared data under `families/{familyId}` and enforces access with a family-scoped Firestore rule (`match /families/{familyId}/{collection}/{docId}` → members read/write). The app already has a proven pattern for "quick-pick chips with auto-promotion from usage": `titlePresetsService` + `titleUsageService`, backed by `titlePresetsSlice`, reading/writing `families/{familyId}/titlePresets` and `titleUsage` with case/whitespace-insensitive ids. Navigation uses a bottom tab bar (mobile) that swaps to a side rail at ≥768px; tabs are defined in `MainTabNavigator` (Calendar / Family / Settings), each backed by its own stack navigator.

This change adds a Shopping tab and three family-scoped collections, deliberately reusing those patterns rather than inventing new ones. It combines the unbuilt `shopping-list` draft from `add-reminders-todos-shopping-goals` (family-wide model, check-off, sort, auto-archive, item presets) with the new requirements (customizable shop labels, structured quantity+unit, optional need-by date).

## Goals / Non-Goals

**Goals:**
- A fast, family-wide shopping list where the only required field to add an item is the title.
- Organize the list **by store** via a customizable, family-editable set of shop labels shown as filter chips.
- Structured quantity (number + unit from a small set) so amounts are consistent, not free-text guesses.
- Reuse the existing preset/usage and family-scoped service patterns to minimize new surface area and risk.

**Non-Goals:**
- Reminders, todos, and goals (stay in the separate bundled change).
- Notifications/reminders for shopping items.
- Per-item assignment to a specific member, barcode/voice entry, price tracking, or cross-family shop sharing.
- A server-side archive sweep in v1 (see Decisions — client-side lazy archive first).

## Decisions

### Data model — three family-scoped collections
- `families/{familyId}/shoppingItems/{id}` — the items (see `shopping-list` spec for fields).
- `families/{familyId}/shops/{id}` — shop labels (`name`, `order`).
- `families/{familyId}/shoppingPresets/{id}` + `families/{familyId}/shoppingUsage/{normalizedId}` — presets and usage, mirroring the title-presets pair exactly.

**Why:** consistent with every other shared collection; the existing family-scoped rule already grants members read/write, so **no new Firestore rule is required** — only (potentially) a composite index for the list query. Alternative considered: a single `lists` collection with a `type` discriminator (as the bundled draft leaned toward) — rejected as over-general for a focused feature and harder to index/query cleanly.

### Quantity = number + enum unit
Store `quantity: number` and `unit: 'pcs'|'kg'|'g'|'L'|'ml'|'pack'` as separate fields. The UI is a number input plus a compact unit selector defaulting to `pcs`; both are optional.
**Why over free-text (the old draft's "2 dozen" string):** structured units render consistently, can be grouped/summed later, and keep entry tap-light. Alternative (number + free-text unit) rejected to avoid "kg" vs "Kg" vs "kgs" fragmentation; the curated set covers the family-shopping common cases.

### Shop labels reuse the preset mental model, but are first-class docs
Shops are their own editable collection (not auto-promoted), seeded with COOP / IKEA / Migros / Other on first open. Items reference a shop by `shopId` (optional). Deleting a shop clears `shopId` on its items rather than cascading deletes.
**Why:** shop names are deliberate, low-cardinality, and shared, so they deserve explicit management (add/rename/remove) rather than usage-based promotion. Clearing `shopId` on delete preserves the items — losing the list because a store was renamed/removed would be the worst failure mode.

### Seeding defaults — lazy, idempotent, client-side
On Shopping tab open, if a `shops` query returns empty, write the four defaults in a batch guarded so it runs at most once (check-then-write; a `meta` flag or simply "only seed when count is 0"). 
**Why:** no Cloud Function needed for v1. Risk of a double-seed race between two members opening simultaneously is low and self-healing (dedupe by name on read); acceptable for v1.

### Auto-archive — client-side lazy sweep in v1
When the list loads, mark any `purchased` item with `purchasedAt` older than 14 days as `archivedAt = now`. 
**Why:** avoids standing up a scheduled Cloud Function for a cosmetic cleanup. Trade-off: archiving only happens when someone opens the tab — fine, because the only effect is list tidiness. A server-side sweep can replace it later without a data change.

### UI — one screen, inline add/edit
`ShoppingScreen` renders: a horizontal shop-filter chip row (All + shops + "＋ manage"), a FlatList grouped unpurchased-then-purchased, and a compact add row / bottom-sheet for new items (title required; quantity+unit, shop, need-by, notes optional). Editing reuses the same compact form. Wrap with `ResponsiveContainer`; use RN primitives and `useBreakpoint()` per project standards.
**Why:** matches the "easily editable, not too many fields" requirement and the app's existing quick-add ergonomics.

### State & services
New slices `shoppingSlice` and `shopsSlice` with realtime `onSnapshot` subscriptions (like `familySlice`/`eventSlice`). New services `shoppingService`, `shopsService`, `shoppingPresetsService`, `shoppingUsageService` (the last two can be near-copies of the title equivalents). Subscriptions start when a `familyId` is known (wire into `AppInitializer` alongside the existing family/event subscriptions).

## Risks / Trade-offs

- **Double-seeded default shops** (two members open simultaneously) → idempotent guard + dedupe-by-name on read; worst case a duplicate chip that a member can delete.
- **Client-side archive never runs if no one opens the tab** → acceptable (only affects tidiness); document a later server sweep as the upgrade path.
- **Composite index needed for `archivedAt == null` + ordering** → add to `firestore.indexes.json` and deploy via `npm run deploy:rules`; the query is designed to be index-friendly (filter on `archivedAt`, sort client-side on the small result set to avoid multi-field index churn if preferred).
- **Promotion threshold differs from title presets (3) vs old shopping draft (5)** → chose 3 for consistency with the existing title-preset behavior the user already knows; easy to tune.
- **Scope creep toward the bundled reminders/todos/goals** → explicitly out of scope; this change only touches shopping and the tab bar.

## Migration Plan

- Purely additive: new collections, new tab, new code. No existing data is read or rewritten.
- Deploy order: ship code → first family open lazily seeds shops. Firestore rules need no change (covered by the existing family `{collection}/{docId}` rule); deploy any new index with `npm run deploy:rules`.
- Rollback: remove the Shopping tab registration; the orphaned collections are harmless and can be deleted later.

## Open Questions

- Should "manage shops" live inline on the Shopping tab (a sheet) or as a Settings sub-screen? (Leaning inline for discoverability; Settings entry optional.)
- Unit set final list — is `pack` enough, or do families want `box` / `bottle` too? Start with the six listed; expand if requested.
- Keep the 14-day archive window, or make it a setting? Start fixed.
