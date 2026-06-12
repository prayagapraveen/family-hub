## Context

Family Hub today only models **appointments** — events with a start/end time, attendee, optional notes, and conflict detection. The recently shipped quick-add modal centralizes appointment creation. This change extends that model to four new item types (Reminders, To-Dos, Shopping items, Goals) without forcing the user to learn four separate flows.

The existing patterns we want to reuse:
- **Quick-add modal** as a single entry point with a type-toggle
- **Title presets** with auto-promotion (already wired for events)
- **Family member chips** (Me / Member / Everyone) via `resolveAttendee`
- **Calendar list view** for surfacing dated items
- **Cloud-Functions-driven notification scheduling** (already in place for events)

The constraint: Phase 1 must ship a usable experience without server changes beyond reusing the appointment notification scheduler. Goals (Phase 2) and recurring reminders are deferred.

## Goals / Non-Goals

**Goals:**
- One quick-add modal handles all 4+ types via a top-of-modal type toggle. Field set adapts per type but uses the existing chip + input components.
- Per-type Firestore subcollections so each type's queries stay simple and indexable. No discriminated-union hacks.
- Reuse the appointment notification path for reminders and dated to-dos — no new Cloud Function infra for Phase 1.
- Shopping list is **family-wide and shared** — anyone in the family adds, anyone ticks off. Other types stay per-user with attendee references.
- Calendar surfaces reminders and dated to-dos alongside appointments without confusing them visually.
- Phase the work: ship Reminders + To-Dos + Shopping in Phase 1, defer Goals to Phase 2 within this same change so the proposal stays whole.

**Non-Goals:**
- Recurring reminders (one-time only in v1; daily-routine reminders covered later)
- Shopping item barcode scanning, voice add, store-section ordering
- Goal progress charts, streaks, or celebration animations
- A unified inbox/today screen aggregating all 4 types — Lists tab is per-type for now
- Migrating existing appointments to the new model (events stay events)

## Decisions

### D1: Type-discriminated quick-add modal vs. separate modals per type

**Chose:** One modal with a top segmented toggle (`📅 Appointment | ⏰ Reminder | ✓ To-Do | 🛒 Shop | 🎯 Goal`). Toggling swaps the field set in-place without closing/reopening.

**Why:** The user explicitly asked for it — "creating separate windows for [each] may be a bit overkill." Cognitive load is one modal pattern instead of four. Shared mechanics (title, attendee, notes, presets) live in one component. Type-specific fields render conditionally below.

**Alternative considered:** Separate FAB actions opening type-specific modals. Rejected because (a) it duplicates ~70% of the modal code, (b) FAB menu becomes cluttered, (c) the user's mental model is "I want to capture something" not "I'm creating a reminder specifically."

**Trade-off:** Modal becomes more complex internally (conditional rendering tree). Mitigated by extracting per-type field-section components (`AppointmentFields`, `ReminderFields`, `TodoFields`, `ShoppingFields`, `GoalFields`).

### D2: One Firestore collection per type vs. unified collection with `type` discriminator

**Chose:** One subcollection per type:
- `users/{uid}/reminders/{id}`
- `users/{uid}/todos/{id}`
- `families/{familyId}/shoppingItems/{id}`
- `users/{uid}/goals/{id}` *(Phase 2)*

**Why:** Schemas diverge meaningfully (shopping has `quantity`, `category`, `purchased`; goals have `period`, `targetDescription`, `progressNotes`; reminders have `dueAt`; to-dos have optional `dueAt` + `done`). A single collection would force every read to filter by type and every type to carry every other type's fields as nullable. Per-type queries (e.g., "all unticked shopping items", "reminders due today") stay simple and fast.

**Alternative considered:** Unified `items` collection with `type` field. Rejected — uniformity benefit doesn't outweigh schema noise and indexing complexity.

**Implication for the modal:** Each type writes via its own service. The modal selects the service based on the active toggle.

### D3: Reminder vs. To-Do data model — same shape or distinct?

**Chose:** Distinct subcollections (`reminders`, `todos`) but **shared service-layer abstractions** (both implement a `DatedItem` interface). UI keeps them separate in the toggle for clarity.

**Why:** Conceptually similar (text + optional/required date + done flag) but the UX expectations differ:
- **Reminder** = "notify me at this time" → `dueAt` is required, notification is mandatory
- **To-Do** = "I'll do this when I have time" → `dueAt` is optional, notification only fires if dated, `done` flag is the primary state

Separating them at the data layer keeps queries clean ("upcoming reminders" vs. "open to-dos with no date"). Sharing a base interface keeps the list-view rendering DRY.

