## 1. Foundation — types, services, theme additions

- [ ] 1.1 Add `Reminder`, `Todo`, `ShoppingItem` (and Phase 2 `Goal`) TypeScript types in `src/types/`
- [ ] 1.2 Add `ItemType = 'appointment' | 'reminder' | 'todo' | 'shop'` to `src/types/quickAdd.ts` (Phase 2 adds `'goal'`)
- [ ] 1.3 Create `src/services/firebase/remindersService.ts` (CRUD: create, list, update, delete, archive sweep)
- [ ] 1.4 Create `src/services/firebase/todosService.ts` (CRUD + toggle done)
- [ ] 1.5 Create `src/services/firebase/shoppingService.ts` (CRUD + toggle purchased; uses `getFamilyScopedPath(uid)` helper)
- [ ] 1.6 Create `src/services/firebase/shoppingPresetsService.ts` mirroring `titlePresetsService` but writing to `shoppingPresets/`
- [ ] 1.7 Add `getFamilyScopedPath(userId)` helper in `src/utils/familyScope.ts` (currently returns `families/{userId}` — wraps the Phase-1 assumption)
- [ ] 1.8 Add icons/emoji constants for the type toggle (`📅 ⏰ ✓ 🛒`) in `src/utils/itemTypes.ts`

## 2. Redux slices

- [ ] 2.1 Create `src/store/slices/reminderSlice.ts` with thunks: `fetchUpcomingReminders`, `createReminder`, `updateReminder`, `deleteReminder`, `archiveStaleReminders`
- [ ] 2.2 Create `src/store/slices/todoSlice.ts` with thunks: `fetchOpenTodos`, `createTodo`, `toggleDone`, `updateTodo`, `deleteTodo`, `archiveOldDoneTodos`
- [ ] 2.3 Create `src/store/slices/shoppingSlice.ts` with thunks: `fetchShoppingList`, `addItem`, `togglePurchased`, `updateItem`, `deleteItem`, `archiveOldPurchased`
- [ ] 2.4 Create `src/store/slices/shoppingPresetsSlice.ts` mirroring `titlePresetsSlice`
- [ ] 2.5 Wire all four slices into `src/store/index.ts`
- [ ] 2.6 Add realtime subscriptions to `AppInitializer.tsx` for shopping (family-scoped) and reminders/todos (user-scoped) so screens see live updates

## 3. Quick Add modal — type toggle and refactor

- [ ] 3.1 Rename `src/components/QuickAddEventModal/` → `src/components/QuickAddModal/`; update all imports
- [ ] 3.2 Extract per-type field components: `AppointmentFields.tsx`, `ReminderFields.tsx`, `TodoFields.tsx`, `ShoppingFields.tsx` (each owns its own field state internally or via a shared form context)
- [ ] 3.3 Add segmented `<TypeToggle>` component (4 segments Phase 1) at the top of the modal body
- [ ] 3.4 Persist last-used type to `localStorage` via a small hook `useLastQuickAddType()`; default to `appointment` for first-time users
- [ ] 3.5 Conditionally hide attendee chip row when type is `shop`
- [ ] 3.6 Update header text to read "Quick Add — {Type}" (with attendee suffix only when type supports it)
- [ ] 3.7 Wire Save handler to dispatch the right thunk based on active type
- [ ] 3.8 Add per-type validation (see quick-add-types spec) and surface errors inline
- [ ] 3.9 Verify modern theme styles still apply across all type field sets (no regressions)

## 4. Title presets — generalize the source

- [ ] 4.1 Generalize `titleUsageService.recordTitleUse` to `recordUsage(uid, scope, normalizedTitle)` where `scope ∈ {'titlePresets', 'shoppingPresets'}`
- [ ] 4.2 Update auto-promote logic to use scope-specific thresholds (events: 3, shopping: 5)
- [ ] 4.3 Modal preset chip row reads from `titlePresets` for Appointment/Reminder/To-Do and `shoppingPresets` for Shop
- [ ] 4.4 Settings → add "Shopping presets" sub-screen mirroring "Title presets"

## 5. Lists tab — navigation and screen shells

- [ ] 5.1 Add Lists screen entry to `MainTabNavigator` (between Calendar and Family)
- [ ] 5.2 Create `src/screens/Lists/ListsScreen.tsx` with internal sub-tab nav (Reminders & To-Dos | Shopping)
- [ ] 5.3 Create `src/screens/Lists/RemindersTodosScreen.tsx` (combined feed grouped by date bucket)
- [ ] 5.4 Create `src/screens/Lists/ShoppingScreen.tsx` (single shared list, inline add field at top)
- [ ] 5.5 Add empty states for each sub-screen with appropriate CTA buttons
- [ ] 5.6 Add Lists tab icon (use existing icon library or emoji glyph; match style of other tabs)

