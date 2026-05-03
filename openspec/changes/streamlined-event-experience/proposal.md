## Why

Creating an event today takes too many steps: tap the calendar, navigate to a separate `CreateEvent` screen, fill a long form, save, and navigate back. For a household coordinating multiple family members' appointments, this friction means events don't get logged. Users want **one-tap entry from the calendar** with smart defaults, plus a glanceable list view that shows "who has what coming up" at a glance.

Two related improvements:
- A **quick-add modal** that opens directly when you tap a date, pre-populating sensible defaults and offering one-tap chips for common appointment types (school, therapy, course, doctor, etc.).
- A new **appointments list view** — a vertical feed of upcoming events, each row showing date, title, and the family member's emoji avatar — for quick scanning across the family.

## What Changes

- **Quick-add event modal**: tapping a date in any calendar view opens a modal (bottom sheet on mobile, centered card on desktop) instead of pushing the full `CreateEvent` screen. The modal contains: title, **title-preset chips** (School, Therapy, Course, etc.), family member selector, start/end time, short note, and an optional "Things to bring" field.
- **Title presets** (new capability): a small managed list of quick-pick chips that pre-fill the event title (and optionally a label color). Default presets ship with the app; users can add/remove/reorder in Settings. The title field always accepts free-text entry — chips are a shortcut, not a restriction. Titles the user enters by hand are tracked, and once a normalized title has been used 3 times it is automatically promoted to a preset chip so the next time it's a one-tap entry.
- **Emoji avatars for family members**: each family member has an emoji (👦 👧 👩 👨 👴 👵 etc.) chosen from a picker. Emojis appear everywhere we currently show the colored-initial avatar (event detail, conflict cards, appointment list, family list).
- **"Things to bring" field**: optional plain-text field on the event model (e.g., "Soccer cleats, water bottle"). Renders on the event detail screen and in the list-view row when present.
- **List view**: new fourth view type alongside Day / Week / Month — `'list'`. Shows upcoming events as a vertical grid: date column on the left, event card on the right (title + time + member emoji + optional "things to bring" badge). Default sort: chronological from today.
- **Ultra-modern UI for the modal and list**: bottom-sheet animation, large rounded corners, soft shadows, time presets ("30 min", "1 hr", "2 hr" buttons that set end relative to start), inline validation, smooth Pressable hover/focus states.

## Capabilities

### New Capabilities
- `quick-add-modal`: a bottom-sheet/centered modal that replaces the navigate-to-screen flow for event creation, with title-preset chips, member emoji picker, time presets, and optional "things to bring" field.
- `title-presets`: a managed list of quick-pick title chips (default + user-customizable) that pre-fill the event title and optionally a color label. Stored under each user.
- `emoji-family-avatars`: family members carry an `emoji` field (replacing or complementing `avatarColor`); emoji renders in all avatar locations across the app.
- `appointments-list-view`: fourth calendar view (`'list'`) showing upcoming events as a vertical chronological feed with date / title / member-emoji / things-to-bring badge.

### Modified Capabilities
<!-- None archived to specs/ yet — the existing event/family screens have no spec files. The behavior changes (Event model gains thingsToBring; family member gains emoji; calendar gains 'list' viewType) are captured in the new capabilities above. -->

## Impact

- **Code — new**:
  - `src/components/QuickAddEventModal/` — the modal component (Pressable backdrop, breakpoint-aware position)
  - `src/screens/Calendar/ListView.tsx` — the new list view
  - `src/components/EmojiPicker/` — small grid picker for family member emoji
  - `src/services/firebase/titlePresetsService.ts` + `src/store/slices/titlePresetsSlice.ts` + `src/screens/Settings/TitlePresetsScreen.tsx`
  - `src/utils/defaultEmojis.ts` — relationship-to-default-emoji map (used as fallback)
- **Code — changed**:
  - `src/types/event.ts` — add `thingsToBring?: string` to Event
  - `src/types/family.ts` — add `emoji?: string` to FamilyMember
  - `src/types/calendar.ts` — add `'list'` to CalendarViewType
  - `src/screens/Calendar/CalendarScreen.tsx` — add 'List' tab; date taps open modal instead of navigating
  - `src/screens/Family/AddFamilyMemberScreen.tsx` — emoji picker (alongside or replacing color picker)
  - `src/components/MemberAvatar/index.tsx` — render emoji when present, fall back to colored initial
  - `src/screens/Event/EventDetailScreen.tsx` — show "Things to bring" when present
  - `src/screens/Event/CreateEditEventScreen.tsx` — keep for full edit; add thingsToBring + title-preset chips
  - `src/screens/Settings/SettingsScreen.tsx` — add nav row for "Title presets"
  - `src/navigation/SettingsStackNavigator.tsx` + `src/navigation/types.ts` — add `TitlePresets` route
- **Data model**:
  - Firestore: existing `events` docs gain optional `thingsToBring`. Existing `familyMembers` docs gain optional `emoji`. New `users/{uid}/titlePresets/{presetId}` collection with `{ name, defaultLabelId?, position, source: 'default' | 'user' | 'auto' }`. New `users/{uid}/titleUsage/{normalizedTitleId}` collection with `{ original, useCount, lastUsedAt }` for tracking free-text entries that may auto-promote.
  - Backwards compatible — missing fields render with sensible defaults.
- **Tests**: add tests for the new modal, list view, title-preset slice, and emoji picker. Keep existing event/family tests green.
- **Docs**: update `CLAUDE.md` Key Domain Concepts to mention list view + emoji avatars; note the new capabilities.
- **Out of scope**: drag-to-reschedule on the calendar grid, recurring-event UI improvements, multi-day events, things-to-bring as a checklist (string-only for v1).
