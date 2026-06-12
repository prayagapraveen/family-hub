## ADDED Requirements

### Requirement: Type toggle in the quick-add modal
The quick-add modal SHALL render a segmented control at the top with one option per supported item type. Phase 1 ships four options: `📅 Appointment`, `⏰ Reminder`, `✓ To-Do`, `🛒 Shop`. Phase 2 adds `🎯 Goal`.

#### Scenario: All types visible by default
- **WHEN** the modal opens
- **THEN** the segmented control shows all four (or five with Goals) options
- **AND** one option is visually marked as selected

#### Scenario: Toggle changes the field set in place
- **WHEN** the user taps a different type option
- **THEN** the modal does not close
- **AND** the body re-renders with the field set appropriate to the new type
- **AND** any field values valid for both types (title, attendee, notes) are preserved

### Requirement: Per-type field rendering
The modal SHALL render the following fields for each type:

- **Appointment**: title (with preset chips), detail (when preset active), start/end time, time presets, notes
- **Reminder**: title (with preset chips), due date+time, notes
- **To-Do**: title (with preset chips), optional due date+time, notes
- **Shop**: title (with shopping preset chips), optional quantity, optional notes; **no attendee selector** (the list is family-wide)

The header attendee chip row SHALL appear for Appointment, Reminder, and To-Do; SHALL be hidden for Shop.

#### Scenario: Reminder fields render
- **WHEN** the user toggles to Reminder
- **THEN** the field set shows title + dueAt picker + notes
- **AND** there is no end-time field, no time-preset row, no things-to-bring field

#### Scenario: Shop hides attendee chips
- **WHEN** the user toggles to Shop
- **THEN** the header attendee chip row is hidden
- **AND** the modal title reads "Quick Add — Shop" (or similar) without "for X"

### Requirement: Type persists across opens
The modal SHALL remember the last-used type and re-open with it selected. First-time users default to Appointment.

#### Scenario: Last type persists
- **GIVEN** the user added a reminder in their last quick-add session
- **WHEN** they open the modal again
- **THEN** the type toggle is set to Reminder
- **AND** the field set matches Reminder

#### Scenario: First-time user default
- **GIVEN** a user who has never opened the modal
- **WHEN** they open it for the first time
- **THEN** the toggle is set to Appointment

### Requirement: Save dispatches to the correct service
On Save, the modal SHALL invoke the service corresponding to the active type:

- Appointment → `eventsService.createEvent`
- Reminder → `remindersService.createReminder`
- To-Do → `todosService.createTodo`
- Shop → `shoppingService.addItem`

#### Scenario: Reminder save calls remindersService
- **GIVEN** the modal is in Reminder mode with valid fields
- **WHEN** the user taps Save
- **THEN** `remindersService.createReminder` is called with the form values
- **AND** no other service is called

### Requirement: Validation per type
The modal SHALL apply type-specific validation:

- **Appointment**: title required, attendee required (defaults to Me), end time after start time
- **Reminder**: title required, attendee required, dueAt required and in the future
- **To-Do**: title required, attendee required; dueAt optional but must be in the future if provided
- **Shop**: title required; no attendee, no time fields

#### Scenario: Reminder rejects past due date
- **WHEN** the user sets a Reminder dueAt to yesterday and taps Save
- **THEN** the system shows a validation error "Due date must be in the future"
- **AND** the form does not submit