## 6. Reminders & To-Dos UI

- [ ] 6.1 Build `<DatedItemRow>` shared component for reminders and to-dos in the lists feed
- [ ] 6.2 Render date bucket section headers (Today / Tomorrow / This Week / Later / No Date / Done Today)
- [ ] 6.3 Wire to-do checkbox to `toggleDone` thunk; update visual immediately (optimistic)
- [ ] 6.4 Add per-item swipe-to-delete on mobile + ✕ button on desktop hover
- [ ] 6.5 "Done today" group is collapsed by default — tap header to expand
- [ ] 6.6 Tap on row → opens edit form (reuse Quick Add modal preset to the right type)

## 7. Shopping list UI

- [ ] 7.1 Inline add field at top of shopping screen (single TextInput + Add button); on Enter/Add, call `addItem` thunk
- [ ] 7.2 Render unpurchased items first, sorted alphabetically; tap row checkbox to mark purchased
- [ ] 7.3 Purchased items in collapsed "Purchased today" section at bottom (tap to expand)
- [ ] 7.4 Per-item edit (tap row body) opens Quick Add modal preset to Shop with values populated
- [ ] 7.5 Per-item delete (swipe on mobile, ✕ on desktop hover)
- [ ] 7.6 Show `addedBy` member emoji + name as a subtle attribution chip on the row (only if `addedBy` is set and is not the current user)

## 8. Calendar list view integration

- [ ] 8.1 Update `ListView` (calendar) to fetch and merge reminders + dated to-dos alongside events
- [ ] 8.2 Add reminder row variant (clock icon, no time block, compact)
- [ ] 8.3 Add to-do row variant (checkbox affordance, strikethrough when done)
- [ ] 8.4 Add filter control (chips or popover) to toggle Appointments / Reminders / To-Dos visibility
- [ ] 8.5 Empty section when all filters off shows "Adjust filters to see more"

## 9. Auto-archive sweeps

- [ ] 9.1 On app open (after auth resolves), run `archiveStaleReminders` (24h past dueAt), `archiveOldDoneTodos` (30 days past doneAt), `archiveOldPurchased` (14 days past purchasedAt)
- [ ] 9.2 Throttle sweep to once per 24h per device using `localStorage` timestamp
- [ ] 9.3 Sweeps batch their writes with `writeBatch` for efficiency

## 10. In-app overdue reminder banner (interim until Cloud Function ships)

- [ ] 10.1 Compute "overdue active reminders" selector (dueAt < now AND archivedAt null)
- [ ] 10.2 Add a dismissible banner at the top of the Calendar/Lists screens when count > 0
- [ ] 10.3 Banner tap → navigates to Lists with Reminders sub-tab and scrolls to the first overdue
- [ ] 10.4 Banner dismissal persists for the session only (re-shows on next app open)

## 11. Tests

- [ ] 11.1 Unit tests for each new service (reminders, todos, shopping, shoppingPresets) — happy paths and validation
- [ ] 11.2 Unit tests for each slice's thunks and selectors
- [ ] 11.3 Snapshot/render tests for `<TypeToggle>`, `<DatedItemRow>`, `<RemindersTodosScreen>`, `<ShoppingScreen>`
- [ ] 11.4 Integration test: open Quick Add → toggle to Reminder → fill fields → save → reminder appears in Reminders & To-Dos screen
- [ ] 11.5 Integration test: shopping inline add → list updates → toggle purchased → moves to Purchased group

## 12. Polish, docs, and release prep

- [ ] 12.1 Update `CLAUDE.md` Domain Concepts section to describe the four item types and the Lists tab
- [ ] 12.2 Update README/docs with screenshots of the new modal and Lists tab
- [ ] 12.3 Run `npm run lint` and `npm run type-check` clean
- [ ] 12.4 Manual smoke pass: create one of each type, edit each, mark done/purchased, verify archive sweep doesn't break, verify modal toggle persistence across sessions
- [ ] 12.5 Verify the existing appointment flow is unchanged (regression check)
- [ ] 12.6 Coordinate release timing with the follow-up Cloud Function change so reminders push-fire on launch

## 13. Phase 2 — Goals (deferred to follow-up change)

- [ ] 13.1 Add Goal type, service, slice
- [ ] 13.2 Add Goal toggle to Quick Add modal
- [ ] 13.3 Add Goals sub-tab to Lists screen with category grouping (Learning / Fitness / Kids / Spiritual / Finance / Routines)
- [ ] 13.4 Add per-goal progress note entry UI
- [ ] 13.5 Add period rollover prompt for goals whose `periodEnd` has passed
- [ ] 13.6 Tests for goal flows

> Phase 2 tasks (13.x) are listed for visibility but **deferred to a follow-up change-set**. Do not implement in the same session as Phase 1.
