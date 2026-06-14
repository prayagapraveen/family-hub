## 1. Model, location utils, templates

- [x] 1.1 `src/types/pickup.ts`: `PickupTask` (name, date, time?, assigneeMemberId, subjectMemberId?/subjectText?, labelId?, direction, location?, reminderMinutes?, notes?, status, authorship) + `PickupLocation` + enums. Single-instance (no recurrence field)
- [x] 1.2 `src/utils/mapLink.ts`: `parseMapLink(url)` (offline coord extraction for `@lat,lng` / `?q=` / `!3d!4d` / `ll=` forms) and `navUrl(location)` (prefer link → coords → address/name query); pure + unit-tested
- [x] 1.3 `src/utils/pickupTemplates.ts`: seed quick-start templates (School / Airport / Grocery / Activity / Package) with name + label + direction; `recentLocations(pickups)` helper (distinct, most-recent first)

## 2. Service & state

- [x] 2.1 `src/services/firebase/pickupService.ts`: subscribe (active/upcoming), add, update, setStatus, delete — reuse `withAuthorship`/`withUpdate`; family-scoped collection (existing catch-all rule covers it)
- [x] 2.2 `src/store/slices/pickupSlice.ts`: items + thunks + selectors (by day, upcoming, by status); subscribe in `AppInitializer` once `familyId` is known; reset on no-family

## 3. Navigation & screens

- [x] 3.1 `PickupsStackNavigator` (PickupsMain/AddEditPickup/PickupDetail) + a `PickupsTab` in `MainTabNavigator` (own top-level tab, parallel to Shopping/Spending)
- [x] 3.2 Pickups list screen: grouped by day, each row shows time · name · assignee · 📍location chip · status; filter pending/done; FAB + templates on empty
- [x] 3.3 Add/Edit pickup screen: name*, date*, time, assignee picker, subject (member or text), label, direction toggle, reminder-minutes (stored only), notes; location field with manual entry + paste-link (calls `parseMapLink`) + recent-location suggestions
- [x] 3.4 Pickup detail: what/when/where/who at a glance; tap location → `Linking.openURL(navUrl(...))`; mark done / edit / delete (`confirmDestructive`)

## 4. Calendar list integration

- [~] 4.1 ~~Merge pickups into `ListView`~~ — dropped: Pickups is now its own tab with its own day-grouped list, so the calendar List-view merge was removed to keep the sections cleanly separated.

## 5. Localization & roadmap

- [x] 5.1 Add pickup strings (fields, statuses, labels, templates, location, validation) to `en.json` and translate into `de/fr/it/es`; keep key-parity green
- [x] 5.2 Create `docs/pickups-roadmap.md` listing deferred work: reminder firing (server push), recurring pickups, map-picker, address geocoding, travel-time / "leave now" alerts, saved-places subsystem, per-occurrence status

## 6. Tests & verification

- [x] 6.1 Unit: `parseMapLink` (extracts coords from each supported link form; returns link-only when none) and `navUrl` (link → coords → address precedence)
- [x] 6.2 Unit: `recentLocations` dedupe/order; template shape
- [x] 6.3 `npm test` + locale parity green; `npm run type-check` at the existing baseline (no new errors)
- [ ] 6.4 Manual: create a pickup, paste a maps link, tap to navigate; recurring weekday pickup shows in List view; mark done updates across devices
