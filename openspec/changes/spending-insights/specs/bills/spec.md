## ADDED Requirements

### Requirement: Bill data model
The system SHALL persist paid bills at `families/{familyId}/bills/{billId}` with: `id`, `familyId`, `shopId` (optional reference to a shop label), `storeName` (string, free text), `purchasedAt` (ISO date), `total` (number), `currency` (string, default the app default), `items` (embedded array of `{ name, normalizedName, quantity: number | null, unit: QuantityUnit | null, price: number | null }`), `addedBy` (uid), `createdAt`, `updatedAt`. The bill **image SHALL NOT be stored** — only the extracted data.

#### Scenario: Saved bill shape
- **WHEN** a user saves a scanned bill for "COOP" dated today with a total and line items
- **THEN** a document is written with `storeName`, `purchasedAt`, `total`, the priced `items[]`, and `addedBy` set to the user
- **AND** no image is persisted

### Requirement: Parser captures price and total
The system SHALL extend the receipt parser so each item carries its line `price` (number, null when not detected) and the result carries the bill `total` (number, null when not detected). This extension SHALL be additive — the shopping-list import that ignores price continues to work unchanged.

#### Scenario: Item price extracted
- **WHEN** a line reads "Bananas 2.30"
- **THEN** the candidate item has `name: "Bananas"` and `price: 2.30`

#### Scenario: Total extracted
- **WHEN** the receipt contains a "TOTAL 42.50" line
- **THEN** the parsed result's `total` is 42.50

### Requirement: Scan, review, and save a bill
The system SHALL let a user scan a paid bill in the Spending section, review the detected store, date, total, and priced items (editable; unticking removes an item), and save it as a bill. The store SHALL match an existing shop label by name when possible, otherwise offer to create one or leave it as free-text store name.

#### Scenario: Save a reviewed bill
- **WHEN** the user scans a receipt and confirms the review
- **THEN** a bill is created with the confirmed store, date, total, and ticked items

#### Scenario: Unreadable bill
- **WHEN** the scan yields no items or no total
- **THEN** the review screen lets the user correct/enter the total and items manually before saving, or cancel

### Requirement: List, view, and delete bills
The system SHALL show the family's bills most-recent-first, allow opening a bill to see its items and total, and allow deleting a bill. All bills are family-wide and update in real time.

#### Scenario: Bills list
- **WHEN** a family member opens the Spending section
- **THEN** the family's bills appear most-recent-first with store, date, and total

#### Scenario: Delete a bill
- **WHEN** a member deletes a bill
- **THEN** it is removed for every family member and excluded from insights
