## Context

The app is a working web build (Expo for Web) with Firebase JS SDK auth/Firestore, modern theme tokens (`indigo` primary, soft neutrals, system font, focus rings, web shadows), and a responsive nav (bottom tabs at <768px, side rail at ≥768px). The previous redesign change (`redesign-as-web-app`) shipped these foundations.

Today's event-creation flow:
1. User opens calendar → sees Day/Week/Month grid
2. Taps a date or the FAB → React Navigation pushes `CreateEvent` (full screen)
3. Fills 6+ fields → saves → navigates back

This is appropriate for "edit existing event" but heavy for the most common action: jotting down a new appointment from the calendar. The user wants a faster mental loop:

> "Tap date → tiny popup → title (or chip) + member + time → save → it shows up in my list."

Three related UX moves are bundled in this change because they reinforce each other: a quick-add modal makes entry fast; emoji avatars and title-preset chips make the modal scannable in a second; the list view turns those quick-added events into a glanceable feed.

## Goals / Non-Goals

**Goals:**
- Shave event creation from "tap → screen → 6 fields → save → back" to "tap → modal → tap chip → tap member → save". Median entry under 10 seconds.
- Make every event row visually identifiable by family member at a glance — emoji is the strongest visual primitive available without uploading photos.
- Provide a single screen that answers "what's coming up across the family this week?" — the list view, sortable chronologically.
- Keep the existing full `CreateEditEventScreen` for editing; the modal is for quick add only.
- Stay backwards-compatible: existing events/family-members without `thingsToBring`/`emoji` keep rendering correctly.

**Non-Goals:**
- Drag-to-reschedule events on the calendar grid (separate change).
- Multi-day events / all-day events as a first-class concept (still day-bound).
- Recurring-event editing UI improvements (out of scope).
- Things-to-bring as a checklist with checkboxes (string field for v1; checklist is a future change).
- A separate emoji-uploader for custom images.
- Notifications change — daily summary / 1hr reminders are unchanged.

## Decisions

### D1. Modal vs. screen for quick-add

**Choice**: Build a **bottom-sheet modal** on mobile and a **centered card modal** on tablet/desktop, using React Native's `Modal` (which `react-native-web` renders as a positioned overlay) wrapped in a `useBreakpoint`-aware container. Tapping a date in any calendar view, or tapping the FAB, opens the modal.

**Why**: A modal keeps context (the calendar grid stays visible behind a backdrop), shortens visual travel, and feels native to both mobile and desktop. Pushing a full screen for quick entry is overkill — `react-navigation` push has a 250ms transition; the modal opens in <100ms.

**Alternatives considered**:
- *Inline expand on the tapped date cell*: works on Day/Week views but awkward on Month (cells too small). Rejected.
- *Bottom drawer always*: feels wrong on a 1440px laptop screen — covers half the calendar. Rejected.
- *Full screen with `presentation: 'modal'`*: still feels like a navigation event, not an inline action. Rejected.

### D2. Title presets as a separate collection (not folded into Labels)

**Choice**: Add a new Firestore subcollection `users/{uid}/titlePresets/{presetId}` with `{ name: string, defaultLabelId?: string, position: number }`. Seed defaults on first sign-in: School, Therapy, Course, Doctor, Dentist, Sport. Manageable in `Settings → Title Presets`.

**Why**: Labels in this codebase are color-coded categories applied to events for filtering. Title presets are *quick-pick title strings* surfaced as chips in the quick-add modal. Conceptually distinct: one event can have a title that happens to share a label, but a title preset isn't itself a label. Folding them would conflate "category" with "title shortcut" — bad UX over time.

The `defaultLabelId` link is optional: picking the "Therapy" preset can also auto-select the "Health" label if the user wants — but it's not required.

**Alternatives considered**:
- *Hardcoded list of presets*: simplest, but users will want to add their own ("Soccer practice", "Piano"). Rejected.
- *Extend existing labels with a `defaultTitle` field*: every label would need to decide whether it's a "title preset" too — confusing. Rejected.

### D3. Emoji avatars: user-picked, with relationship-derived defaults

