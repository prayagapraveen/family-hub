## ADDED Requirements

### Requirement: Tapping a date in any calendar view opens a quick-add modal
The system SHALL open a quick-add event modal when the user taps a date cell in the Day, Week, Month, or List view, instead of navigating to a separate event-creation screen.

#### Scenario: Tapping a day cell on the Month view
- **WHEN** the user taps a day cell in the Month view
- **THEN** a modal opens with the event date pre-set to the tapped day, the start time pre-set to the next round half-hour from now, and the end time pre-set to start + 1 hour

#### Scenario: Tapping a time slot in the Day view
- **WHEN** the user taps a time slot (e.g., 10:00 AM row) in the Day view
- **THEN** the modal opens with the date pre-set to the current Day-view date and the start time pre-set to the tapped slot

#### Scenario: Tapping the FAB
- **WHEN** the user taps the floating "+" button on the calendar screen
- **THEN** the modal opens with date pre-set to the currently selected calendar date

### Requirement: Modal layout adapts to viewport
The modal SHALL render as a bottom sheet on mobile breakpoints and as a centered card on tablet/desktop breakpoints.

#### Scenario: Modal on mobile
- **WHEN** the viewport is at the `'mobile'` breakpoint
- **THEN** the modal slides up from the bottom of the screen, anchored to the bottom edge, with rounded top corners and ~85% of the viewport height available

#### Scenario: Modal on desktop
- **WHEN** the viewport is at the `'tablet'` or `'desktop'` breakpoint
- **THEN** the modal renders as a centered card (~480px wide) with a translucent backdrop, vertically centered, with all four corners rounded

### Requirement: Modal contains the quick-add form
The modal SHALL contain a form with: title input, title-preset chips, family member selector, start time, end time, time presets, short note, and an optional "Things to bring" field.

#### Scenario: All fields are present
- **WHEN** the modal is open
- **THEN** the user sees a title text input, a horizontal row of title-preset chips, a horizontal row of family-member chips with emojis, start and end time pickers, time-preset buttons (+30m, +1h, +2h, +3h), a short-note multiline input, and an optional "Things to bring" field

#### Scenario: Picking a title preset fills the title
- **WHEN** the user taps a title-preset chip (e.g., "Therapy")
- **THEN** the title input is populated with the preset's name and the chip is visually marked active

#### Scenario: Picking a family member with emoji
- **WHEN** the user taps a family member chip
- **THEN** the chip is visually marked active and shows the member's emoji and name; only one member can be active at a time

#### Scenario: Time preset buttons set end time relative to start
- **WHEN** the user taps the "+1h" preset
- **THEN** the end time is set to start time + 1 hour, leaving start time unchanged

### Requirement: Save and dismiss flow
Saving the event SHALL close the modal and refresh the underlying calendar/list view; dismissing without saving SHALL discard input.

#### Scenario: Successful save
- **WHEN** the user taps "Save" with a non-empty title and a selected family member
- **THEN** the event is written to Firestore, the modal closes, and the underlying view reflects the new event

#### Scenario: Backdrop tap dismisses
- **WHEN** the user taps outside the modal (the translucent backdrop)
- **THEN** the modal closes and any unsaved input is discarded without writing

#### Scenario: ESC closes on web
- **WHEN** the modal is open in a desktop browser and the user presses the Escape key
- **THEN** the modal closes and any unsaved input is discarded

### Requirement: Validation prevents empty events
Save SHALL be disabled or rejected if title is empty or no family member is selected.

#### Scenario: Empty title
- **WHEN** the user taps Save with the title field empty
- **THEN** an inline error appears under the title input ("Title is required") and no Firestore write occurs

#### Scenario: No member selected
- **WHEN** the user taps Save without selecting a family member
- **THEN** an inline error appears under the member row ("Pick who this is for") and no Firestore write occurs

### Requirement: Body scroll lock on web
While the modal is open in a browser, scrolling the page behind the modal SHALL be disabled to prevent confusing interactions.

#### Scenario: Page scroll is locked
- **WHEN** the modal opens on the web
- **THEN** `document.body` overflow is set to `hidden`, and is restored on close
