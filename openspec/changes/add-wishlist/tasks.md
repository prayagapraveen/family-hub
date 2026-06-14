## 1. Model

- [x] 1.1 `src/types/wish.ts`: `Wish` (memberId, category, mealType?, wish, priority, dateNeeded?, status, notes?, link?, votes: Record<string,true>, authorship) + category/mealType/priority/status enums and emoji maps
- [x] 1.2 `src/utils/wishCategories.ts` (or inline in types): category + meal-subcategory definitions with i18n label keys and emojis

## 2. Service & state

- [x] 2.1 `src/services/firebase/wishService.ts`: subscribe, add, update (content), setStatus, toggleVote (uid map), delete — reuse `withAuthorship`/`withUpdate`; family-scoped (existing catch-all rule covers it)
- [x] 2.2 `src/store/slices/wishSlice.ts`: items + thunks + selectors; subscribe in `AppInitializer` once `familyId` is known; reset on no-family
- [x] 2.3 Client filter/sort selector (person/category/status filter; priority/added/due sort; hide Done+Dropped by default)

## 3. Screens & navigation

- [x] 3.1 Mount Wishlist: add a "Wishes" entry on the Family screen + `Wishlist`/`AddEditWish` to `FamilyStackParamList` + `FamilyStackNavigator` (recommended); or a dedicated tab if chosen
- [x] 3.2 Wishlist screen: filter row (person / category / status) + sort toggle; wish rows show person, category emoji, text, priority, status chip, ❤️ vote + count; FAB to add; empty state
- [x] 3.3 Add/Edit wish screen: person chips (default = me), category chips (emoji) + meal subcategory when Meals, wish text*; collapsible "more" for priority / date / notes / link; creator-only edit/delete (`confirmDestructive`)
- [x] 3.4 Inline status control (chip/cycle) on each wish; ❤️ vote toggle wired to `toggleVote`

## 4. Localization

- [x] 4.1 Add wishlist strings (categories, meal types, priorities, statuses, filters, fields, validation) to `en.json` and translate into `de/fr/it/es`; keep key-parity green

## 5. Tests & verification

- [x] 5.1 Unit: filter/sort selector (by person/category/status; priority & date sorts; default hides done/dropped)
- [x] 5.2 Unit: vote toggle logic (add/remove, count, one-per-uid) and category→subcategory gating
- [x] 5.3 `npm test` + locale parity green; `npm run type-check` at the existing baseline (no new errors)
- [ ] 5.4 Manual: add a wish in <15s; filter Vacation; vote; change status; creator-only edit; real-time across devices
