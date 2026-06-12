## ADDED Requirements

### Requirement: Shopping item data model
The system SHALL persist shopping items at `families/{familyId}/shoppingItems/{id}` with the fields: `id`, `familyId`, `title` (required, max 80 chars), `quantity` (optional string, max 20 chars, e.g. "2 dozen"), `notes` (optional, max 200 chars), `addedBy` (uid, optional for attribution), `purchased` (boolean, default false), `purchasedAt` (ISO timestamp), `purchasedBy` (uid), `archivedAt` (optional), `createdAt`, `updatedAt`.

For Phase 1, `familyId` is the **primary user's uid** (the account that owns the family). When multi-user families are introduced later, `familyId` becomes a real family identifier.

#### Scenario: Add a shopping item
- **WHEN** any family member adds "Milk" with quantity "2 gallons"
- **THEN** the system writes a document with `purchased: false`, `addedBy` set to the adder's uid, and `familyId` set to the primary user's uid

#### Scenario: Item appears for all family members
- **GIVEN** a shopping item added by one user
- **WHEN** any other user in the same family opens the Shopping screen
- **THEN** the item appears in their list with the same content

### Requirement: Shopping list query and grouping
The system SHALL fetch all unarchived shopping items for the family, sorted with unpurchased first (alphabetical by title), then purchased (most recent `purchasedAt` first).

#### Scenario: Fetch the shopping list
- **WHEN** the Shopping screen loads
- **THEN** the query returns all items where `archivedAt: null`
- **AND** unpurchased items appear above purchased items
- **AND** within each group, unpurchased is sorted alphabetically by title

### Requirement: Toggle purchased state
The system SHALL allow any family member to mark an item as purchased or to undo that mark.

#### Scenario: Mark item as purchased
- **WHEN** the user taps the checkbox on "Milk"
- **THEN** `purchased` becomes true
- **AND** `purchasedAt` is set to the current timestamp
- **AND** `purchasedBy` is set to the current user's uid
- **AND** the item moves below the unpurchased group

#### Scenario: Untick a purchased item
- **WHEN** the user taps the checkbox on a purchased item
- **THEN** `purchased` becomes false
- **AND** `purchasedAt` and `purchasedBy` are cleared

### Requirement: Shopping presets with auto-promotion
The system SHALL maintain shopping-specific title presets at `users/{uid}/shoppingPresets/{id}` and auto-promote a free-text item title to a preset when used 5 or more times by the same user.

#### Scenario: Auto-promote frequently added item
- **GIVEN** the user has added "Cereal" 4 times previously as free text
- **WHEN** they add "Cereal" a fifth time
- **THEN** the system creates a preset with name "Cereal" and `source: 'auto'`
- **AND** the preset appears in subsequent quick-add modals

### Requirement: Shopping item archive
The system SHALL archive purchased items when `purchasedAt` is more than 14 days in the past.

#### Scenario: Old purchased item is archived
- **GIVEN** a shopping item with `purchased: true` and `purchasedAt` set to 15 days ago
- **WHEN** the archive sweep runs
- **THEN** `archivedAt` is set
- **AND** the item no longer appears in the shopping list query
