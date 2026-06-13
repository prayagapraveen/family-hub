## Why

Families constantly lose track of *where things live* — passports, spare keys, documents, seasonal items. Family Hub already manages a shared calendar, shopping, and spending for one household; a **"LogStuff"** section extends that shared brain to **where important items are kept**, findable in seconds by any member, via text, photo, or voice, and reliable offline. It reuses the existing family/auth/invitation foundation, so the new work is the item store, media, search, offline hardening, a consent gate, and a freemium cap.

## What Changes

- **New "LogStuff" section** (a tab/stack) to add, view, search, edit, and delete household items, scoped to the family.
- **Item model**: required `name` + `location` (text); optional `description`, **photo(s)**, and a **voice note** with an optional searchable caption. Carries `createdBy`/`updatedBy`/timestamps (existing authorship helpers) → "last updated by".
- **Capture**: photo via browser camera/file picker with **mandatory client-side compression + thumbnail** (cost + the <2s add target); short voice recording stored as audio. Auto-transcription (Web Speech) is **deferred**; MVP search uses the manual caption.
- **Search**: instant **client-side keyword search** over the family's synced items (name, location, description, voice caption).
- **Media storage**: introduce **Firebase Storage** (first use in the app), family-scoped, with **Storage rules** enforcing per-family access, file-size, and content-type limits.
- **Offline-first + sync**: enable **Firestore persistent local cache** so add/view/search work offline and sync on reconnect; add `version` + `device_id` for conflict visibility; **last-write-wins** (Firestore default).
- **Freemium quota (per family)**: free families capped at **5 items** and a voice limit, enforced **client-side + a counter-in-rules** (`family.itemCount`); a `plan` field gates the cap. **BREAKING for data shape only**: adds counters to the family doc (additive, defaulted).
- **Consent enforcement (§6.2)**: a first-run **consent gate**; Analytics/FCM must not initialize or send before consent. Tightens the existing lazy `analyticsService` and `AppInitializer` notification registration.
- **Trust signals & onboarding**: show "Last updated by"; onboarding suggestions (passport, keys, documents); soft-delete (recoverable) with later hard-delete.

## Capabilities

### New Capabilities
- `stuff-locator`: the household-item memory — add/capture (text, compressed photo, voice), instant client-side search, view/edit/soft-delete, offline-first behaviour, per-family freemium quota, and trust signals, all family-scoped.
- `privacy-consent`: a consent gate that blocks non-essential data processing (Analytics, push token registration) until the user consents, plus explicit per-family data isolation as a stated requirement.

### Modified Capabilities
<!-- None as deltas: prior changes (multi-user-families, etc.) are not synced into openspec/specs/, so auth/family/invitation reuse is described in design.md rather than as a delta. -->

## Impact

- **New dependencies/infra**: Firebase **Storage** (`firebase/storage`) + `storage` rules; **Firestore offline cache** (`persistentLocalCache` in `initializeFirestore`). Storage is the only new cost surface — negligible under the free tier given the 5-item free cap and client compression.
- **New code**: `src/types/stuff.ts`; `src/services/firebase/stuffService.ts` (+ a media/upload helper with compression); `src/store/slices/stuffSlice.ts`; `src/screens/Stuff/*` (list/search, add-edit, detail); a `StuffStackNavigator` + tab entry; a consent screen/banner + `consentSlice` (or settings flag); i18n keys in all five locales.
- **Modified code**: `src/services/firebase/app.ts` (Storage + offline cache); `firestore.rules` (stuff collection + `itemCount` counter checks) and a new `storage.rules`; `src/services/analyticsService.ts` + `AppInitializer` (consent gating); family doc gains `plan`, `itemCount`, optional `voiceCount`.
- **Reused, not rebuilt**: auth (email/Google), family creation, invitations/join codes, members & "account holder vs tracked", `withAuthorship`/`withUpdate`, `confirmDestructive`, `ResponsiveContainer`, i18n + `validation.ts`.
- **Platform**: web-first (camera/mic via browser APIs, guarded by `Platform.OS === 'web'`). Native iOS/Android is a **non-goal** of this change.
- **No breaking behaviour** for existing features; all additions are new collections/fields with safe defaults.
