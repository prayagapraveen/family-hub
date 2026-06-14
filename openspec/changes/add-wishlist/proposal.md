## Why

Family wishes — places to go, gifts to get, meals someone's craving, weekend ideas — live in people's heads and scattered chats, so they're forgotten and re-litigated every planning conversation. A shared **Wishlist** lets anyone jot a wish in seconds and lets everyone see and react, so holiday/gift/meal planning becomes "filter the list and pick" instead of a discussion loop. It reuses the existing family/members/auth/real-time foundation; the new work is the wish record, categories, status, filtering, and lightweight voting.

## What Changes

- **Fast wish entry** (the core goal — add in ~10–15s): a short form with person, category, and the wish text; everything else optional. Category chips and emojis keep it visual.
- **Wish record**: whose wish (a family member, incl. login-less kids, or **Everyone/Family**), category, optional meal subcategory, the wish text, priority (low/med/high), optional date/timeframe, status, notes, and an optional link.
- **Categories** (predefined, emoji-tagged): 🌍 Vacation, 🎁 Gift, 🍳 Meals (→ Breakfast/Lunch/Dinner/Snacks), 🎉 Weekend, 🧩 General.
- **Shared & filterable**: everyone sees all wishes (no private entries in MVP); filter by person, category, and status; sort by priority, date added, or date needed.
- **Status tracking**: 🟡 New → 🔵 Planned → ✅ Completed / ❌ Dropped, changeable inline.
- **Lightweight voting**: family members can ❤️ a wish; the count helps pick top vacation/weekend options. (Spec marks this nice-to-have; it's cheap and high-value, so it's in MVP.)
- **Edit/own**: a member edits wishes they created; anyone can change status (it's a shared planning board).

## Capabilities

### New Capabilities
- `family-wishlist`: a shared, family-scoped wishlist — fast entry, emoji categories (+ meal subcategory), priority, status lifecycle, per-person/category/status filtering and sorting, and per-wish voting.

### Modified Capabilities
<!-- None as deltas: prior changes aren't synced into openspec/specs/; reuse of members/auth is described in design.md. -->

## Impact

- **New code**: `src/types/wish.ts`; `src/services/firebase/wishService.ts`; `src/store/slices/wishSlice.ts`; `src/screens/Wishlist/*` (list, add/edit); i18n keys in all five locales.
- **New Firestore collection**: `families/{familyId}/wishes` (covered by the existing family-member catch-all rule).
- **Reused, not rebuilt**: members + `resolveAttendee`/`ATTENDEE_ALL` (the person picker, incl. "Everyone" and login-less kids), `withAuthorship`/`withUpdate`, `confirmDestructive`, `ResponsiveContainer`, i18n, date-fns + `getDateFnsLocale`, real-time subscription pattern.
- **Placement (decision needed)**: the bottom bar already has **7 tabs**; an 8th is poor mobile UX. Recommended home is a **"Wishes" entry under the Family tab** (wishes are family-oriented). A dedicated tab is possible but pushes the bar to eight — flagged as the key open question.
- **Platform**: web-first; no new paid services. No breaking changes — new collection/fields only.