**Alternative considered:** One collection with `kind: 'reminder' | 'todo'`. Rejected — adds filter overhead to every read for marginal model simplification.

### D4: Shopping list scope — per-user or family-wide?

**Chose:** **Family-wide**, stored at `families/{familyId}/shoppingItems/`. Items have an optional `addedBy` (uid) for attribution but no per-user filtering.

**Why:** Shopping is the canonical shared family activity. The user's example ("items for next we want buy in grocery") implies a single household list, not per-person lists. Family-wide also enables the "spouse adds milk while I'm at the store" flow.

**Implication:** Requires a `familyId` concept. Today, family members live at `users/{uid}/familyMembers/` — each user owns their family. For Phase 1, treat the **primary user's uid as the familyId**. When/if we add multi-user families later, this becomes a real `familyId`. Document this clearly so the migration path stays open.

**Alternative considered:** Per-user shopping lists. Rejected — solves a problem nobody has and breaks the shared-fridge use case.

### D5: Where do reminders and to-dos appear?

**Chose:**
- **Lists tab** (new) → "Reminders & To-Dos" sub-view shows everything grouped by date (Today / Tomorrow / This Week / No date / Done). Combined feed because the user's mental task is "what should I be doing" not "is this a reminder or a to-do."
- **Calendar list view** also surfaces dated reminders and dated to-dos on the day they're due, with a distinct row variant — chip-style rather than time-block, since they have no duration. Visual: small clock icon + title, no start-end time bar.
- **Calendar grid view** (week/month) shows dated reminders/to-dos as small dots or chips at the top of the day cell, separate from appointment blocks.

**Why:** Users will look in different places at different moments — "what's on today" goes to Calendar, "what do I need to do this week" goes to Lists. Both surfaces need the data; both render it appropriately for their context.

### D6: Notifications

**Chose:** Reuse the existing appointment notification Cloud Function. Add new triggers for `reminders/{id}` document creation and `todos/{id}` updates where `dueAt` is set. Same FCM token registration, same payload format.

**Why:** Avoids parallel infrastructure. Cloud Function code change is small (new collection listeners pointing at the same scheduling logic). Client receives identical web push messages.

**Phase 1 scope:** Client-side, the reminder is created with `dueAt` and the modal closes. The actual server-side scheduling is **out of this change** — proposal explicitly notes this. Phase 1 ships the data model and UX; a follow-up change extends Cloud Functions.

**Risk:** Until the follow-up ships, reminders won't actually fire push notifications. Mitigation: in-app banner/toast on app-open if any due reminder is overdue. Not great, but a usable interim.

### D7: Title presets — share or split per type?

