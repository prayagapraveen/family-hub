## ADDED Requirements

### Requirement: List view is a fourth calendar view type
The calendar's view-type union SHALL include `'list'` alongside `'day'`, `'week'`, and `'month'`, and a fourth pill in the calendar's view-type tab bar SHALL select it.

#### Scenario: Selecting the List tab
- **WHEN** the user taps the "List" pill in the calendar tab bar
- **THEN** the calendar content area renders the list view (vertical chronological feed of events) and `viewType` becomes `'list'`

#### Scenario: Persisting the selection
- **WHEN** `viewType` is `'list'` and the user navigates away and back to the calendar
- **THEN** the list view is still selected (consistent with existing view-type persistence)

### Requirement: List view shows upcoming events as a vertical feed
The list view SHALL render events in a vertical scrollable list, sorted chronologically ascending, grouped by date.

#### Scenario: Default scope
- **WHEN** the list view first renders
- **THEN** it displays events from today through 14 days ahead, grouped under date headers (e.g., "Today", "Tomorrow", "Wed May 6")

#### Scenario: Empty days are collapsed
- **WHEN** there are no events on a date within the visible range
- **THEN** that date does not appear (no empty headers)

#### Scenario: Empty range shows a friendly empty state
- **WHEN** the visible range has no events at all
- **THEN** an empty state appears with copy like "No appointments in the next 14 days" and a quick-add button

### Requirement: List rows show date / title / member emoji
Each event row SHALL show the event's start time, title, the assigned family member's emoji and name, and an optional "things to bring" badge.

#### Scenario: Row layout
- **WHEN** an event is rendered in the list
- **THEN** the row displays: a left column with the start time (e.g., "10:30 AM"), a center column with the title and the member's emoji + name, and an optional right-aligned badge showing a clip icon + truncated `thingsToBring` text when present

#### Scenario: Row is tappable
- **WHEN** the user taps a list row
- **THEN** the app navigates to `EventDetail` for that event (current behavior)

#### Scenario: Multiple events same date
- **WHEN** multiple events fall on the same date
- **THEN** they appear under a single date header, each as its own row, sorted by start time ascending

### Requirement: User can extend the visible range
The list view SHALL allow the user to load more days beyond the default 14-day window.

#### Scenario: Load more
- **WHEN** the user scrolls to the bottom of the list
- **THEN** a "Show more" affordance appears (or auto-load fires) and the visible range extends by another 14 days

### Requirement: Add affordance from the list view
The list view SHALL include an affordance to open the quick-add modal directly without leaving the list.

#### Scenario: Add row
- **WHEN** the list view is rendered
- **THEN** a "+ Add appointment" row appears at the top of the list (or the FAB stays visible) and tapping it opens the quick-add modal with the date defaulted to today
