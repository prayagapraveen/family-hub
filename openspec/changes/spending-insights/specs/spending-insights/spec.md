## ADDED Requirements

### Requirement: Weekly and monthly spend totals
The system SHALL compute total spend grouped by calendar week and by calendar month from stored bills' totals, and present the current period and a short trend (recent periods). Computation SHALL be pure and client-side.

#### Scenario: Monthly total
- **GIVEN** bills across two months
- **WHEN** the insights view loads
- **THEN** each month shows the summed total of that month's bills

#### Scenario: No bills
- **WHEN** there are no bills
- **THEN** the insights view shows an empty state, not an error

### Requirement: Top 5 costs
The system SHALL compute the five items with the highest cumulative spend across all bills (summing each item's price across its occurrences, grouped by normalized name).

#### Scenario: Highest-spend items
- **GIVEN** bills where "Meat" totals more spend than any other item
- **WHEN** the insights view loads
- **THEN** "Meat" appears at or near the top of the Top-5 costs

### Requirement: Top 5 repeated items
The system SHALL compute the five most frequently purchased items by occurrence count across bills, grouped by normalized name (case/whitespace-insensitive).

#### Scenario: Most repeated
- **GIVEN** "Milk" appears on more bills than any other item
- **WHEN** the insights view loads
- **THEN** "Milk" appears at or near the top of the Top-5 repeated items

### Requirement: Per-item price history
The system SHALL, for a given normalized item, return its recent purchases as `{ date, store, price }` ordered most-recent-first, and indicate the change versus the previous purchase (up / down / same).

#### Scenario: Price went up
- **GIVEN** "Milk" was 1.40 then later 1.60 at the same store
- **WHEN** the user views that item's price history
- **THEN** the latest entry is marked as an increase versus the previous

### Requirement: Unusually-high-bill flag
The system SHALL flag a bill whose total is well above the family's rolling average for that store (e.g. exceeds the store's mean total by a configurable factor), using only stored bills. Stores with too few prior bills SHALL NOT be flagged.

#### Scenario: Flagged bill
- **GIVEN** several COOP bills averaging ~50 and a new COOP bill of 140
- **WHEN** insights are computed
- **THEN** the 140 bill is flagged as unusually high

#### Scenario: Insufficient history
- **GIVEN** a store with only one prior bill
- **WHEN** a new bill for it is added
- **THEN** it is not flagged (not enough history to judge)
