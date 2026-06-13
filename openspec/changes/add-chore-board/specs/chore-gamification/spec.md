## ADDED Requirements

### Requirement: Automatic point calculation
The system SHALL calculate a chore's points automatically from its effort, pain level, and frequency (`points = effort + pain + frequency` mapped to small integers) and SHALL display the resulting points to the user before the chore is saved or assigned.

#### Scenario: Points shown before assignment
- **WHEN** a member sets a chore's effort, pain, and frequency in the add form
- **THEN** the calculated points are shown live before saving

#### Scenario: Higher pain/effort yields more points
- **WHEN** two chores differ only in pain level (higher vs lower)
- **THEN** the higher-pain chore is awarded more points

### Requirement: Leaderboards (weekly / monthly / lifetime)
The system SHALL present leaderboards ranking family members by points earned within the selected window — this week, this month, and lifetime — updating in real time as completions are logged, and highlighting the top performer. Lifetime points SHALL accumulate; window leaderboards reflect only that window.

#### Scenario: Real-time update after completion
- **WHEN** a completion is logged
- **THEN** the relevant leaderboards re-rank without a manual refresh

#### Scenario: Weekly window excludes older points
- **WHEN** viewing the weekly leaderboard
- **THEN** only points earned in the current week are counted, while the lifetime board still includes them

### Requirement: Levels and progress
The system SHALL derive a member's level from their lifetime points using fixed thresholds, show a progress bar toward the next level, and celebrate in-app when a member levels up. Levels MUST NOT decrease when reward points are redeemed.

#### Scenario: Progress bar reflects points
- **WHEN** a member has lifetime points between two thresholds
- **THEN** the progress bar shows progress toward the next level

#### Scenario: Level-up celebration
- **WHEN** a completion pushes a member past a level threshold
- **THEN** an in-app level-up celebration is shown

#### Scenario: Redeeming does not lower level
- **WHEN** a member redeems a reward
- **THEN** their level and leaderboard standing are unchanged

### Requirement: Rewards and redemption
The system SHALL let the family define rewards with a points cost and SHALL let a member redeem a reward when their spendable balance (lifetime earned minus already redeemed) covers the cost, recording the redemption.

#### Scenario: Define a reward
- **WHEN** a member creates a reward with a name and point cost
- **THEN** it appears in the family's reward list

#### Scenario: Redeem with enough points
- **WHEN** a member redeems a reward they can afford
- **THEN** a redemption is recorded and their spendable balance decreases by the cost

#### Scenario: Cannot overspend
- **WHEN** a member tries to redeem a reward costing more than their spendable balance
- **THEN** the redemption is blocked with a clear message

### Requirement: Automatic badges (MVP+)
The system SHALL award a small set of badges automatically from completion history (e.g. a dishes milestone, a mental-load milestone) and display them on the member's profile. The badge set SHALL be intentionally small to avoid clutter.

#### Scenario: Badge earned from history
- **WHEN** a member's completions meet a badge's rule
- **THEN** that badge appears on their profile automatically
