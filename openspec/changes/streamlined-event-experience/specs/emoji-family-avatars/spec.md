## ADDED Requirements

### Requirement: Family members carry an optional emoji
The FamilyMember data model SHALL include an optional `emoji` string field that the user picks when adding or editing a member.

#### Scenario: Storage
- **WHEN** a family member is created or updated with an emoji
- **THEN** the `emoji` field is persisted on the member document in Firestore

#### Scenario: Default emoji from relationship
- **WHEN** the user picks a relationship in the Add Family Member form and has not yet picked an emoji
- **THEN** a sensible default emoji is pre-selected based on the relationship (e.g., Spouse → 💑 placeholder, Child → 👶, Parent → 👵), which the user can override

### Requirement: Emoji picker offers a curated set
The Add/Edit Family Member screen SHALL display a grid emoji picker with at least 24 curated emojis covering common family member representations.

#### Scenario: Picker is visible
- **WHEN** the user opens the Add Family Member screen
- **THEN** an emoji picker grid is visible with at least 24 selectable emojis

#### Scenario: Selecting an emoji
- **WHEN** the user taps an emoji in the grid
- **THEN** the selected emoji is visually marked active and stored in form state

### Requirement: Emoji renders in all avatar locations
Wherever a family member's avatar is rendered, the system SHALL show the member's emoji when present, falling back to the existing colored-initial avatar otherwise.

#### Scenario: Member with emoji
- **WHEN** a family member has an `emoji` field
- **THEN** the avatar slot renders the emoji centered on a circular background tinted with the member's `avatarColor`

#### Scenario: Member without emoji
- **WHEN** a family member has no `emoji` field
- **THEN** the avatar slot renders the existing colored circle with the member's first initial (current behavior preserved)

#### Scenario: Avatar locations
- **WHEN** the family list, event detail, conflict cards, list-view rows, or quick-add modal member chips render an avatar
- **THEN** each location respects the member-with-emoji vs. member-without-emoji rule above
