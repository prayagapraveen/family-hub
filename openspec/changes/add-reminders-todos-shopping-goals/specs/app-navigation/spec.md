## ADDED Requirements

### Requirement: New "Lists" tab
The bottom tab bar (mobile) and side rail (tablet/desktop) SHALL include a new tab labeled "Lists" with an icon (e.g. checklist glyph). The tab SHALL appear between Calendar and Family in the existing ordering.

#### Scenario: Lists tab visible on mobile
- **WHEN** the user is on a mobile viewport (<768px)
- **THEN** the bottom tab bar shows: Calendar | Lists | Family | Settings
- **AND** tapping Lists navigates to the Lists screen

#### Scenario: Lists tab visible on desktop
- **WHEN** the user is on a tablet/desktop viewport (>=768px)
- **THEN** the side rail shows the same five entries with the same order
- **AND** the active tab is highlighted

### Requirement: Lists screen sub-navigation
The Lists screen SHALL contain sub-views for "Reminders & To-Dos" and "Shopping". Phase 2 will add a "Goals" sub-view.

The sub-views SHALL be selectable via a top tab bar inside the Lists screen.

#### Scenario: Default sub-view
- **WHEN** the user first opens the Lists tab
- **THEN** the "Reminders & To-Dos" sub-view is shown by default

#### Scenario: Switch to Shopping
- **WHEN** the user taps the Shopping sub-tab
- **THEN** the screen content updates to show the shopping list
- **AND** the sub-tab is highlighted as active

### Requirement: Reminders & To-Dos sub-view content
The "Reminders & To-Dos" sub-view SHALL display reminders and to-dos in a unified feed grouped by date bucket: Today, Tomorrow, This Week, Later, No Date, Done Today.

#### Scenario: Empty state
- **WHEN** the user has no reminders or to-dos
- **THEN** the screen shows an empty state with an "Add" CTA that opens the Quick Add modal preset to To-Do

#### Scenario: Mixed feed grouping
- **GIVEN** the user has 2 reminders today, 1 to-do due tomorrow, 3 undated to-dos
- **WHEN** the screen renders
- **THEN** there is a "Today" section with the 2 reminders
- **AND** a "Tomorrow" section with the 1 to-do
- **AND** a "No Date" section with the 3 undated to-dos

### Requirement: Shopping sub-view content
The "Shopping" sub-view SHALL display the family's shopping list with unpurchased items at the top, purchased items in a collapsed "Purchased today" section at the bottom, and an inline add field at the top of the list.

#### Scenario: Quick add inline
- **WHEN** the user types into the inline add field at the top of the Shopping screen and presses Enter
- **THEN** the item is added to the unpurchased list immediately
- **AND** the inline field clears, ready for the next entry

#### Scenario: Empty state
- **WHEN** the family's shopping list is empty
- **THEN** the screen shows an empty state with the inline add field still visible and a hint "Add your first item"
