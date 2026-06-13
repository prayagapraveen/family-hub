## Context

Family Hub is a web app (React Native + Expo for Web, `react-native-web`, Metro), TypeScript strict, Redux Toolkit, Firebase JS SDK. Data is family-scoped under `families/{familyId}/…` with access enforced by `firestore.rules` (`isInFamily`). Auth (email/Google), family creation, invitations/join codes, members (account-holder vs tracked), and authorship helpers (`withAuthorship`/`withUpdate`) already exist and are reused wholesale. The app currently stores **no media** (even scanned bills are parsed to text and discarded), has **no Firestore offline cache** configured, **no Storage**, **no consent gate** (Analytics inits lazily on first `logEvent`), and **no `role`/`plan`** fields.

LogStuff adds a shared, searchable "where is it?" store. The hard parts for *this* stack are: media (new Storage surface + cost control), offline-first, quota enforcement without a backend, and consent gating.

## Goals / Non-Goals

**Goals**
- Add/search/view/edit/soft-delete household items, family-scoped, with text + compressed photos + a voice note.
- Instant client-side keyword search (name, location, description, voice caption).
- Offline add/view/search; auto-sync on reconnect; last-write-wins with conflict visibility.
- Per-family freemium cap (5 items) enforced client + counter-in-rules; voice size/type enforced in Storage rules.
- Consent gate: no Analytics / push-token registration before consent.
- Trust signals ("last updated by"), onboarding suggestions, soft delete.

**Non-Goals**
- Native iOS/Android builds (web-first; camera/mic via browser).
- Auto voice→text transcription, synonym/AI search, pin-on-image markers, categories, staleness alerts, task linking (Phase 2 per the spec).
- Client-side end-to-end encryption (provider-default at-rest + TLS for MVP).
- Cloud Functions / server enforcement (counter-in-rules instead; CF noted as Phase 2 hardening).
- Data export and full GDPR DSAR tooling (Phase 2; view/edit/delete are in).

## Decisions

### D1 — Data model (family-scoped, additive)
- `families/{familyId}/stuff/{itemId}`: `name`, `location`, `description?`, `photos: {path, thumbPath, w, h}[]`, `voice?: {path, durationMs, caption?}`, `searchText` (lowercased name+location+description+caption, for cheap client filter), `status: 'active'|'deleted'`, `deletedAt?`, plus `version`, `deviceId`, and authorship (`createdBy/updatedBy/createdAt/updatedAt`).
- Family doc gains `plan: 'free'|'paid'` (default `free`), `itemCount` (active items), optional `voiceCount`.
- *Why:* mirrors existing collections (events, members); `searchText` keeps search O(n) in memory without a search service.

### D2 — Media: Firebase Storage + mandatory client compression
- Path `families/{familyId}/stuff/{itemId}/{uuid}.jpg|.webm`. Upload helper compresses/resizes on-device (canvas, ~max 1280px, ~0.7 quality) and generates a small thumbnail before upload.
- **Storage rules** enforce: member-of-family only, image ≤ ~1.5 MB, audio ≤ ~1 MB and `audio/*`.
- *Why:* compression is the dominant cost/perf lever (10× swing) and protects the <2s add target; size/type in rules is true server enforcement.
- *Alternative rejected:* base64 blobs in Firestore (1 MB doc cap, bloats reads, costs more).

### D3 — Search: client-side over synced items
- The family's items are already synced locally (subscription + offline cache); search filters `searchText` in memory.
- *Why:* with the 5-item free cap and ≤~1000 paid, in-memory filter is <1 ms — meets <1s easily, no Algolia/extension, works offline.

### D4 — Offline-first via Firestore persistent cache
- Switch `initializeFirestore` to `localCache: persistentLocalCache(...)` (IndexedDB) so reads/writes/queries work offline and replay on reconnect; **last-write-wins** is Firestore's default. `version`+`deviceId` are stored for display/diagnostics and future conflict UX.
- *Why:* reuses Firestore's built-in sync instead of a custom queue; <5s cross-device is inherent.
- *Risk:* multi-tab IndexedDB → use `persistentMultipleTabManager()`.

### D5 — Freemium quota: client + counter-in-rules (per family)
- A `families/{familyId}.itemCount` counter is incremented in the **same batched write** as item creation and decremented on soft-delete. Firestore rule: `allow create: if isInFamily() && (family.plan == 'paid' || family.itemCount < FREE_ITEM_LIMIT)`. Client also blocks + shows an upgrade prompt for good UX.
- Voice limit enforced by **Storage rules** (size/type) and a client check; optional `voiceCount` counter.
- *Why:* Firestore rules can't aggregate/count documents, so a maintained counter is the only no-backend way to enforce a cap server-side. Per-family (not per-user) matches the shared-data model — one upgrade unlocks the household.
- *Trade-off:* counter can drift if writes partially fail; mitigate with batched writes and a periodic client reconcile. True atomicity → Cloud Function (Phase 2).

### D6 — Consent gate before non-essential SDKs
- A first-run consent step records `consent: { analytics: bool, at }` (persisted, e.g. in settings/AsyncStorage + user doc). `analyticsService` and `AppInitializer`'s FCM token registration check consent and **no-op until granted**. Essential auth/Firestore for core function proceed (legitimate use); analytics/marketing wait.
- *Why:* satisfies §6.2 enforcement, not just policy; the existing lazy analytics init makes this a guard, not a rewrite.

### D7 — Roles (minimal for MVP)
- Reuse existing identity: the family **creator** acts as admin (can manage plan, remove members — already partly present); other account holders are editors. A full `role` enum is **deferred**; MVP needs only "is creator/admin" for plan/upgrade and destructive family actions.
- *Why:* avoids a speculative permission system; the spec lists role-based perms as "optional."

## Risks / Trade-offs

- **Uncompressed media blows cost/perf** → compression + thumbnail is a *hard* MVP requirement, enforced by Storage size rules as a backstop.
- **Counter drift on quota** → batched writes + client reconcile; document CF as the hardening path.
- **Web Speech unavailable on iOS Safari** → ship voice as audio + manual caption; auto-transcribe is progressive enhancement later.
- **IndexedDB quirks (private mode, multi-tab)** → multi-tab manager; degrade gracefully to memory cache if persistence fails.
- **"Encryption at rest" expectation** → document clearly that MVP relies on Firebase/Google-managed at-rest + TLS and rule-based isolation, **not** zero-knowledge E2E; set that expectation with the user.
- **Sensitive data (home layouts/locations)** → strict per-family Storage + Firestore rules; no public URLs (use authenticated download URLs / short-lived tokens).

## Migration Plan

Additive: new collection, new family-doc fields (defaulted: `plan='free'`, `itemCount=0`), new Storage bucket usage, new rules. Deploy = ship rules (`firestore.rules` + `storage.rules`) then the web build. No backfill needed (no existing items). Rollback = hide the LogStuff tab / revert; data is isolated and harmless if left. Enabling `persistentLocalCache` is backward-compatible.

## Open Questions

- Exact free limits (items = 5 agreed; voice count/length, photos-per-item free vs paid) — finalize numbers in tasks.
- Soft-delete retention window before hard delete (spec's "X days") — pick a value (e.g. 30 days) and whether hard-delete is manual (MVP) or scheduled (needs CF, Phase 2).
- Whether the consent gate is its own screen in onboarding or a dismissible banner on first run.