**Chose:**
- **Existing event presets** (School, Doctor, Visit Friends, etc.) remain available for **Appointment + Reminder + To-Do** toggle states (they're general-purpose nouns).
- **New Shopping presets** (Milk, Bread, Eggs, ...) live in their own subcollection `users/{uid}/shoppingPresets/` with the same auto-promote-at-3-uses logic.
- **Goals** *(Phase 2)* may not need presets — the categories (Learning/Fitness/etc.) already structure the input.

**Why:** Cross-pollinating "Doctor" into a shopping list is noise. Cross-pollinating "Milk" into appointments is also noise. The auto-promotion rule should be scoped to its type's usage history.

**Implementation:** The existing `titleUsageService` becomes generic — `recordUsage(uid, type, normalizedTitle)`. Each type has its own promotion threshold (default still 3).

### D8: Modal default type

**Chose:** Last-used type, persisted to `localStorage` (or AsyncStorage on web). Defaults to `appointment` on first run.

**Why:** A user adding a shopping item is likely to add another shopping item next. Persisting reduces taps. Falling back to appointment preserves today's behavior for existing users.

### D9: Done-state handling and auto-archive

**Chose:**
- To-Dos and shopping items have a `done` / `purchased` boolean. Tapping the chip toggles it; checked items move to a collapsed "Done today" group at the bottom.
- Server-side scheduled task (or client-side on app open) archives items where `doneAt < now - 30 days`. Archive = soft-delete via `archivedAt` timestamp. Items aren't shown in the active feed but stay in Firestore for restore.
- Reminders auto-archive when `dueAt + 1 day < now` regardless of done state (a missed reminder is still gone).

**Why:** Lists must stay manageable. Manual cleanup is friction. 30 days gives enough buffer to recover a mis-tap.

### D10: Goal data model (Phase 2)

**Chose** *(specification only, tasks deferred to a follow-up change-set)*:
```
users/{uid}/goals/{id}:
  title: string
  category: 'learning' | 'fitness' | 'kids' | 'spiritual' | 'finance' | 'routines'
  period: 'week' | 'month'
  periodStart: string (yyyy-MM-dd)
  periodEnd: string (yyyy-MM-dd)
  attendeeId: string | null  // null = whole family
  targetDescription: string  // free text
  progressNotes: string[]    // dated entries the user adds over the period
  status: 'active' | 'completed' | 'abandoned'
  createdAt, updatedAt
```

**Why:** Categories match the user's stated list. Period scoping (week/month) is the most common rhythm — daily would compete with to-dos, quarterly is too long for the "stay on top of life" use case. Progress notes are the simplest possible tracking — no quantitative target field, no streak math, just "what did I do toward this."

## Risks / Trade-offs

- **[Risk]** Modal becomes a kitchen-sink with too much conditional rendering → hard to maintain. **Mitigation:** Extract per-type `<TypeFields>` components. Modal shell stays small (toggle + shared header + per-type body slot + footer). Each type's fields are self-contained.
- **[Risk]** Users get confused by 4-5 toggle options at the top of every quick-add. **Mitigation:** (a) icons + labels not just labels, (b) toggle persists last choice so common case is one tap, (c) the toggle is visually compact (segmented control, not chips).
- **[Risk]** Family-wide shopping with primary-user uid as `familyId` paints us into a corner if we ever add multi-user families. **Mitigation:** Wrap the path computation in a single helper `getFamilyScopedPath(userId)` that today returns `families/{userId}/shoppingItems` but tomorrow can return `families/{realFamilyId}/shoppingItems`. Document the assumption in a code comment + this design doc.
- **[Risk]** Reminders won't actually push-notify until the Cloud Function follow-up ships. Users may miss the very thing they wanted to be reminded of. **Mitigation:** In-app overdue banner (D6) + clear release-note framing ("Reminders are now stored — push delivery in next release"). Don't ship Phase 1 to all users until the function is also live.
- **[Risk]** Calendar grid view becomes visually busy with dots/chips for reminders + to-dos + appointments. **Mitigation:** Cap visible reminder dots at 3 per day, "+N more" pill for overflow. Same pattern we use for member chips in the modal.
- **[Risk]** Title preset auto-promotion noise: if shopping presets and event presets both auto-promote, the shopping preset list could grow fast (lots of repeat groceries). **Mitigation:** Higher threshold for shopping (5 vs 3) and higher cap on visible presets (configurable, default 12).
- **[Trade-off]** Per-type subcollections mean four service files instead of one. Worth it for query clarity and schema integrity, but it's more code. Accepted.
- **[Trade-off]** Phase 2 (Goals) sitting in the proposal but not in tasks creates a "draft floating around" smell. Accepted because the proposal needs to be coherent for review — splitting it would lose the unified-quick-add narrative.

## Migration Plan

- **Schema:** purely additive. Existing `events` collection is untouched. New collections (`reminders`, `todos`, `shoppingItems`, `goals`) and the new `shoppingPresets` collection are all created on first write — no batch migration needed.
- **Modal:** the existing `QuickAddEventModal` is renamed to `QuickAddModal` and gains the type toggle. When toggle is `appointment` (the default for first-time users), behavior is byte-identical to today. No risk of regressing existing flows.
- **Navigation:** new "Lists" tab is added. Existing tabs and routes are unchanged.
- **Rollback:** if Phase 1 lands and reveals problems, the rollback is to revert the navigation tab (hiding Lists) and revert the modal toggle (reverting to `QuickAddEventModal`). Data already written to new collections is harmless and can be ignored or deleted.
- **Cloud Functions:** the actual notification trigger for reminders is **out of this change**. Schedule the follow-up function change to land in the same release window so reminders can fire by GA.

## Open Questions

- Should dated to-dos auto-promote to "reminder" semantics (i.e., must-notify)? Or keep them as opt-in reminders by toggling to the Reminder type explicitly? **Current default:** dated to-dos do notify, so the practical difference is whether `done` matters (to-dos) or not (reminders).
- For shopping, do we want **suggested categories** (Grocery / Pharmacy / Hardware) shown as chips, or free-text only with no category in v1? Suggesting adds friction but improves later sorting. **Lean:** v1 is free-text + no category, add categories in Phase 2 alongside Goals.
- Goals (Phase 2): do we want "shared goals" where multiple family members work toward the same target (e.g., "family reads 5 books this month")? **Defer to Phase 2 design refinement.**
- Should the Lists tab show a daily/weekly summary at the top ("3 reminders today, 12 shopping items, 4 active to-dos")? **Lean:** yes, lightweight summary header — improves at-a-glance value of the tab.
