## Context

Family Hub is a web app (Expo for Web, react-native-web, Firebase JS SDK, Redux Toolkit, TS strict). Data is family-scoped under `families/{familyId}/…` with real-time `onSnapshot` subscriptions, access enforced by `firestore.rules`. **Members** can be account holders (`uid` set) or **tracked-only** (kids/others, `uid: null`). Authorship helpers (`withAuthorship`/`withUpdate`) stamp `createdBy/updatedBy/timestamps`. Events already model recurrence (`RecurrenceRule`). There are **no Cloud Functions**; week/month key helpers exist in `spendingInsights`. This change adds a chore board whose real value is *motivation* (gamification) and *fairness visibility*, while staying simple and friendly per the spec's constraints.

## Goals / Non-Goals

**Goals**
- Define recurring chores with gamification tags and an auto-calculated, pre-visible point value.
- Log completions (on behalf of any member, including kids) with stable point/category snapshots.
- Weekly/monthly/lifetime leaderboards, levels with progress, and redeemable rewards — all real-time, client-computed.
- Make workload **fairness** visible by category and flag weekly imbalance.
- Ship a seed catalog of rift-causing physical + **mental-load** chores.

**Non-Goals**
- Cloud Functions / server jobs (no real "weekly reset" cron; windows are computed). 
- Push notifications for level-ups/imbalance (in-app only for MVP; FCM later).
- Auto-detected "missed chore" penalties and generated due-instances (optional in spec → Phase 2).
- Team-vs-team, streaks, smart rotation (spec's "Advanced/Future").
- Heavy/over-tuned scoring or a large badge set (spec explicitly warns against both).

## Decisions

### D1 — Two record types: chore *definitions* vs *completions*
- `chores/{id}`: the recurring definition — `name`, `category` (`cleaning|cooking|errands|mental`), `taskType` (`physical|mental`), `frequency` (`daily|weekly`), `painLevel` (`low|medium|high`), `effort` (`low|medium|high`), computed `points`, optional default `assigneeMemberId`, `active`, authorship.
- `choreCompletions/{id}`: an event log — `choreId`, snapshots (`choreName`, `category`, `points`), `memberId` (who earned), `completedBy` (uid who logged it), `completedAt` (ISO), `weekKey`, `monthKey`.
- *Why:* leaderboards/fairness/levels are all aggregations over the immutable completion log; snapshots keep history stable even if a chore's points later change or it's deleted.

### D2 — Points formula (simple, pre-visible, no manual override)
`src/utils/chorePoints.ts`: `points = effortPts + painPts + cadencePts` where each tag maps to a small integer (e.g. effort low/med/high = 2/4/6, pain = 1/4/7, cadence +2), tuned so the spec's examples land in range (Dishes ≈ 5, Bathroom ≈ 15, Mental load ≈ 11–12). Computed on create/edit, **stored** on the chore, and **shown live** in the add form before saving. Points are **purely formula-driven — there is no manual override.**
- *Why:* deterministic and explainable (spec constraint); crucially, removing hand-editing keeps the number **objective** so it can't itself become the argument ("why is yours worth more?") — the app surfaces contribution neutrally and never adjudicates. Stored value avoids drift and powers the snapshot.

### D3 — Earner = the doer (member), logger = current user
Completion records `memberId` (the member who did it, chosen in the UI; defaults to the chore's assignee or the current user's member) and `completedBy` (the signed-in uid). This lets a parent log a kid's chore so **login-less members still earn points**.
- *Why:* the family includes tracked members; tying points to login would exclude kids, the exact audience for motivation.

### D4 — Client-side aggregation, real-time, no backend
Leaderboard/levels/fairness are pure selectors over the live `choreCompletions` subscription. "Weekly/monthly" = filter by `weekKey`/`monthKey` (reusing `spendingInsights` helpers); "lifetime" = all. Real-time updates come for free from `onSnapshot`.
- *Why:* matches the no-CF architecture and "updates instantly" requirement; volumes are tiny (a family's completions).
- *Scale note:* completions grow unbounded over time; acceptable for a household, and can be capped/archived later if needed (logged, not silently truncated).

### D5 — Levels from lifetime points; rewards from a separate spendable balance
- **Level** = function of lifetime earned points (thresholds 0–50, 50–150, 150–300, … in `src/utils/levels.ts`); leaderboard uses earned-in-window. Neither is reduced by spending.
- **Rewards** spend from a **separate wallet** = lifetime earned − total redeemed. Redeeming writes a `rewardRedemptions` record; it does **not** touch leaderboard/level.
- *Why:* avoids the classic conflict where redeeming a reward tanks your rank; keeps "progress" monotonic and motivating. (Documented as a deliberate model choice to confirm.)

### D6 — Level-up & imbalance signalled in-app
Level-up is detected client-side by comparing the member's level before/after a completion → celebratory toast/modal. Imbalance = compute each member's share of total (and per-category) points over the current week; if the top share exceeds a threshold (e.g. one member > ~65% with ≥2 active members), show a friendly banner.
- *Why:* no FCM/server needed for MVP; framing stays supportive, not accusatory (spec: avoid toxicity).

### D7 — Badges: small, automatic, derived (MVP+)
A handful of rule functions over completion history (e.g. *Dish Master* = 10 dish completions; *Invisible Champion* = N mental-load completions). Computed on the fly for the profile; no storage needed.
- *Why:* satisfies the optional badge requirement without a badge-state machine or "too many badges" (spec constraint).

### D8 — Seed catalog incl. mental load, and how mental load is quantified
`src/utils/choreCatalog.ts`: curated default chores spanning all four categories, explicitly including mental-load items (meal planning, paying bills, remembering/booking appointments, organizing schedules) with default tags → points via D2. Offered on first open / empty state; a family can add custom chores too.

**Quantifying mental load** (the spec's hard part) uses three moves so invisible cognitive work earns points like any chore:
1. **Make it discrete & loggable** — model ongoing cognitive work as a *recurring act you check off* on a cadence ("Planned this week's meals" weekly, "Paid the bills" monthly), since a continuous worry can't be "completed".
2. **Score it on the pain axis, not effort** — mental load's defining trait is stress + chronic unacknowledgement, so it ranks via `painLevel: high`, which is exactly why meal planning lands ~12 (≈ grocery shopping) despite low physical effort. That makes the invisible *count*.
3. **`taskType: mental`** drives the fairness view's mental-load category so it's tracked separately even when point values resemble physical chores.

- *Why:* the user's core ask — surface the rift-causing, invisible work and price it fairly. Honest framing: any value is a **family convention, not objective truth**; its worth is making the work visible and discussable, and the no-override rule keeps the number itself from becoming a dispute.

## Risks / Trade-offs

- **Gamification → toxicity** → friendly framing, highlight effort not just rank, no public shaming; imbalance copy is supportive ("Want to rebalance?"). 
- **Scoring feels arbitrary** → keep the formula visible and explainable; deliberately **no manual override**, so the number stays objective and can't itself become the argument. Tune the weights centrally if a family finds them off.
- **App can't resolve the conflict, only surface it** → fairness/imbalance views are **descriptive, not prescriptive**: they show shares neutrally and suggest ("want to rebalance?"), never assign blame or auto-reassign. Behaviour change is the family's; the app's job is visibility.
- **Completion log growth** → fine at household scale; note an archive path rather than silently capping.
- **Counter/aggregation correctness** → derive from the immutable log (no counters to drift); snapshots protect history.
- **"Weekly reset" expectation** → it's a window filter, not a wipe; lifetime always accumulates. Make this explicit in UI copy.
- **Missed-chore penalties** need scheduled due-instances → deferred; MVP rewards doing, doesn't punish not-doing (also healthier psychologically).

## Migration Plan

Additive: new collections + rules; optional member-doc cache fields default to derived values. Deploy = ship `firestore.rules` then the web build; seed catalog is offered lazily (no backfill). Rollback = hide the Chores tab / revert; data is isolated and harmless. No existing feature changes.

## Open Questions

- Exact point weights and level thresholds — start from D2/D5 defaults tuned to the spec examples; adjust *centrally* after real use (no per-chore override).
- Badge set breadth for v1 (recommend ~4–6 to avoid clutter).

## Resolved (per product owner)
- **Earner = doer** chosen at completion (kids included); chore still has a default assignee. ✓
- **Rewards** spend a separate wallet; rank/level never drop. ✓
- **No penalties** for missed chores (motivate, don't punish). ✓
- **No manual points override** — points are objective/auto-only to avoid disputes. ✓
- **Mental load** quantified via discrete recurring acts + pain-weighted scoring + `taskType: mental` (see D8). ✓
