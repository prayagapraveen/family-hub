## ADDED Requirements

### Requirement: To-Do data model
The system SHALL persist to-dos at `users/{uid}/todos/{id}` with the fields: `id`, `userId`, `title` (required, max 100 chars), `attendeeId` (required), `dueAt` (optional ISO timestamp), `notes` (optional, max 500 chars), `done` (boolean, default false), `doneAt` (ISO timestamp, set when `done` becomes true), `archivedAt` (optional), `createdAt`, `updatedAt`.

#### Scenario: Create an undated to-do
- **WHEN** the user creates a to-do "Read that article" with no due date
- **THEN** the system writes a document with `dueAt: null` and `done: false`
- **AND** `createdAt` and `updatedAt` are set

#### Scenario: Create a dated to-do
- **WHEN** the user creates a to-do "Fix the gate latch" with due date Saturday afternoon
- **THEN** the system writes a document with `dueAt` populated
- **AND** the to-do appears in the calendar list view on Saturday

### Requirement: Toggle done state
The system SHALL allow the user to toggle a to-do's `done` flag with a single tap on the list item's checkbox or chip.

#### Scenario: Mark to-do as done
- **GIVEN** a to-do with `done: false`
- **WHEN** the user taps the checkbox
- **THEN** `done` becomes true
- **AND** `doneAt` is set to the current timestamp
- **AND** the item moves to a "Done today" group at the bottom of the list

#### Scenario: Untick a completed to-do
- **GIVEN** a to-do with `done: true` and `doneAt` set
- **WHEN** the user taps the checkbox again
- **THEN** `done` becomes false
- **AND** `doneAt` is cleared
- **AND** the item returns to the active section

### Requirement: To-Do queries
The system SHALL provide three list queries: open undated, open with due date in the next 7 days, and done within the last 7 days.

#### Scenario: Open undated to-dos
- **WHEN** the screen requests open undated to-dos
- **THEN** the query returns todos where `done: false` AND `dueAt: null` AND `archivedAt: null`
- **AND** results are sorted by `createdAt` descending (newest first)

#### Scenario: Upcoming dated to-dos
- **WHEN** the screen requests dated upcoming to-dos
- **THEN** the query returns todos where `done: false` AND `dueAt >= today` AND `dueAt <= today + 7 days`
- **AND** results are sorted by `dueAt` ascending

### Requirement: To-Do auto-archive
The system SHALL archive a to-do when `done: true` and `doneAt` is more than 30 days in the past.

#### Scenario: Old completed to-do is archived
- **GIVEN** a to-do completed 31 days ago
- **WHEN** the archive sweep runs
- **THEN** `archivedAt` is set
- **AND** the to-do no longer appears in any active query result
