## Why

Family Hub today only handles **appointments** — events with a fixed start/end time. Real family life has more shapes than that:

- **Reminders** like "Pay bills Sunday" or "Do laundry Friday" — a single point in time, no duration, just a nudge.
- **To-Dos** like "Read that article" or "Fix the gate latch" — no specific date, just a list to draw from when there's spare time.
- **Shopping items** like "Milk", "Cereal", "Birthday card for Aria" — a shared list the whole family adds to and ticks off at the store.
- **Goals** for the week or month, in categories like Learning, Fitness, Spiritual, Finance, Routines.

Today the user has no place for these. They either pollute the calendar (a "Pay bills" appointment with no real time slot), live in a separate Notes app, or get forgotten. Adding a separate full-screen flow for each type is overkill and adds navigation complexity. A single **Quick Add** modal with a type toggle covers all four patterns with shared time/attendee/notes mechanics, and users learn one entry pattern instead of four.

## What Changes

- **Rename and extend the quick-add modal**: "New Appointment for X" becomes **"Quick Add"** with a segmented type toggle at the top: `📅 Appointment | ⏰ Reminder | ✓ To-Do | 🛒 Shop`. Fields below adapt to the selected type. Goals get their own toggle option in Phase 2 (see below).
- **New domain types**:
  - **Reminder**: title, due date+time, attendee, optional notes. No duration. Notifies the attendee at the due time.
  - **To-Do**: title, attendee, optional due date, optional notes, done flag. If a due date is set, it surfaces on the calendar as a reminder.
  - **Shopping item**: title, optional quantity, optional category (Grocery/Pharmacy/etc.), purchased flag. **Family-wide** by default — anyone can add, anyone can tick off. Optional `addedBy` for attribution.
  - **Goal** *(Phase 2)*: title, category (Learning/Fitness/For Kids/Spiritual/Finance/Routines), period (week/month), attendee or family-wide, target description, progress notes. Deferred so Phase 1 can ship.
- **New "Lists" tab** beside Calendar in the bottom nav (or side rail on desktop), with sub-views:
  - **Reminders & To-Dos** — combined feed grouped by date (today, tomorrow, this week, no date)
  - **Shopping** — single shared list grouped by optional category, shows unchecked first
  - **Goals** *(Phase 2)* — separate tab when Phase 2 lands
- **Calendar integration**: reminders and to-dos with a due date appear on the day they're due (separate visual treatment from appointments — chip not block, since they have no duration).
- **Title presets carry across types**: existing preset chips (School, Doctor, Visit Friends, etc.) remain useful for appointments and reminders. Shopping gets its own quick-add presets (Milk, Bread, Eggs — auto-promoted from usage like title presets do today).
- **Notifications**: reminders use the same Cloud Function scheduling path as appointments. To-Do due dates also fire reminder notifications. Shopping items don't notify. Goals don't notify (Phase 2 may add weekly check-ins).
- **Done/checked state**: To-Dos and shopping items can be ticked off. Both get an "archive completed older than N days" rule (default 30) to keep lists clean. Reminders auto-archive when the due time passes (with optional snooze before then).
- **Unified Firestore model**: each type lives in its own subcollection (`users/{uid}/reminders`, `users/{uid}/todos`, `families/{familyId}/shoppingItems`, `users/{uid}/goals`). Shopping is family-wide because the use case is shared; the others stay per-user with attendee references.

## Capabilities

### New Capabilities
- `reminders`: short single-point-in-time nudges with notification scheduling
- `todos`: undated or dated tasks with done/not-done state
- `shopping-list`: family-wide shared shopping list with check-off and category grouping
- `goals`: per-period (week/month) goals across life-area categories *(Phase 2 — spec drafted but tasks deferred)*
- `quick-add-types`: type-toggle UX in the quick-add modal that switches the field set in-place

### Modified Capabilities
- `quick-add-modal`: existing modal gains a type toggle and conditional field rendering
- `calendar-list-view`: existing list view gains a row variant for reminders/todos with due dates (no time block, just a chip)
- `app-navigation`: bottom tab bar / side rail gains a new "Lists" tab

## Impact

- **Code**: new screens (`Lists/RemindersTodosScreen`, `Lists/ShoppingScreen`), new slices (`reminderSlice`, `todoSlice`, `shoppingSlice`, `goalSlice`), new Firebase services (`remindersService`, `todosService`, `shoppingService`, `goalsService`), new shared `QuickAddModal` (renamed from `QuickAddEventModal`) with type-discriminated rendering.
- **Firestore**: new subcollections `users/{uid}/reminders`, `users/{uid}/todos`, `users/{uid}/goals`, and a family-wide collection `families/{familyId}/shoppingItems`. Existing `events` collection is unchanged.
- **Cloud Functions**: reminder notification scheduling reuses the appointment scheduler — no new infra, just a new trigger source.
- **Navigation**: `MainTabNavigator` gains a Lists tab. The existing Calendar/Family/Settings tabs are unchanged.
- **No breaking changes**: existing appointments, family members, presets, and notifications continue to work exactly as today. The modal's existing behavior is preserved when the toggle is set to Appointment (the default).
- **Out of scope for this change**: server-side reminder push delivery (separate change to extend Cloud Functions), Goal progress visualizations, recurring reminders (one-time only in v1), shopping item barcode scanning, voice quick-add.
