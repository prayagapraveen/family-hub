## Why

Family Hub today only tracks **appointments** — there is no shared place for the running list of things the family needs to buy. Items get scattered across notes apps, texts, and memory, so the family arrives at the store and forgets half of it, or two people buy the same thing. A shared, always-current shopping list that anyone in the family can add to and tick off at the store closes that gap. It also organizes the list the way families actually shop: **by store** (COOP, IKEA, Migros…), not by abstract category.

## What Changes

- **New Shopping tab** beside Calendar / Family / Settings, showing the family's shared shopping list.
- **Add an item in seconds**: the only required field is the item **title**. Everything else is optional and the form stays small.
- **Structured quantity**: an optional **amount + unit**, where unit is chosen from a small curated set (`pcs`, `kg`, `g`, `L`, `ml`, `pack`). Defaults to nothing/`pcs` so the common case is just a title.
- **Optional "need it by" date**: never mandatory — for the occasional time-sensitive item (e.g. a birthday card before Saturday).
- **Customizable shop labels**: a per-family list of **shop names** (seeded with COOP, IKEA, Migros, Other) shown as filter chips across the top of the screen. Families can **add, rename, and remove** shops. Each item can optionally be tagged to one shop; the chips filter the list to that shop.
- **Check off purchased items**: anyone can tick an item; purchased items sink below the unpurchased ones and are auto-archived after they've been bought a while, keeping the list clean.
- **Auto-promoted item presets** *(carried over from the prior draft)*: a free-text item title used repeatedly auto-promotes to a quick-pick chip, so recurring items (Milk, Bread) become one tap.
- **Family-wide and live**: items live under the family, so every member sees the same list update in real time. Each item records who added it.

This change **combines and supersedes** the unbuilt `shopping-list` spec inside the bundled `add-reminders-todos-shopping-goals` change: it keeps that draft's family-wide model, check-off, sort order, auto-archive, and item presets, and adds customizable shop labels, structured quantity+unit, and an optional need-by date. The reminders / todos / goals parts of that bundle are untouched and out of scope here.

## Capabilities

### New Capabilities
- `shopping-list`: family-wide shared shopping list — items with title, optional quantity+unit, optional shop tag, optional need-by date, check-off (purchased) state, attribution, and auto-archive.
- `shop-labels`: per-family customizable list of shop names, surfaced as filter chips and used to tag/group items.
- `shopping-presets`: auto-promotion of frequently-added item titles into quick-pick chips for fast entry.

### Modified Capabilities
<!-- No baseline specs exist in openspec/specs/ yet; the navigation change is described in Impact rather than as a spec-level requirement change. -->

## Impact

- **Code**:
  - New screen `src/screens/Shopping/ShoppingScreen.tsx` (list + inline add/edit) and a shop-management surface (inline manage-shops sheet or Settings entry).
  - New Redux slices `src/store/slices/shoppingSlice.ts` and `src/store/slices/shopsSlice.ts`.
  - New Firebase services `src/services/firebase/shoppingService.ts`, `shopsService.ts`, and `shoppingPresetsService.ts` (mirroring the existing `titlePresets`/`titleUsage` pattern).
  - New types `src/types/shopping.ts` (`ShoppingItem`, `Shop`, `QuantityUnit`).
  - New tab wired into `src/navigation/MainTabNavigator.tsx` + a `ShoppingStackNavigator`, with route types added to `src/navigation/types.ts`.
- **Firestore**: new family-scoped subcollections `families/{familyId}/shoppingItems`, `families/{familyId}/shops`, and per-family `families/{familyId}/shoppingPresets` + `shoppingUsage`. New rules entries (covered by the existing family-scoped `{collection}/{docId}` rule, which already allows members read/write). New composite index(es) if needed for the sort/filter query.
- **No breaking changes**: existing Calendar, Family, Settings, events, members, and presets are untouched. The new tab is additive.
- **Out of scope**: reminders/todos/goals (remain in the separate bundled change), shopping notifications/reminders, barcode scanning, voice entry, per-item assignment to a specific member, and cross-family shop sharing.
