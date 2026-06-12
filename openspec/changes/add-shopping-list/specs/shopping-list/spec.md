## ADDED Requirements

### Requirement: Shopping item data model
The system SHALL persist shopping items at `families/{familyId}/shoppingItems/{id}` with the fields: `id`, `familyId`, `title` (required, max 80 chars), `quantity` (optional positive number), `unit` (optional, one of `pcs` | `kg` | `g` | `L` | `ml` | `pack`), `shopId` (optional reference to a `families/{familyId}/shops` doc), `neededBy` (optional ISO date string), `notes` (optional, max 200 chars), `addedBy` (uid of the adder), `purchased` (boolean, default false), `purchasedAt` (ISO timestamp, nullable), `purchasedBy` (uid, nullable), `archivedAt` (ISO timestamp, nullable), `createdAt`, and `updatedAt`. Only `title` is required.

#### Scenario: Add a minimal item
- **WHEN** a family member adds an item with only the title "Milk"
- **THEN** the system writes a document with `title: "Milk"`, `purchased: false`, `archivedAt: null`, `addedBy` set to the adder's uid, and `familyId` set to the current family id
- **AND** `quantity`, `unit`, `shopId`, `neededBy`, and `notes` are absent or null

#### Scenario: Add an item with quantity and unit
- **WHEN** a family member adds "Apples" with quantity 2 and unit "kg"
- **THEN** the stored item has `quantity: 2` and `unit: "kg"`

#### Scenario: Reject an item with no title
- **WHEN** a family member submits the add form with an empty title
- **THEN** the system does not create a document and surfaces a validation message

### Requirement: Optional need-by date
The system SHALL treat the `neededBy` date as optional and never block item creation on its absence.

#### Scenario: Item without a need-by date
- **WHEN** a family member adds an item and leaves the need-by date empty
- **THEN** the item is created with `neededBy: null`

#### Scenario: Item with a need-by date
- **WHEN** a family member adds "Birthday card" with a need-by date of the coming Saturday
- **THEN** the stored item's `neededBy` equals that date

### Requirement: Family-wide shared visibility
The system SHALL make every unarchived shopping item visible to all members of the family in real time.

#### Scenario: Item appears for all members
- **GIVEN** a shopping item added by one family member
- **WHEN** another member of the same family opens the Shopping tab
- **THEN** the item appears in their list with the same content
- **AND** updates (edits, check-off) propagate without a manual refresh

### Requirement: Shopping list query, filter, and sort
The system SHALL fetch all shopping items for the family where `archivedAt` is null, sorted with unpurchased items first (alphabetical by title), then purchased items (most recent `purchasedAt` first). When a shop filter is active, the list SHALL show only items whose `shopId` matches the selected shop.

#### Scenario: Default list order
- **WHEN** the Shopping tab loads with no shop filter selected
- **THEN** the query returns all items where `archivedAt` is null
- **AND** unpurchased items appear above purchased items
- **AND** within the unpurchased group, items are sorted alphabetically by title

#### Scenario: Filter by shop
- **GIVEN** items tagged to different shops
- **WHEN** the user selects the "COOP" shop chip
- **THEN** only items with `shopId` equal to that shop are shown

### Requirement: Toggle purchased state
The system SHALL allow any family member to mark an item as purchased or to undo that mark.

#### Scenario: Mark item as purchased
- **WHEN** the user taps the checkbox on an unpurchased item
- **THEN** `purchased` becomes true, `purchasedAt` is set to the current timestamp, and `purchasedBy` is set to the current user's uid
- **AND** the item moves below the unpurchased group

#### Scenario: Untick a purchased item
- **WHEN** the user taps the checkbox on a purchased item
- **THEN** `purchased` becomes false and `purchasedAt` and `purchasedBy` are cleared

### Requirement: Edit and delete an item
The system SHALL allow any family member to edit an item's fields or delete it outright, with minimal friction.

#### Scenario: Edit an item inline
- **WHEN** the user opens an existing item and changes its quantity from 1 to 3
- **THEN** the stored item's `quantity` becomes 3 and `updatedAt` is refreshed

#### Scenario: Delete an item
- **WHEN** the user deletes an item
- **THEN** the document is removed and the item disappears from every family member's list

### Requirement: Quick-add multiple items from the global quick-add modal
The system SHALL let a user add shopping items from the app's global quick-add modal (the calendar **+** entry point) without navigating to the Shopping tab. The modal SHALL offer an Appointment / Shop mode toggle; in Shop mode it SHALL present frequently-added item presets and an input where each submission adds one item immediately and clears for the next, so multiple items can be added in succession.

#### Scenario: Add several items without leaving the calendar
- **GIVEN** the user opens the quick-add modal from the calendar
- **WHEN** they switch to Shop mode and submit "Milk", then "Bread", then "Eggs"
- **THEN** three shopping items are created on the family's list, each with `addedBy` set to the user
- **AND** the appointment entry flow is unchanged when the toggle stays on Appointment

#### Scenario: Add via a preset chip
- **WHEN** the user taps a frequently-added item preset in Shop mode
- **THEN** an item with that title is added immediately

#### Scenario: Undo an item added in the same session
- **WHEN** the user removes an item from the "added now" strip
- **THEN** that item is deleted from the family's list

### Requirement: Item attribution is visible
The system SHALL display, for each shopping item, who added it — resolving `addedBy` to the family member's name and avatar (or "You" for the current user).

#### Scenario: Show the adder on each row
- **GIVEN** an item added by a family member
- **WHEN** any member views the shopping list
- **THEN** the row shows "added by" with that member's name and avatar

### Requirement: Auto-archive purchased items
The system SHALL archive purchased items whose `purchasedAt` is more than 14 days in the past so the active list stays short.

#### Scenario: Old purchased item is archived
- **GIVEN** an item with `purchased: true` and `purchasedAt` set to 15 days ago
- **WHEN** the archive sweep runs
- **THEN** `archivedAt` is set to the current timestamp
- **AND** the item no longer appears in the shopping list query
