## ADDED Requirements

> **Phase 2 — specification only.** Implementation is deferred to a follow-up change so Phase 1 (Reminders + To-Dos + Shopping) can ship. This spec is included in the proposal so the data model and UX intent are reviewed once.

### Requirement: Goal data model
The system SHALL persist goals at `users/{uid}/goals/{id}` with the fields: `id`, `userId`, `title` (required, max 80 chars), `category` (one of: `learning`, `fitness`, `kids`, `spiritual`, `finance`, `routines`), `period` (`week` or `month`), `periodStart` (yyyy-MM-dd), `periodEnd` (yyyy-MM-dd), `attendeeId` (member id, `__self__`, or `__all__`), `targetDescription` (optional free text describing the success target, max 300 chars), `progressNotes` (array of `{ at: timestamp, text: string }`), `status` (`active` | `completed` | `abandoned`), `createdAt`, `updatedAt`.

#### Scenario: Create a weekly goal
- **WHEN** the user creates a goal "Run 10km" with category `fitness`, period `week`, periodStart this Monday, periodEnd this Sunday, attendee Me
- **THEN** the system writes a document with `status: 'active'` and an empty `progressNotes` array

### Requirement: Add progress note to a goal
The system SHALL allow the user to append a dated progress note to an active goal at any time.

#### Scenario: Log progress
- **GIVEN** an active goal "Run 10km"
- **WHEN** the user adds a progress note "Ran 3km today"
- **THEN** the note is appended to `progressNotes` with the current timestamp
- **AND** `updatedAt` is refreshed

### Requirement: Mark goal complete or abandoned
The system SHALL allow the user to change a goal's status to `completed` or `abandoned`.

#### Scenario: Complete a goal mid-period
- **WHEN** the user taps "Mark complete" on an active goal
- **THEN** `status` becomes `completed`
- **AND** the goal moves to a "Completed this period" section in the goals list

### Requirement: Goal queries
The system SHALL provide queries for: active goals in the current week, active goals in the current month, and all goals in a category.

#### Scenario: This-week active goals
- **WHEN** the Goals screen requests this week's active goals
- **THEN** the query returns goals where `status: 'active'` AND `period: 'week'` AND `periodStart <= today <= periodEnd`
- **AND** results group by category in the UI

### Requirement: Period rollover
When a goal's `periodEnd` passes and `status` is still `active`, the system SHALL prompt the user (next time they open the Goals screen) to either mark it completed, abandoned, or roll it into the next period.

#### Scenario: Goal period ends without resolution
- **GIVEN** a weekly goal whose `periodEnd` was yesterday and `status: 'active'`
- **WHEN** the user opens the Goals screen
- **THEN** the goal appears in a "Needs review" section with three actions: Complete, Abandon, Roll over to next week
- **AND** "Roll over" creates a new goal with the same fields and `periodStart`/`periodEnd` advanced by one period
