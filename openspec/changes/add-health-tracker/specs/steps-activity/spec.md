## ADDED Requirements

### Requirement: Manual daily step logging
The system SHALL let a member's daily step count be entered and updated manually, keeping one count per member per day (re-entering updates that day rather than duplicating). Each step record SHALL carry a source (manual now; device later).

#### Scenario: Enter today's steps
- **WHEN** a member enters a step count for today
- **THEN** today's count is stored for that member

#### Scenario: Updating the same day
- **WHEN** a member re-enters steps for a day that already has a count
- **THEN** that day's count is updated, not duplicated

### Requirement: Steps views
The system SHALL show today's step count and the weekly total for a member, with a daily bar chart for the week.

#### Scenario: Today and weekly total
- **WHEN** a member opens the steps view
- **THEN** today's count and the week's total are shown with a daily bar chart

### Requirement: Family steps comparison
Steps SHALL be shared within the family and the system SHALL show a comparison of members' step counts (e.g. today and weekly), ranked. Only steps are shared this way; private health metrics MUST NOT appear in any family comparison.

#### Scenario: Steps leaderboard
- **WHEN** a member opens the family steps view
- **THEN** each member's step count is shown and ranked

#### Scenario: Only steps are shared
- **WHEN** viewing the family steps comparison
- **THEN** no weight, BP, or sugar data is shown for anyone

### Requirement: Device sync deferred with graceful fallback
Automatic device step sync (Google Fit / Health Connect) is not available in this version. The system SHALL function fully with manual step entry and MUST NOT present a non-functional device-connect action.

#### Scenario: No device data
- **WHEN** no device source is connected (the only mode in this version)
- **THEN** steps still work via manual entry with no broken connect button