**Choice**: Add `emoji?: string` to FamilyMember. The `AddFamilyMember` screen shows a small emoji picker (24 curated emojis: 👦 👧 👨 👩 👴 👵 🧑 👶 etc.). When picking a relationship, the form pre-fills a sensible default emoji that the user can change. Existing members without an emoji keep their colored-initial avatar.

**Why**: Auto-deriving from relationship alone (e.g., always 👦 for child) breaks down for families with multiple kids of similar ages. Letting the user pick keeps the visual language personal. A 24-emoji picker is fast — much faster than free emoji input + keyboard.

**The avatarColor stays** as a secondary signal (border ring around the emoji circle) so members with the same emoji still look distinct.

### D4. List view as a fourth `viewType`, not a separate screen

**Choice**: Extend the calendar's view-type union from `'day' | 'week' | 'month'` to `'day' | 'week' | 'month' | 'list'`. Add a fourth pill to the calendar's tab bar. The list view re-uses `CalendarScreen`'s navigation header (Today / prev / next become "show next 7 days", "show next 30 days", etc.).

**Why**: Conceptually it's the same data viewed differently. Having it as a separate tab in the bottom/rail nav would imply "different data" and clutter the primary nav.

**Date scope**: list view defaults to "next 14 days" (configurable via the same prev/next chevrons that scroll the window). Empty days are collapsed; only days with events show up.

### D5. Quick-add modal uses sensible defaults to avoid required pickers

**Choice**: When the modal opens from a calendar tap:
- **Date**: pre-set from the tapped cell (or today if from FAB)
- **Start time**: next round half-hour (e.g., 14:23 → 14:30)
- **End time**: start + 1 hour (default duration)
- **Family member**: the current user's own member entry, or the most recently used member (cached client-side)
- **Title**: empty (the only field that always needs typing or a chip tap)

The user can save with **two taps** on a chip + member if they want a default-duration event, or override fields as needed.

**Time presets** appear as small buttons next to the end-time picker: `+30m`, `+1h`, `+2h`, `+3h` — each sets end relative to start.

### D6. "Things to bring" as a string field, not a checklist

**Choice**: Add `thingsToBring?: string` to Event. Render in event detail and as a small inline badge on the list-view row when present (e.g., "📋 Soccer cleats, water bottle"). No checkboxes, no separate items.

**Why**: Checklists triple the UI complexity (add/remove items, check state in Firestore, re-render). String covers 90% of use cases; checklists can come later as a follow-up if users actually ask for them.

### D8. Free-text titles always allowed; auto-promote frequently used titles to presets

**Choice**: The title input in the quick-add modal (and full edit screen) always accepts free text — preset chips are a shortcut, not a restriction. To learn from user behavior, we track how often each user-entered title appears, and **once a normalized title has been used 3 times, it is automatically promoted to a preset chip**.

**Storage**:
- New subcollection `users/{uid}/titleUsage/{normalizedId}` with `{ original: string, useCount: number, lastUsedAt: Timestamp }`. The doc id is a normalized form of the title (lowercase, trimmed, internal whitespace collapsed) so case/whitespace variants merge — "School", " school ", "SCHOOL" all increment the same doc.
- The existing `titlePresets` doc gains a `source: 'default' | 'user' | 'auto'` field so the UI can distinguish auto-promoted presets (and the seeding logic can leave them alone).

**Promotion logic** (server-friendly client logic, no Cloud Function needed):
1. On every successful event create, increment `useCount` on the matching `titleUsage` doc (`setDoc` with `merge: true` + `increment(1)`).
2. After increment, read the new `useCount`.
3. If `useCount === 3` AND no existing preset has the same normalized name, create a new preset with `source: 'auto'`, name = the original title (preserving casing of first occurrence), `position` = max + 1.

**Threshold rationale**: 3 uses is a sweet spot — high enough that one-off events ("Friend's wedding") don't promote, low enough that recurring patterns ("Soccer practice") become chips quickly. Configurable as `AUTO_PROMOTE_THRESHOLD` constant.

