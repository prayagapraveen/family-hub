## ADDED Requirements

### Requirement: Define a recurring chore with gamification tags
The system SHALL let a family member create a chore with a name, a `category` (cleaning / cooking / errands / mental), a `taskType` (physical / mental), a `frequency` (daily / weekly), a `painLevel` (low / medium / high), and an `effort`. Each chore SHALL carry an auto-calculated `points` value (see chore-gamification) and SHALL be scoped to the family with authorship recorded.

#### Scenario: Create a chore
- **WHEN** a member fills the chore fields and saves
- **THEN** the chore is stored for the family with its tags, computed points, and creator recorded

#### Scenario: Name required
- **WHEN** a member tries to save a chore with an empty name
- **THEN** the save is blocked with a clear validation message

### Requirement: Seed catalog of common and mental-load chores
The system SHALL offer a curated catalog of common repetitive chores spanning all four categories, explicitly including mental-load tasks (e.g. meal planning, paying bills, remembering/booking appointments), each with sensible default tags and points, to seed first use.

#### Scenario: Empty board offers the catalog
- **WHEN** a member opens an empty Chore Board
- **THEN** catalog chores (including mental-load items) are offered for one-tap adding

### Requirement: Assign and own chores
The system SHALL let a chore have an optional default assignee (any family member, including a login-less tracked member) and SHALL display current ownership on the board.

#### Scenario: Assign to a tracked member
- **WHEN** a chore is assigned to a child who has no login
- **THEN** the chore shows that child as owner and their completions earn points for them

### Requirement: Log chore completion
The system SHALL let a signed-in member mark a chore complete on behalf of the doer, recording the earning member, the logging user, the completion time, and stable snapshots of the chore's name, category, and points.

#### Scenario: Complete a chore
- **WHEN** a member marks a chore done and selects who did it
- **THEN** a completion record is created with the points/category snapshot and appears in real time for the family

#### Scenario: History stays stable after edits
- **WHEN** a chore's points are later changed or the chore is deleted
- **THEN** existing completion records keep their original snapshot values

### Requirement: Workload distribution by category
The system SHALL show, per member, the share of completed work overall and by category, expressed as readable percentages (e.g. "70% of cleaning", "20% of mental load") for a selected time window.

#### Scenario: Category share shown
- **WHEN** a member views the fairness view for the week
- **THEN** each member's percentage of points per category is displayed

### Requirement: Imbalance detection
The system SHALL detect when the current week's workload is unevenly distributed among active members and SHALL surface a friendly, non-accusatory notice when one member is significantly overburdened.

#### Scenario: Imbalance flagged
- **WHEN** one member holds a disproportionate share of the week's points (above the configured threshold) with at least two active members
- **THEN** a supportive imbalance notice is shown

#### Scenario: Balanced week shows no warning
- **WHEN** work is reasonably even
- **THEN** no imbalance notice appears
