## ADDED Requirements

### Requirement: Reminder data model
The system SHALL persist reminders at `users/{uid}/reminders/{id}` with the fields: `id`, `userId`, `title` (required, max 100 chars), `attendeeId` (required — `__self__`, `__all__`, or a member id), `dueAt` (required ISO timestamp), `notes` (optional, max 500 chars), `notified` (boolean, default false), `createdAt`, `updatedAt`.

#### Scenario: Create a reminder with required fields
- **WHEN** the user creates a reminder with title "Pay bills", attendee Me, dueAt next Sunday 09:00
- **THEN** the system writes a document with all required fields populated
- **AND** `notified` is initialized to false
- **AND** `createdAt` and `updatedAt` are set to the current server timestamp

#### Scenario: Reject reminder without dueAt
- **WHEN** the user tries to save a reminder with no due date
- **THEN** the system shows a validation error "Due date is required for reminders"
- **AND** the document is not written

### Requirement: Reminder list query
The system SHALL provide an "upcoming reminders" query that returns active (not archived) reminders ordered by `dueAt` ascending, optionally filtered by `attendeeId`.

#### Scenario: Fetch upcoming reminders for the current user
- **WHEN** the Reminders & To-Dos screen requests upcoming items
- **THEN** the query returns reminders where `dueAt >= now` and `archivedAt` is null
- **AND** results are sorted by `dueAt` ascending

#### Scenario: Filter by attendee
- **WHEN** the user filters the list to show only Aria's reminders
- **THEN** the query returns only reminders where `attendeeId === 'aria-member-id'`

### Requirement: Reminder auto-archive
The system SHALL mark a reminder as archived when its `dueAt` is more than 24 hours in the past, regardless of whether it was acted on.

#### Scenario: Reminder past due window
- **GIVEN** a reminder with `dueAt` set to 2 days ago and `archivedAt` null
- **WHEN** the archive sweep runs (on app open or scheduled task)
- **THEN** the reminder's `archivedAt` is set to the current timestamp
- **AND** the reminder no longer appears in the active feed

### Requirement: Reminder edit and delete
The system SHALL allow the user to edit any field of a reminder before its `dueAt` and to delete a reminder at any time.

#### Scenario: Edit a future reminder's due date
- **WHEN** the user opens a reminder dated tomorrow and changes the time
- **THEN** the system updates `dueAt` and `updatedAt`
- **AND** any pending notification scheduling is rescheduled to the new time

#### Scenario: Delete a reminder
- **WHEN** the user deletes a reminder via the detail view
- **THEN** the document is removed from Firestore
- **AND** any pending notification is cancelled
