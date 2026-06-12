## 1. Types & domain

- [x] 1.1 Create `src/types/shopping.ts` with `QuantityUnit` (`'pcs'|'kg'|'g'|'L'|'ml'|'pack'`), `ShoppingItem`, `Shop`, `ShoppingPreset`, and `ShoppingUsage` interfaces matching the specs
- [x] 1.2 Export a `UNIT_OPTIONS` constant (ordered list of units) and a `DEFAULT_SHOPS` constant (`['COOP','IKEA','Migros','Other']`)

## 2. Firebase services

- [x] 2.1 Create `src/services/firebase/shopsService.ts` — `subscribeShops`, `seedDefaultShops` (idempotent), `addShop`, `renameShop`, `removeShop` (clears `shopId` on tagged items in a batch) at `families/{familyId}/shops`
- [x] 2.2 Create `src/services/firebase/shoppingService.ts` — `subscribeItems`, `addItem`, `updateItem`, `deleteItem`, `togglePurchased`, `sweepArchive` (mark purchased items older than 14 days) at `families/{familyId}/shoppingItems`, using `withAuthorship`/`withUpdate`
- [x] 2.3 Create `src/services/firebase/shoppingUsageService.ts` and `shoppingPresetsService.ts` mirroring `titleUsageService`/`titlePresetsService` (normalized ids, count, suppress, auto-promote at count ≥ 3) at `families/{familyId}/shoppingUsage` and `shoppingPresets`
- [x] 2.4 Confirmed no composite index needed (all queries are single-field equality filters); no Firestore rule change needed (covered by the existing family `{collection}/{docId}` rule)

## 3. Redux state

- [x] 3.1 Create `src/store/slices/shopsSlice.ts` — state for shops, thunks/subscription wiring, selectors (`selectShops`)
- [x] 3.2 Create `src/store/slices/shoppingSlice.ts` — state for items + active shop filter, thunks (add/update/delete/toggle), selectors (`selectVisibleItems` applying filter + unpurchased-first/purchased-last sort), and preset selectors
- [x] 3.3 Register both reducers in the store and start their `onSnapshot` subscriptions in `AppInitializer` once `familyId` is known; tear down on sign-out
- [x] 3.4 On Shopping load, dispatch lazy `seedDefaultShops` (when empty) and `sweepArchive`

## 4. Navigation

- [x] 4.1 Add `ShoppingTab` + `ShoppingStackParamList` (`ShoppingMain`) to `src/navigation/types.ts`
- [x] 4.2 Create `src/navigation/ShoppingStackNavigator.tsx`
- [x] 4.3 Register the Shopping tab in `MainTabNavigator` (icon + label) — renders via the shared tab bar (mobile) and `SideRailTabBar` (wide) automatically

## 5. UI — Shopping screen

- [x] 5.1 Create `src/screens/Shopping/ShoppingScreen.tsx` wrapped in `ResponsiveContainer`, using RN primitives and `useBreakpoint()`
- [x] 5.2 Build the shop-filter chip row (All + shops + a "manage" affordance); selecting a chip sets the active filter
- [x] 5.3 Build the item FlatList: unpurchased group (alphabetical) then purchased group (recent first), each row with a checkbox, title, quantity+unit, optional need-by, and shop tag
- [x] 5.4 Build the compact add/edit form (title required; quantity number + unit selector; shop selector; optional need-by date; optional notes) with preset quick-pick chips
- [x] 5.5 Wire check-off, edit, and delete actions to the slice; show empty state when the list (or filtered view) is empty

## 6. Manage shops

- [x] 6.1 Build the manage-shops surface (inline sheet from the chip row) to add, rename, and remove shops
- [x] 6.2 On remove, confirm and clear `shopId` on affected items (not delete them)

## 7. Verification

- [x] 7.1 New code is type-clean (only the repo-wide pre-existing `hovered`/`sceneContainerStyle` idiom remains in `type-check`; no new errors). NOTE: `npm run lint` is broken project-wide (ESLint 9 installed but only a legacy `.eslintrc` exists — needs flat-config migration, a separate change)
- [x] 7.2 Added `__tests__/utils/shopping.test.ts` (11 tests) covering filter+sort (`filterAndSortItems`) and the auto-promotion threshold (`shouldAutoPromote`); full suite 117/117 green
- [~] 7.3 Bundle compiles and loads with the new tab (verified against the running dev server). Full interactive walkthrough (add/check/edit/delete/rename + two-member live sync) pending — needs a signed-in session writing live Firebase data; left for the user

## 8. Global quick-add + attribution (follow-up enhancement)

- [x] 8.1 Create `src/components/QuickAddEventModal/QuickAddShoppingPanel.tsx` — rapid multi-item add (Enter-to-add + preset chips + optional shop tag + "added now" undo strip), dispatching `addShoppingItem` per item
- [x] 8.2 Add an Appointment / 🛒 Shop mode toggle to `QuickAddEventModal`; render the shop panel in Shop mode and leave the appointment flow untouched in Appointment mode
- [x] 8.3 Show "added by" (member avatar + name, or "You") on each `ShoppingScreen` row by resolving `addedBy` against family members
- [x] 8.4 Verify: type-check clean for new files, bundle compiles, full test suite green (117/117)
