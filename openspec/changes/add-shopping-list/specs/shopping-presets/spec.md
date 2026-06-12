## ADDED Requirements

### Requirement: Shopping item usage tracking
The system SHALL track how often each distinct item title is added by the family at `families/{familyId}/shoppingUsage/{normalizedId}`, where `normalizedId` is the case- and whitespace-insensitive form of the title, storing `title` (the display form), `count`, `suppressed` (boolean, default false), and `updatedAt`.

#### Scenario: Increment usage on add
- **WHEN** a family member adds an item titled "Milk"
- **THEN** the usage doc at the normalized id for "milk" is created or incremented, recording `count` and the display `title`

#### Scenario: Case- and whitespace-insensitive matching
- **WHEN** a member adds "  milk " after "Milk" was already added
- **THEN** both increments map to the same usage document

### Requirement: Auto-promotion to presets
The system SHALL maintain shopping presets at `families/{familyId}/shoppingPresets/{id}` and auto-promote an item title to a preset (with `source: 'auto'`) once its usage `count` reaches 3, unless that title's usage is suppressed.

#### Scenario: Auto-promote a frequently added item
- **GIVEN** "Bread" has been added twice
- **WHEN** a member adds "Bread" a third time
- **THEN** the system creates a preset with name "Bread" and `source: 'auto'`
- **AND** the preset appears as a quick-pick chip in the add-item surface

#### Scenario: Suppressed title does not promote
- **GIVEN** a usage doc whose `suppressed` is true
- **WHEN** the title reaches the promotion threshold
- **THEN** no preset is created

### Requirement: Manage shopping presets
The system SHALL allow family members to add presets manually (`source: 'manual'`) and to remove presets; removing an auto preset SHALL suppress its usage so it does not immediately re-promote.

#### Scenario: Remove an auto preset
- **WHEN** a member removes an auto-promoted preset
- **THEN** the preset is deleted
- **AND** the corresponding usage doc is marked `suppressed: true`

#### Scenario: Add a manual preset
- **WHEN** a member adds a preset "Eggs" manually
- **THEN** a preset with name "Eggs" and `source: 'manual'` is created