**Demotion / dedup**:
- If the user manually creates a preset with the same normalized name as an auto-promoted one, the auto entry is silently merged (we keep the user's spelling/casing).
- If the user deletes an auto-promoted preset, we mark the underlying `titleUsage` doc with `suppressed: true` so it doesn't keep re-promoting the same title.

**Why client-side, not a Cloud Function**: a Cloud Function would require Blaze plan and adds latency. Increment + check on the client is one extra Firestore round-trip on event create — negligible, and keeps Family Hub on the free Spark tier.

**Alternatives considered**:
- *Compute on the fly from existing events*: query events grouped by title every time the modal opens. Simpler data model but slow at scale and forces a query per modal open. Rejected.
- *Notify the user before auto-promoting*: "We noticed you've used 'Soccer practice' 3 times — make it a preset?" — adds friction, defeats the "ease of entry" goal. Rejected; promote silently and let the user delete unwanted ones in Settings.

### D7. Modal on web: animation, focus, and dismissal

**Choice**:
- Mobile (<768px): bottom sheet — slides up from bottom, takes ~85% of screen height, drag-to-dismiss not implemented (out of scope), tap-backdrop or close-button dismisses.
- Desktop (≥768px): centered card with a translucent backdrop, fade-in 150ms, ESC key closes (web-only listener), backdrop tap closes.
- Initial focus: title input gets autoFocus on open. Tab order: title → first preset chip → member chips → start time → end time → note → "Things to bring" → Save.
- On open, render a real `<dialog>` semantic where possible via React Native's `Modal accessibilityViewIsModal` (web maps to ARIA modal).

## Risks / Trade-offs

- **`react-native-web` Modal positioning quirks** → Modal is well-supported but doesn't auto-handle scroll lock on the body. Mitigate: when modal opens, set `document.body.style.overflow = 'hidden'`; restore on close. Wrapped in a small useEffect.
- **Emoji rendering varies by OS** (👦 looks different on Windows vs. macOS vs. Android) → Acceptable; the visual concept survives. We don't need pixel-perfect cross-platform.
- **Title-preset seeding on first sign-in** could fire a write before the user even adds a member → Acceptable: 6 small docs. Idempotent: only seeds if the collection is empty.
- **List view performance with many events** → Use FlatList with `keyExtractor` and basic `getItemLayout` if rows become uniform. For a family-scale dataset (dozens of events) this is non-issue.
- **Existing CreateEditEventScreen still ships** → Two creation paths could drift. Mitigate: extract a shared `EventForm` component used by both (modal short form + screen long form), or accept duplication and reconcile in a future cleanup. **For v1, accept duplication** — the modal has fewer fields, so the overlap is small.
- **Firestore writes from the seeding step** count toward daily writes → 6 writes once per user; negligible.
- **Backwards compatibility**: events without `thingsToBring` and members without `emoji` render with sensible fallbacks. No data migration needed.

## Migration Plan

1. **Types & Firestore (no UI change)**: add `emoji?` to FamilyMember type, `thingsToBring?` to Event type, `'list'` to CalendarViewType. Existing data loads unchanged.
2. **MemberAvatar**: render emoji when present, fall back to colored initial. Visible improvement for any member edited after step 5.
3. **Title presets capability**: service + slice + Settings screen + seed-on-first-load. Preset chips are usable in the quick-add modal once it ships.
4. **Quick-add modal**: build the modal component, wire calendar date taps + FAB to open it. Users can immediately quick-add.
5. **AddFamilyMember emoji picker**: edit the screen to include emoji selection alongside color.
6. **List view**: implement `ListView` component, register as 4th view-type, add tab pill.
7. **Polish**: time presets, "things to bring" badge in list view + detail screen rendering.

Each step is a separate commit. After step 4 the core UX wins are live; later steps are improvements.

**Rollback**: each commit is reversible via `git revert`. Optional fields default to undefined, so reverting code doesn't strand data.

## Open Questions

- Should the quick-add modal also be reachable from the list view's "Add" affordance (a `+` row at top)? Default yes; trivial to wire.
- Should there be a per-family-member emoji color ring (matching `avatarColor`) or just the emoji on a neutral background? Default: keep colored ring as secondary signal so duplicate emojis stay distinguishable.
- Default emoji set: 24 curated, or expose a search-and-pick from the full Unicode emoji table? Default: 24 curated for v1; full picker is a follow-up if users ask.
- Title-preset seeding: do we seed on first sign-in (one-shot) or on every app open if collection is empty? Default: on first sign-in only (cheaper; doesn't recreate user-deleted defaults).
