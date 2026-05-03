## ADDED Requirements

### Requirement: Title presets are stored per user
Each user SHALL have a private collection of title presets used to populate quick-pick chips in the quick-add modal.

#### Scenario: Storage shape
- **WHEN** a title preset is created
- **THEN** it is written to `users/{uid}/titlePresets/{presetId}` with fields `{ name: string, defaultLabelId?: string, position: number, source: 'default' | 'user' | 'auto', createdAt, updatedAt }`

### Requirement: Title input always accepts free text
The quick-add modal and the full event edit screen SHALL always accept free-text entry in the title field; preset chips SHALL function only as shortcuts that pre-fill the input.

#### Scenario: Free text without a chip
- **WHEN** the user types a title that does not match any preset and taps Save
- **THEN** the event is saved with the typed title (no validation error related to presets)

#### Scenario: Chip pre-fills, user can still edit
- **WHEN** the user taps a preset chip and then edits the resulting title text
- **THEN** the chip's active state clears and the event is saved with the user's edited title

### Requirement: Frequently used free-text titles auto-promote to presets
The system SHALL track how often each user-entered title (normalized: lowercase, trimmed, internal whitespace collapsed) is used, and SHALL automatically create a new preset once a title has been used three times by that user.

#### Scenario: Usage is tracked on event create
- **WHEN** a user creates an event with a free-text title
- **THEN** the corresponding `users/{uid}/titleUsage/{normalizedId}` doc is updated with `{ original, useCount: increment(1), lastUsedAt: now }` (created if absent)

#### Scenario: Title with two uses does not promote
- **WHEN** a user creates an event whose normalized title's `useCount` becomes 2
- **THEN** no preset is created

#### Scenario: Title with three uses is auto-promoted
- **WHEN** a user creates an event whose normalized title's `useCount` becomes exactly 3 AND no preset with the same normalized name already exists
- **THEN** a new preset is created with `source: 'auto'`, `name` set to the original casing of the title, and `position` set to the highest existing position + 1

#### Scenario: Auto-promotion is case- and whitespace-insensitive
- **WHEN** a user has previously created events titled "Soccer practice", " soccer practice ", and "SOCCER PRACTICE"
- **THEN** the `titleUsage` doc's `useCount` is 3 and exactly one auto-promoted preset exists, named after the original first-use casing

#### Scenario: User-created preset suppresses duplicate auto-promotion
- **WHEN** a user manually creates a preset whose normalized name matches an existing or future auto-promotable title
- **THEN** the auto-promotion path does not create a duplicate preset; subsequent uses still increment the usage count for analytics

#### Scenario: Deleting an auto-preset suppresses re-promotion
- **WHEN** the user deletes a preset that has `source: 'auto'`
- **THEN** the underlying `titleUsage` doc is marked `suppressed: true` so future uses do not re-promote the same title

### Requirement: Default presets seed on first sign-in
The system SHALL seed a default set of title presets the first time a user signs in (or for any existing user whose preset collection is empty on app load).

#### Scenario: First-time user gets defaults
- **WHEN** a new user signs in and the `titlePresets` subcollection is empty
- **THEN** six default presets are written with names: "School", "Therapy", "Course", "Doctor", "Dentist", "Sport", with positions 0–5 and `source: 'default'`

#### Scenario: Existing user with presets is left alone
- **WHEN** a user signs in and the `titlePresets` subcollection already has any documents
- **THEN** no seeding occurs (existing presets are preserved, including any deletions of defaults)

### Requirement: Users can manage presets in Settings
The Settings stack SHALL include a "Title presets" screen for adding, renaming, deleting, and reordering presets.

#### Scenario: Add a preset
- **WHEN** the user enters a name in the new-preset input on the Title presets screen and taps Add
- **THEN** a new preset is written with `position` equal to the highest existing position + 1, and it appears at the end of the list

#### Scenario: Delete a preset
- **WHEN** the user taps the delete affordance on a preset row
- **THEN** the preset is removed from Firestore and disappears from the list

#### Scenario: Rename a preset
- **WHEN** the user edits a preset name and confirms
- **THEN** the preset's `name` is updated in Firestore and reflected in the list

### Requirement: Presets surface as chips in the quick-add modal
The quick-add modal SHALL render the user's title presets as a horizontal row of chips, ordered by `position` ascending.

#### Scenario: Presets render in the modal
- **WHEN** the quick-add modal opens
- **THEN** all of the user's presets are rendered as chips above the title input, in `position` order

#### Scenario: Tapping a chip fills the title
- **WHEN** the user taps a preset chip
- **THEN** the title input is set to the preset's `name` and the chip becomes visually active

#### Scenario: Preset with default label
- **WHEN** the user taps a preset chip whose `defaultLabelId` is set
- **THEN** the title input is filled AND the corresponding label is auto-selected on the event being created
