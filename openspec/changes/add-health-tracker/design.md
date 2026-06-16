## Context

Family Hub is a web-first app (Expo Web, react-native-web, Firebase, Redux, TS strict). Data is family-scoped under `families/{familyId}/…` and **all family members can read it** (catch-all rule) — fine for chores/wishes, wrong for health. There's a separate **owner-only** rule on `users/{uid}` (and its subcollections). Members can be account-holders (`uid`) or login-less. There is **no chart library** and **no Google Fit/Health Connect access on web** (Health Connect is Android-native; the Fit REST API is sunsetting). This change adds health tracking that is trustworthy and honest about those constraints.

## Goals / Non-Goals

**Goals**
- Manual logging of weight, BP, blood sugar — timestamped, multiple/day, editable/deletable, **private to the owner**.
- Per-member height profile (latest + optional history), optional age/gender, private.
- Weight trend (weekly/monthly) with min/max/trend; recent BP & sugar lists.
- **Steps**: manual daily entry, shared within the family, with a steps comparison/leaderboard.
- A persistent medical disclaimer; source shown per entry.

**Non-Goals**
- Medical advice, diagnosis, alerts/recommendations, advanced analytics (spec exclusions).
- Google Fit / Health Connect auto-sync (not possible on web / API sunsetting) — manual steps for MVP; device sync deferred (roadmap).
- A true SVG line chart (no chart lib) — a dependency-free trend chart for MVP.
- Private health for login-less kids (needs a guardian-managed model) — account holders only in MVP; steps work for everyone.
- Client-side E2E encryption — rely on Firebase at-rest + TLS + owner-only rules (as elsewhere).

## Decisions

### D1 — Privacy via storage location + a dedicated owner-write rule for sharing
The family collection is readable AND writable by *all* members (broad catch-all), so **unshared health cannot live there**, and a *shared* snapshot placed there couldn't be protected from edits. Therefore:
- **Source of truth (private):** weight/BP/sugar under `users/{uid}/health/{id}`; profile + a `shareHealth` pref (`{ weight, bp, sugar }`, default all false) on `users/{uid}`. Owner-only read+write by the existing `users/{uid}` rule. Family can neither read nor write it.
- **Opt-in shared snapshot:** stored in a **dedicated top-level location with its own rule, outside the family catch-all's reach**: `sharedHealth/{familyId}/{ownerUid}`. When a user enables sharing for a metric, the app writes a compact snapshot (shared types' latest value + optional small weight series) here; disabling prunes/empties it.
- **Steps:** `families/{familyId}/steps/{id}` — shared by default (activity).

**New rule (additive — does not touch existing rules):**
```
match /sharedHealth/{familyId}/{ownerUid} {
  allow read:  if isInFamily(familyId);              // any family member can VIEW
  allow write: if isInFamily(familyId)
               && request.auth.uid == ownerUid;       // only the owner can EDIT
}
```
- *Why:* this gives exactly the desired behaviour — **shared health is read-only to the rest of the family; only the owner can create/edit/delete their own.** Because it lives outside `families/{familyId}/…`, the broad family catch-all never applies, so the strict owner-write rule is authoritative (no "permissive union" problem). Unshared data still physically never leaves `users/{uid}`.

### D2 — Health entry model
`HealthEntry`: `metricType` (`weight|bp|sugar`), `value` (number), `valueSecondary` (number|null — BP diastolic), `unit`, `at` (ISO datetime), `source` (`manual|device`), authorship. Stored per-user. **Steps** are a separate shape: `StepEntry` { `memberId`, `date` (yyyy-MM-dd), `count`, `source` } family-scoped, **one per member per day** (upsert by `${memberId}_${date}` doc id) so a day's count is editable, not duplicated.
- *Why:* matches the spec's `value`/`value_secondary`/`source`; steps-per-day upsert keeps the leaderboard clean and refreshable.

### D3 — Steps: manual now, device later
MVP: manual step entry + edit (today + per-day). "Manual refresh" = re-enter. Google Fit/Health Connect integration is deferred until a native build exists; the `source` field and per-day model are ready for it.
- *Why:* honest — no dead device button on web; the data model already accommodates a future `source: 'device'` sync.

### D4 — Charts without a dependency
Build small **View-based** charts: a **bar/column trend** for weight (each reading scaled within min/max of the window) shown with explicit **min / max / Δtrend** text, and a **bar chart** for daily steps. No SVG/chart lib.
- *Why:* zero new deps, web-safe, renders <1s for a household's data. A polished SVG **line** chart (react-native-svg) is a noted later enhancement; the spec's intent (see the trend, min/max) is met now.

### D5 — Pure stats helpers
`src/utils/healthStats.ts`: filter a metric to a window (week/month), compute min/max/first/last/trend, weekly step totals, and chart scaling — all pure and unit-tested. UI just renders.

### D6 — Family overview: steps + opted-in metrics only
The family view shows the steps leaderboard (today/week) plus, per member, **only metrics present in their `sharedHealth/{uid}` snapshot** — i.e. only what they chose to share. Members who share nothing show steps only. Private (unshared) weight/BP/sugar never appear. Names/avatars via `resolveAttendee`.

### D7 — Keeping the snapshot in sync
On logging/editing/deleting a private metric, if that type is currently shared, the service recomputes the snapshot's latest value for that type and writes `sharedHealth/{uid}`. Toggling a type off prunes it from the snapshot. Kept simple: snapshot holds latest value(s) (+ small recent weight series), recomputed from the owner's own data — no fan-out.

### D7 — Disclaimer + transparency
A persistent, dismissible-per-session banner on the Health dashboard: "general tracking only, not medical advice." Each entry shows its `source` (manual/device). Consent for device access is moot until D3 lands.

## Risks / Trade-offs

- **Privacy mistake = serious** → private metrics live *only* under `users/{uid}`; they are never written to or read from a family collection. Code review + a rules test (emulator, if available) to confirm a non-owner can't read them.
- **"Encrypt health data"** → Firebase provides at-rest + TLS; owner-only rules gate access. Documented; not zero-knowledge E2E (a much larger lift).
- **Offline logging** → Firestore queues writes during a session and syncs on reconnect by default; true cross-reload offline needs the persistent cache (a separate, deferred item).
- **Device-sync expectation** → UI/roadmap make clear steps are manual for now; no fake "Connect Google Fit" affordance.
- **Tab count** → this is the 9th tab; the owner accepts it for now and a tab/UI re-org is planned separately.
- **Login-less kids' private metrics** → out of MVP (no uid to scope to); their steps still work.

## Migration Plan

Additive: new `users/{uid}/health` + profile fields, new `families/{familyId}/steps`, new tab. Existing owner-only and family rules already cover both — **no rules change**. Deploy = ship the web build. Rollback = hide the Health tab / revert; data is isolated. No existing feature changes.

## Open Questions
- Units: kg + mg/dL + cm assumed (Swiss/EU). Add lb/mmol/L toggles later? (MVP: metric units.)
- Weight chart: ship the View-based trend now; add an `react-native-svg` line chart later — acceptable?
- Should a guardian be able to track a login-less child's private metrics (Phase 2 model)?
