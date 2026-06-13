## 1. Infrastructure (Storage, offline cache, rules)

- [ ] 1.1 Add Firebase **Storage** to `src/services/firebase/app.ts` (`getStorage`) and export it
- [ ] 1.2 Switch `initializeFirestore` to a **persistent local cache** (`persistentLocalCache` + `persistentMultipleTabManager`); degrade gracefully if IndexedDB is unavailable
- [ ] 1.3 Add a `storage.rules` file: family-member-only read/write under `families/{familyId}/stuff/**`, image ≤ ~1.5 MB, audio ≤ ~1 MB + `audio/*`; wire it into `firebase.json`
- [ ] 1.4 Extend `firestore.rules`: `families/{familyId}/stuff/{itemId}` readable/writable by family members; `allow create` only if `plan == 'paid'` or `family.itemCount < FREE_ITEM_LIMIT`; validate `itemCount` increments/decrements on the family doc

## 2. Data model & service

- [ ] 2.1 `src/types/stuff.ts`: `StuffItem` (name, location, description?, photos[], voice?, searchText, status, deletedAt?, version, deviceId + authorship) and media sub-types
- [ ] 2.2 Add `plan: 'free'|'paid'`, `itemCount`, optional `voiceCount` to the family type/doc with safe defaults
- [ ] 2.3 `src/services/firebase/stuffService.ts`: subscribe (active items), add (batched write that also increments `itemCount`), update, soft-delete (decrements `itemCount`), reusing `withAuthorship`/`withUpdate`; compute lowercased `searchText`
- [ ] 2.4 Media helper: on-device **compress/resize** images (canvas, ~1280px/0.7) + **thumbnail**, upload to Storage, return paths + dimensions; record voice (MediaRecorder) and upload audio

## 3. State

- [ ] 3.1 `src/store/slices/stuffSlice.ts`: items map, loading, thunks/subscription wiring; selectors for the family's active items
- [ ] 3.2 A memoized **client-side search selector** filtering `searchText` by query
- [ ] 3.3 Subscribe to stuff (and ensure `plan`/`itemCount` available) in `AppInitializer` once `familyId` is known

## 4. Screens & navigation

- [ ] 4.1 `StuffStackNavigator` + a tab entry (respect the responsive tab/side-rail), with localized titles
- [ ] 4.2 List/search screen: search box, results (thumbnail, name, location, "updated by"), empty-state **onboarding suggestions** (passport/keys/documents), FAB to add
- [ ] 4.3 Add/Edit screen: name*, location*, description, photo capture/preview (compressed), voice record/playback + caption; validation via `validation.ts` patterns; upgrade prompt when a free family is at the cap
- [ ] 4.4 Detail screen: photos, voice playback, location, description, last-updated + **last updated by**; edit + `confirmDestructive` soft-delete

## 5. Freemium enforcement (client side)

- [ ] 5.1 Block add + show an upgrade prompt when `plan === 'free'` and `itemCount >= FREE_ITEM_LIMIT`
- [ ] 5.2 Enforce voice size/length client-side (Storage rules are the backstop); optional `voiceCount` cap
- [ ] 5.3 Lightweight reconcile: recompute `itemCount` from active items on load if it looks drifted

## 6. Privacy & consent

- [ ] 6.1 Consent capture on first run (screen or dismissible banner) storing `consent.analytics` persistently (settings/AsyncStorage + user doc)
- [ ] 6.2 Gate `src/services/analyticsService.ts` so it no-ops until consent is granted
- [ ] 6.3 Gate push-token registration in `AppInitializer`/notifications behind consent
- [ ] 6.4 Add a consent toggle in Settings (revocable) with localized labels

## 7. Localization

- [ ] 7.1 Add LogStuff + consent strings to `en.json` and translate into `de/fr/it/es`; keep the key-parity test green

## 8. Tests & verification

- [ ] 8.1 Unit: `searchText` build + search selector (location/caption match, special chars, non-English, long text, empty/duplicate names)
- [ ] 8.2 Unit/logic: quota gate (free at 5 blocks; soft-delete frees a slot; paid uncapped) and counter reconcile
- [ ] 8.3 Media helper: compression reduces size; oversized/non-image rejected (mock); audio-failure fallback path
- [ ] 8.4 Consent: analytics/push no-op before consent; enabled after; choice persists
- [ ] 8.5 Rules tests (emulator) if available, else documented manual checks: non-member denied items/media; create blocked past free cap
- [ ] 8.6 `npm test` + locale parity green; `npm run type-check` at the existing baseline (no new errors)
- [ ] 8.7 Manual: offline add/search → reconnect sync; camera/mic denied → text fallback; cross-device update; large/corrupt image handling
