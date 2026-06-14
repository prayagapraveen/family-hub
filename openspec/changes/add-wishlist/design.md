## Context

Family Hub (Expo Web, react-native-web, Firebase, Redux, TS strict) stores family-scoped data under `families/{familyId}/…` with real-time `onSnapshot` and a catch-all member-only `firestore.rule`. Members can be account-holders or login-less; `resolveAttendee` already maps a member id (or the `ATTENDEE_ALL` / `ATTENDEE_SELF` sentinels) to a display name/color/emoji. Authorship helpers stamp `createdBy`/`updatedBy`. The bottom tab bar already holds 7 tabs.

A wishlist is a classic shared-list feature, very close in shape to the shopping list and pickups already built. The only genuinely new bits are the category taxonomy (with a meal subcategory), the status lifecycle, and per-wish voting.

## Goals / Non-Goals

**Goals**
- Add a wish in ~10–15s (person + category + text; rest optional), visual category chips.
- Shared board: everyone sees all wishes; filter by person/category/status; sort by priority/date.
- Status lifecycle (new → planned → done/dropped) editable inline.
- Lightweight per-wish voting (❤️) with a count, to pick top options.
- Reuse the member picker (incl. Everyone + login-less kids) and authorship.

**Non-Goals**
- Private/per-user-visible wishes (spec defers; everything is family-visible).
- Image upload (only an optional URL link — no Firebase Storage; consistent with the no-media stance elsewhere).
- Threaded comments, rich reactions beyond a single vote, gift-claiming/"reserved by" (possible later).
- A new bottom tab unless the owner chooses one (see D4).

## Decisions

### D1 — Data model (family-scoped)
`families/{familyId}/wishes/{id}`: `memberId` (whose wish — a member id, or `ATTENDEE_ALL` for "Everyone/Family"), `category` (`vacation|gift|meals|weekend|general`), `mealType?` (`breakfast|lunch|dinner|snacks`, only when category=meals), `wish` (text), `priority` (`low|medium|high` | null), `dateNeeded?` (yyyy-MM-dd), `status` (`new|planned|done|dropped`), `notes?`, `link?`, `votes` (`{ [uid]: true }`), authorship.
- *Why:* mirrors existing list collections; `memberId` + `resolveAttendee` reuses the whole person-display path including Everyone and kids.

### D2 — Voting as a uid→true map
`votes` is a map keyed by the voter's auth uid. Count = number of keys; "did I vote" = `votes[myUid]`. Toggling adds/removes the key.
- *Why:* idempotent (one vote per account holder), no separate subcollection, trivially shows count + my-state. Login-less kids don't vote (no uid) — acceptable; a parent votes for themselves.
- *Alternative rejected:* a votes subcollection — overkill for a household.

### D3 — Status & ownership rules
Status is a free planning signal anyone in the family can change (it's a shared board); content edits (the wish text/category/etc.) are limited to the **creator**. Delete is creator-only via `confirmDestructive`.
- *Why:* matches the spec ("edit their own wishes") while keeping status collaborative for planning.

### D4 — Placement: under the Family tab (recommended), not an 8th tab
Mount a **Wishlist** screen reached from the **Family** tab (a "Wishes" entry), since wishes are inherently family-oriented and the bottom bar is already at seven.
- *Why:* an 8th mobile tab is poor UX. Family is the natural conceptual home.
- *Trade-off:* slightly less discoverable than a top-level tab. If the owner prefers a dedicated tab (as with Pickups), it's a small swap — the screens are the same; only where the stack is mounted changes. **This is the open question to confirm before apply.**

### D5 — Fast entry + filter UI
Add form: person chips (default = current user's member), category chips (emoji), wish text, then a collapsible "more" for priority/date/notes/link — so the median add is three taps + typing. List: a filter row (person / category / status) + a sort toggle (priority | added | due); client-side filtering/sorting over the synced wishes (tiny volume).
- *Why:* meets the <15s goal and "no long forms / no clutter"; client filtering is instant and offline-friendly.

## Risks / Trade-offs

- **Tab pressure** → resolved by Family-nesting (D4); revisit if the owner wants a tab.
- **Vote fairness** → one vote per account holder (uid map); kids can't self-vote (no login) — minor, by design.
- **Category rigidity** → fixed taxonomy per spec; "General" absorbs anything else; can extend later.
- **Status vs ownership confusion** → status is shared, content is creator-only; UI makes the status control obviously communal (inline chip) vs edit (pencil).
- **List growth** → trivial at household scale; completed/dropped can be filtered out by default.

## Migration Plan

Additive: new collection + new screen reached from Family; covered by the existing catch-all rule. Deploy = ship the web build (no rules change needed). Rollback = hide the Wishes entry / revert; data is isolated. No existing feature changes beyond a Family-screen entry.

## Open Questions
- **Placement** — Family-nested (recommended) vs a dedicated 8th tab? (Confirm before apply.)
- **Default list filter** — hide Done/Dropped by default? (Recommended yes, with an "All" toggle.)
- **Voting in MVP** — keep (recommended) or defer as the spec marks it nice-to-have?
