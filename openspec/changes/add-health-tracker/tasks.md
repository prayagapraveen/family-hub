## 1. Model & pure stats

- [x] 1.1 `src/types/health.ts`: `HealthEntry` (metricType weight|bp|sugar, value, valueSecondary?, unit, at, source, authorship), `HealthProfile` (height, heightUnit, age?, gender?, heightHistory?), `ShareHealth` (`{ weight, bp, sugar }` booleans), `SharedHealthSnapshot` (uid + latest per shared type + small weight series), `StepEntry` (memberId, date, count, source) + enums
- [x] 1.2 `src/utils/healthStats.ts`: pure — filter metric to week/month window; min/max/first/last/trend; weekly step total; bar-scaling helper. Unit-tested

## 2. Services & state

- [x] 2.1 Add the `sharedHealth/{familyId}/{ownerUid}` rule to `firestore.rules` (family read, owner-only write); confirm it sits outside the family catch-all
- [x] 2.2 `src/services/firebase/healthService.ts`: private metrics under `users/{uid}/health/{id}` — subscribe/add/update/delete; profile + `shareHealth` pref read/write on `users/{uid}`; reuse authorship. On any metric change, if its type is shared, recompute + write `sharedHealth/{familyId}/{ownerUid}`; on toggle off, prune that type (empty → delete)
- [x] 2.3 `src/services/firebase/stepsService.ts`: family-scoped `families/{familyId}/steps/{memberId}_{date}` — subscribe + upsert (set-merge by member+day)
- [x] 2.5 `src/services/firebase/sharedHealthService.ts` (or in healthService): subscribe to `sharedHealth/{familyId}/*` for the family overview
- [x] 2.6 `src/store/slices/healthSlice.ts`: own metrics + profile + shareHealth + family steps + family sharedHealth; thunks (incl. setShareHealth) + selectors; subscribe in `AppInitializer` (own metrics/profile on `userId`, steps + sharedHealth on `familyId`); reset appropriately

## 3. Charts (dependency-free)

- [x] 3.1 `src/screens/Health/TrendChart.tsx`: View-based bar/column trend for weight (scaled to window min/max) + min/max/Δ labels
- [x] 3.2 `src/screens/Health/StepsBar.tsx`: View-based daily step bar chart

## 4. Screens & navigation

- [x] 4.1 `HealthStackNavigator` + a `HealthTab` placed **before the Wishlist tab** in `MainTabNavigator`
- [x] 4.2 Health dashboard: disclaimer banner; weight trend (weekly/monthly toggle); latest BP + sugar with recent lists; today's steps; "Log" FAB/buttons
- [x] 4.3 Log entry screen/modal: pick metric (weight/BP/sugar/steps) → enter value(s) → save; edit/delete own entries (`confirmDestructive`); each row shows source
- [x] 4.4 Profile editor: height (+ optional age/gender); **sharing toggles** per metric (weight/BP/sugar) with a short "shared with family" explainer
- [x] 4.5 Family overview screen: steps ranked comparison (today + weekly) via `resolveAttendee`, plus each member's **shared** metrics from `sharedHealth`; members sharing nothing show steps only; never show unshared metrics

## 5. Localization & roadmap

- [x] 5.1 Add health strings (metrics, units, profile, charts, steps, disclaimer, validation) to `en.json` + translate `de/fr/it/es`; key-parity green
- [x] 5.2 `docs/health-tracker-roadmap.md`: deferred — Google Fit/Health Connect device sync (native build; Fit API sunsetting), SVG line chart, guardian-managed kids' metrics, unit toggles (lb/mmol·L), persistent offline cache

## 6. Tests & verification

- [x] 6.1 Unit: `healthStats` (window filter, min/max/trend, weekly step total, scaling; empty-data safe)
- [x] 6.2 Unit/logic: step upsert id (one per member/day); BP stores two values
- [x] 6.3 `npm test` + locale parity green; `npm run type-check` at the existing baseline
- [ ] 6.4 Manual: log/edit/delete weight; weekly vs monthly chart; BP+sugar lists; enter steps + family comparison; toggle sharing on → metric appears in another member's family overview, toggle off → disappears; unshared metrics never visible to another member; empty states; disclaimer shown
