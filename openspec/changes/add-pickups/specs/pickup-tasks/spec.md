## ADDED Requirements

### Requirement: Create a pickup task
The system SHALL let a family member create a single-instance pickup with a required name and date, an optional time, exactly one assignee (a family member), an optional label, optional notes, an optional subject (who/what is being picked up), a direction (pickup or drop), and a status defaulting to pending. Pickups SHALL be family-scoped with authorship recorded. Each pickup is independent, so its assignee MAY differ from one pickup to the next.

#### Scenario: Create with the essentials
- **WHEN** a member enters a name, date, and assignee and saves
- **THEN** the pickup is stored for the family with status pending and the creator recorded

#### Scenario: Name and date required
- **WHEN** a member tries to save without a name or without a date
- **THEN** the save is blocked with a clear validation message

#### Scenario: Exactly one assignee
- **WHEN** a pickup is created
- **THEN** it has exactly one assigned family member shown as the responsible person

### Requirement: Optional subject distinct from assignee
The system SHALL allow recording who or what is being picked up (a family member or free text) separately from the assignee who performs the pickup.

#### Scenario: Person subject
- **WHEN** the assignee is one member and the subject is another member
- **THEN** the pickup reads as "[assignee] picks up [subject]" with both shown

### Requirement: Status handling
The system SHALL support statuses pending, done, and missed. A member SHALL be able to mark a pickup done; past pending pickups MAY be shown as missed. Status changes MUST be visible to the family in real time.

#### Scenario: Mark done
- **WHEN** a member marks a pickup done
- **THEN** its status becomes done and updates for all family members

#### Scenario: Past and unactioned
- **WHEN** a pickup's date/time has passed and it is still pending
- **THEN** it may be surfaced as missed (informational, never punitive)

### Requirement: Pickups appear in the calendar list
The system SHALL surface pickups in the chronological calendar List view alongside events, clearly distinguishable, showing the time, assignee, and location; and SHALL provide a dedicated Pickups screen grouped by day.

#### Scenario: Shown in the list
- **WHEN** a pickup is scheduled for an upcoming day
- **THEN** it appears in the List view for that day, marked as a pickup with its assignee and location

### Requirement: Quick templates and recent locations
The system SHALL offer quick-start templates (e.g. School / Airport / Grocery pickup) and SHALL suggest recently used locations when creating a pickup.

#### Scenario: Start from a template
- **WHEN** a member picks the "School pickup" template
- **THEN** the create form is pre-filled with that name, label, and direction

#### Scenario: Recent location suggested
- **WHEN** a member has used a location before
- **THEN** it is offered as a suggestion on the location field
