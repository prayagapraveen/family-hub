## ADDED Requirements

### Requirement: Shop label data model
The system SHALL persist shop labels at `families/{familyId}/shops/{id}` with the fields: `id`, `familyId`, `name` (required, max 40 chars), `order` (number, for display sequence), `createdBy` (uid), `createdAt`, and `updatedAt`. Shop labels are family-wide.

#### Scenario: Stored shop label
- **WHEN** a family member creates a shop named "COOP"
- **THEN** a document is written with `name: "COOP"`, an `order` value, and `createdBy` set to the creator's uid

### Requirement: Default shops on first use
The system SHALL seed a new family with a default set of shop labels — COOP, IKEA, Migros, and Other — the first time the Shopping tab is opened for a family that has no shops yet.

#### Scenario: Seeding defaults
- **GIVEN** a family with no documents under `families/{familyId}/shops`
- **WHEN** a member opens the Shopping tab
- **THEN** the system creates the default shop labels (COOP, IKEA, Migros, Other)
- **AND** seeding runs at most once per family (a family that already has shops is not re-seeded)

### Requirement: Customizable shop labels
The system SHALL allow any family member to add, rename, and remove shop labels.

#### Scenario: Add a shop
- **WHEN** a member adds a shop named "Aldi"
- **THEN** a new shop document is created and "Aldi" appears as a filter chip for all members

#### Scenario: Rename a shop
- **WHEN** a member renames "COOP" to "Coop City"
- **THEN** the shop's `name` updates and items tagged to that shop continue to reference it (their `shopId` is unchanged)

#### Scenario: Remove a shop with tagged items
- **WHEN** a member removes a shop that still has items tagged to it
- **THEN** the shop document is deleted
- **AND** items previously tagged to it have their `shopId` cleared to null (they become untagged, not deleted)

### Requirement: Shop labels presented as filter chips
The system SHALL display the family's shop labels as a horizontal row of filter chips at the top of the Shopping tab, plus an "All" option, and tagging an item to a shop SHALL be optional.

#### Scenario: All view
- **WHEN** the "All" chip is selected
- **THEN** items for every shop, plus untagged items, are shown

#### Scenario: Optional tagging
- **WHEN** a member adds an item without selecting a shop
- **THEN** the item is created with `shopId: null` and appears under the "All" view
