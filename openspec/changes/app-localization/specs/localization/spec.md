## ADDED Requirements

### Requirement: Five supported languages with English fallback
The system SHALL support English, German, French, Italian, and Spanish for all UI text, with English as the source of truth and the fallback for any missing translation key.

#### Scenario: Missing key falls back to English
- **WHEN** a string key is absent from the active language's resources
- **THEN** the English text is shown (the UI is never blank)

#### Scenario: Switching language re-renders UI text
- **WHEN** the active language changes
- **THEN** visible UI text updates to that language without a full reload

### Requirement: Device-locale default
The system SHALL select the initial language from the device locale when it matches one of the five supported languages, otherwise default to English.

#### Scenario: Supported device locale
- **GIVEN** a device set to French and no saved preference
- **WHEN** the app first launches
- **THEN** the UI is in French

#### Scenario: Unsupported device locale
- **GIVEN** a device set to Japanese and no saved preference
- **WHEN** the app first launches
- **THEN** the UI is in English

### Requirement: User-selectable, persisted language
The system SHALL provide a Language setting where the user can choose any of the five languages; the choice SHALL persist across launches and override the device default.

#### Scenario: Change and persist
- **WHEN** the user selects German in the Language setting
- **THEN** the UI switches to German immediately and remains German on the next launch

#### Scenario: Saved preference overrides device locale
- **GIVEN** a saved language of Italian on a French device
- **WHEN** the app launches
- **THEN** the UI is in Italian

### Requirement: All UI strings are translatable
The system SHALL resolve every user-facing UI string through translation keys (no hard-coded display literals), including navigation labels/titles, buttons, form labels and placeholders, empty states, validation and confirmation messages across all screens.

#### Scenario: No untranslated literal on a screen
- **WHEN** a screen renders in a non-English language
- **THEN** its visible text comes from that language's resources (no English literal leaks through except via the fallback)

### Requirement: Interpolation and pluralization
The system SHALL use translation interpolation and plural rules for dynamic text (inserted values and counts) instead of string concatenation.

#### Scenario: Pluralized count
- **WHEN** the bill count is 1 vs 3
- **THEN** the text uses the correct singular/plural form for the active language

#### Scenario: Interpolated value
- **WHEN** a string includes a member name (e.g. "added by {name}")
- **THEN** the name is interpolated into the translated template
