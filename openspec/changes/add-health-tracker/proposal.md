## Why

You asked whether a health tracker belongs in Family Hub. **Verdict: yes, it fits — with two real caveats to design around, not ignore.** It belongs because the app is already the family's shared-coordination hub (members, real-time, calendar), and family wellbeing — kids' growth, a parent's BP/sugar, a friendly step contest — is squarely "family coordination." Steps comparison is a proven engagement driver. The caveats:

1. **Privacy is the opposite of the rest of the app, so it's owner-controlled.** Everything else here is *family-shared*; health is *personal*. Metrics are **private by default**, and each user can **opt in to share specific metric types** (weight / BP / sugar) with the family — beneficial when a family wants to support each other's health, but never forced. Mechanism: the owner's full data lives under their own `users/{uid}` (owner-only by rule); when they enable sharing, a **snapshot is published** to a family-readable place. Unshared data never leaves the owner. Steps are shared by default (activity, low-sensitivity).
2. **Google Fit / Health Connect won't work on the current web app.** Health Connect is **Android-native only** (no web), and the Google Fit REST API is **being shut down** — so automatic step sync is **not viable now**. MVP must use **manual step entry**, with device sync deferred to a future native build. Pretending otherwise would ship a dead button.

So this proposal implements the *trustworthy core* (manual logging, private-by-storage metrics, weight trend, shared step comparison, a clear medical disclaimer) and is honest about device sync.

## What Changes

- **New "Health" tab** (placed **before Wishes**, per your call): a personal dashboard + a family steps comparison.
- **Per-member health profile**: height (latest, with optional history), optional age/gender — stored privately under the owner.
- **Manual metric logging**: Weight (kg), Blood Pressure (systolic/diastolic), Blood Sugar (mg/dL) — timestamped, multiple per day, editable/deletable. **Private by default.**
- **Opt-in family sharing**: a per-metric toggle ("share my weight / BP / sugar with the family"). When on, the latest reading (and trend) is published to a family-readable snapshot so others can see that member's status; turning it off removes the snapshot. Default off.
- **Weight trend** (core): a compact, dependency-free trend chart (weekly/monthly) with **min / max / trend**. (A polished SVG line chart is a later enhancement.)
- **BP & Sugar**: recent-readings list with latest value (simple, per spec).
- **Steps**: **manual** daily entry for now (today's count + weekly total, bar chart); **shared at family level** for a **steps leaderboard** (Dad 8.5k · Mum 6.2k · Kid 9k). Google Fit/Health Connect auto-sync is explicitly **deferred** (recorded in `docs/health-tracker-roadmap.md`).
- **Family health overview**: a family view showing the steps comparison plus, for each member, **only the metrics they chose to share** (nothing for those who keep things private).
- **Privacy & disclaimer**: unshared metrics never leave the owner's scope; sharing is explicit and reversible; a persistent "general tracking only, not medical advice" disclaimer; source (manual/device) shown on entries.

## Capabilities

### New Capabilities
- `health-tracking`: per-member health profile + manual logging of weight/BP/sugar (timestamped, editable), a weight trend with min/max, recent BP/sugar lists, a medical disclaimer — **private by default with per-metric opt-in family sharing** and a family overview of shared metrics.
- `steps-activity`: manual daily step logging shared within the family, with today/weekly views and a family steps comparison; device (Google Fit/Health Connect) sync deferred.

### Modified Capabilities
<!-- None as deltas: prior changes aren't synced into openspec/specs/; reuse is described in design.md. -->

## Impact

- **New code**: `src/types/health.ts`; `src/services/firebase/healthService.ts` (user-scoped private metrics) + `stepsService.ts` (family-scoped); `src/store/slices/healthSlice.ts`; `src/utils/healthStats.ts` (trend/min/max/weekly aggregation, pure) + a small View-based chart component; `src/screens/Health/*` (dashboard, log entry, steps/family); `HealthStackNavigator` + `HealthTab`; i18n in all five locales; `docs/health-tracker-roadmap.md`.
- **Firestore**: **private** metrics + profile + a `shareHealth` preference under `users/{uid}` (existing owner-only rule); **steps** under `families/{familyId}/steps/{id}`; an opt-in **shared snapshot** under a dedicated **`sharedHealth/{familyId}/{ownerUid}`** with **one new rule** — family-**read**, owner-**write** — so shared health is read-only to other members and only the owner can edit it. The new rule is additive (doesn't change existing rules).
- **Reused, not rebuilt**: members + `resolveAttendee`, authorship, `confirmDestructive`, `ResponsiveContainer`, i18n, date-fns + week/month key helpers, real-time subscriptions.
- **No chart dependency** added (View-based charts); **no Google Fit dependency** (deferred). No paid services. Web-first.
- **Scope limit**: private metrics are for **account holders** (a `uid` is required for owner-private storage); guardian-managed metrics for login-less kids are deferred. Steps work for any member.
- **No breaking changes**: new tab + new collections/fields only.
