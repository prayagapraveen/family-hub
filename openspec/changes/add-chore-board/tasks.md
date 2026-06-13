## 1. Model, points, catalog

- [x] 1.1 `src/types/chore.ts`: `Chore` (name, category, taskType, frequency, painLevel, effort, points, assigneeMemberId?, active, authorship), `ChoreCompletion` (choreId, snapshots, memberId, completedBy, completedAt, weekKey, monthKey), `Reward`, `RewardRedemption`, and the tag enums
- [x] 1.2 `src/utils/chorePoints.ts`: `calcPoints({effort,painLevel,frequency})` with small-integer maps tuned to the spec examples (Dishes ≈ 5, Bathroom ≈ 15, Mental ≈ 12); pure + unit-tested
- [x] 1.3 `src/utils/choreCatalog.ts`: curated default chores across all 4 categories incl. mental-load items, with default tags (points derived via 1.2)
- [x] 1.4 `src/utils/levels.ts`: level thresholds + `levelForPoints(pts)` and `progressToNext(pts)`

## 2. Services & rules

- [x] 2.1 `choreService.ts`: subscribe/add/update/soft-archive chores (compute+store points via 1.2), reuse `withAuthorship`/`withUpdate`
- [x] 2.2 `choreCompletionService.ts`: subscribe + add completion (write snapshots + `weekKey`/`monthKey` via `spendingInsights` helpers)
- [x] 2.3 `rewardService.ts`: subscribe/add/remove rewards; record redemptions
- [x] 2.4 Extend `firestore.rules` for `chores`, `choreCompletions`, `rewards`, `rewardRedemptions` (family-member read/write; completions immutable once written where practical)

## 3. State & aggregation selectors

- [x] 3.1 `choreSlice.ts` (chores) + `gamificationSlice.ts` or selectors (completions, rewards, redemptions); subscribe in `AppInitializer` once `familyId` is known
- [x] 3.2 `src/utils/leaderboard.ts`: rank members by points in window (week/month/lifetime) from completions
- [x] 3.3 `src/utils/choreFairness.ts`: per-member overall + per-category share for a window; imbalance detector (threshold, ≥2 active members)
- [x] 3.4 Spendable-balance selector (lifetime earned − redeemed) and per-member lifetime/level

## 4. Screens & navigation

- [x] 4.1 `ChoresStackNavigator` + tab entry (responsive), localized titles
- [x] 4.2 Board screen: list active chores with owner + points; "mark done" (pick doer) ; FAB add; empty-state offers the seed catalog
- [x] 4.3 Add/Edit chore screen: name, category, taskType, frequency, pain, effort; **live points preview** (auto-only, no manual override); assignee picker
- [x] 4.4 Leaderboard screen: week/month/lifetime toggle, ranked members, top-performer highlight, real-time
- [x] 4.5 Member progress: level + progress bar; badges from history; level-up celebration on completion
- [x] 4.6 Fairness view: category distribution percentages + friendly imbalance banner
- [x] 4.7 Rewards screen: list/add rewards, show spendable balance, redeem (blocked when unaffordable, `confirmDestructive` for irreversible redeem)

## 5. Badges

- [x] 5.1 `src/utils/badges.ts`: ~4–6 rule functions over completion history (e.g. Dish Master, Laundry Hero, Invisible Champion); render on profile

## 6. Localization

- [x] 6.1 Add Chores/gamification strings to `en.json` and translate into `de/fr/it/es`; keep key-parity test green (category/level/badge labels, imbalance copy, reward UI)

## 7. Tests & verification

- [x] 7.1 Unit: `calcPoints` (example table within range; higher pain ⇒ more points), `levelForPoints`/`progressToNext`
- [x] 7.2 Unit: leaderboard ranking + window filtering; fairness percentages + imbalance threshold (balanced vs skewed)
- [x] 7.3 Unit: spendable balance + redemption guard (cannot overspend; redemption doesn't change level/leaderboard)
- [x] 7.4 Unit: badge rules trigger from history
- [x] 7.5 `npm test` + locale parity green; `npm run type-check` at the existing baseline (no new errors)
- [ ] 7.6 Manual: log completions across members → leaderboards/level/fairness update live; redeem a reward; verify friendly imbalance copy and login-less member earning
