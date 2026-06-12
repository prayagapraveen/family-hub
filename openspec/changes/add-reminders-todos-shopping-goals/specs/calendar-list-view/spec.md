## ADDED Requirements

### Requirement: Calendar list view surfaces reminders and dated to-dos
The calendar list view SHALL include reminders (by `dueAt` date) and to-dos with a non-null `dueAt` (by that date), interleaved with appointments in the same date sections.

#### Scenario: Reminder appears on its due date
- **GIVEN** a reminder with `dueAt` of tomorrow at 09:00
- **WHEN** the user opens the calendar list view
- **THEN** the "Tomorrow" section contains the reminder alongside any appointments for that day
- **AND** the reminder is sorted by its `dueAt` time within the section

#### Scenario: Dated to-do appears on its due date
- **GIVEN** a to-do with `dueAt` of Saturday afternoon and `done: false`
- **WHEN** the user views the Saturday section
- **THEN** the to-do appears alongside any appointments and reminders for that day

### Requirement: Reminder/to-do row variant
Reminders and dated to-dos in the list view SHALL render with a distinct row variant — a chip-style row, not a time block — to visually differentiate from appointments. The variant SHALL show: a small icon (⏰ for reminders, ✓ for to-dos with checkbox affordance), the title, the time (if any), and the attendee emoji + name.

#### Scenario: Reminder row visual treatment
- **GIVEN** a reminder in the list view
- **THEN** the row has a clock icon, no start-end time bar, and no things-to-bring badge
- **AND** the row height is compact (single line of text, ~44px)

#### Scenario: To-Do row tap-to-toggle
- **GIVEN** a to-do row in the list view
- **WHEN** the user taps the leading checkbox
- **THEN** the `done` state toggles
- **AND** the visual updates to show a strikethrough title and faded color

### Requirement: Filter by item type
The list view SHALL allow the user to toggle visibility of each item type via a filter control: Appointments, Reminders, To-Dos. All three are visible by default.

#### Scenario: Hide reminders
- **WHEN** the user disables the Reminders filter
- **THEN** reminder rows are removed from all date sections
- **AND** if a date section becomes empty, the section header is also hidden
