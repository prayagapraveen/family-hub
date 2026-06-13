## Why

Recurring chores — and especially the invisible "mental load" — are a top source of friction between partners. Most chore apps fail because they *track* tasks but don't *motivate* them. Family Hub already has the shared family, members (including login-less kids), and real-time data plumbing; adding a **Chore Board with gamification** turns chores into something people *want* to do (points, levels, rewards) while making **fairness visible** (who actually does what, by category) to defuse arguments.

## What Changes

- **New "Chores" section** (tab/stack) to define recurring chores, assign/own them, and log completions — family-scoped, real-time.
- **Chore model with gamification tags**: `category` (cleaning / cooking / errands / mental), `type` (physical / mental), `frequency` (daily / weekly), `painLevel` (low / med / high), `effort`, and an **auto-calculated `points`** = effort + pain + frequency, **shown before assignment**.
- **Seed catalog** of common, repetitive, rift-causing chores (dishes, laundry, bathroom, groceries, trash) **plus mental-load tasks** (meal planning, paying bills, remembering appointments, scheduling) with sensible default points — directly addressing partner conflict.
- **Completion tracking**: any member's chore can be marked done (logged by an account holder on behalf of the doer, so kids count); each completion stores a points/category snapshot for stable history.
- **Leaderboard** (weekly / monthly / lifetime), ranked by points earned in the window, updating in real time, top performer highlighted — framed **friendly, not competitive**.
- **Levels & progress** derived from lifetime points, with a progress bar and an in-app level-up celebration.
- **Rewards**: family-defined rewards with a points cost (e.g. choose movie, dinner choice, skip-chore pass) and redemption from a **spendable balance** (separate from leaderboard/level points).
- **Fairness & imbalance**: per-member category distribution ("you did 70% of cleaning, 20% of mental load") and a **weekly imbalance banner** when one person is overburdened.
- **Badges (MVP+)**: a small automatic badge set (e.g. Dish Master, Invisible Champion) shown on a member's profile.

## Capabilities

### New Capabilities
- `chore-board`: define recurring chores with gamification tags, assign/own them, log completions, and surface workload distribution by category with imbalance detection.
- `chore-gamification`: automatic point calculation, weekly/monthly/lifetime leaderboards, level progression, rewards with point redemption, and (MVP+) automatic badges.

### Modified Capabilities
<!-- None as deltas: prior changes aren't synced into openspec/specs/; reuse of family/members/authorship is covered in design.md. -->

## Impact

- **New code**: `src/types/chore.ts`; services `choreService.ts`, `choreCompletionService.ts`, `rewardService.ts`; slices `choreSlice.ts`, `gamificationSlice.ts` (or selectors over completions); `src/utils/chorePoints.ts` (formula) + `src/utils/choreCatalog.ts` (seed); `src/utils/leaderboard.ts` + `src/utils/choreFairness.ts`; screens under `src/screens/Chores/*`; `ChoresStackNavigator` + tab entry; i18n keys in all five locales.
- **New Firestore collections** (under `families/{familyId}`): `chores`, `choreCompletions`, `rewards`, `rewardRedemptions`; rules extended (family-member access). Member docs may cache `lifetimePoints`/`level` (optional; otherwise derived).
- **Reused, not rebuilt**: family + members (incl. tracked/login-less), `withAuthorship`/`withUpdate`, real-time subscription pattern, `RecurrenceRule` concept from events, i18n + `validation.ts`, `confirmDestructive`, `ResponsiveContainer`, `date-fns` + `getDateFnsLocale`, week/month key helpers from `spendingInsights`.
- **No backend**: leaderboards/levels/fairness/badges are computed **client-side** over the live completions feed; "weekly reset" is a date-window filter, not a server job. Level-up alerts are in-app (FCM push deferred).
- **No new paid services / models**; web-first (existing platform). No breaking changes to existing features.
