## ADDED Requirements

### Requirement: Modal renamed to Quick Add
The modal previously known as "New Appointment" SHALL be renamed to "Quick Add" to reflect that it now creates multiple item types. Component file SHALL move from `src/components/QuickAddEventModal/` to `src/components/QuickAddModal/`. All call sites SHALL update their import.

#### Scenario: Header reflects multi-type purpose
- **WHEN** the modal opens
- **THEN** the header reads "Quick Add" followed by a contextual phrase that matches the active type (e.g. "Quick Add — Appointment for Aria", "Quick Add — Reminder", "Quick Add — Shop")
- **AND** the close button remains in the top-right

### Requirement: Shared mechanics across types
The modal SHALL preserve the existing shared mechanics across all type-toggle states where applicable: chip-style attendee selector in the header (hidden for Shop), title preset chips (per-type preset source), preset-pill-with-detail title pattern, modern theme.

#### Scenario: Attendee picker behaves identically across applicable types
- **GIVEN** the modal is in any type that supports attendees (Appointment, Reminder, To-Do)
- **WHEN** the user selects "Aria" from the header chip row
- **THEN** the chip is highlighted and the header text updates to reflect the selection
- **AND** subsequent toggle changes between attendee-supporting types preserve the selection

### Requirement: Per-type preset source
The title preset chip row SHALL pull from a different preset collection per type:
- Appointment, Reminder, To-Do: `users/{uid}/titlePresets/`
- Shop: `users/{uid}/shoppingPresets/`

#### Scenario: Shop type shows shopping presets
- **WHEN** the user toggles to Shop
- **THEN** the preset chip row shows items like "Milk", "Bread", "Eggs" (from shoppingPresets)
- **AND** event presets like "Doctor", "School" do not appear

#### Scenario: Reminder type shows event presets
- **WHEN** the user toggles to Reminder
- **THEN** the preset chip row shows items like "Doctor", "School", "Visit Friends" (from titlePresets)
