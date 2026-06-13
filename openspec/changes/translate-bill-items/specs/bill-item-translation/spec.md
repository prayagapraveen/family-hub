## ADDED Requirements

### Requirement: Opt-in setting for bill-item translation
The system SHALL provide a user setting that enables or disables translation of scanned bill item names. The setting MUST default to disabled, MUST persist across launches via the existing settings storage, and MUST be reachable from the Settings screen with a localized label.

#### Scenario: Default off for new users
- **WHEN** a user has never changed the setting
- **THEN** bill-item translation is disabled and no translation lines appear on bills

#### Scenario: Enabling persists
- **WHEN** the user turns the "Translate scanned item names" toggle on
- **THEN** the preference is saved and remains on after reloading or relaunching the app

#### Scenario: Disabling hides all translations
- **WHEN** the setting is turned off
- **THEN** no item shows a translation line, regardless of dictionary matches or language

### Requirement: Dictionary-based item-name translation
The system SHALL translate a scanned item name using only a bundled static dictionary of the five supported languages (`en`, `de`, `fr`, `it`, `es`), with no network call or machine translation. Matching MUST be case- and whitespace-insensitive using the same normalization as the stored `normalizedName`. Unknown items MUST NOT produce a translation.

#### Scenario: Known item translated to the user's language
- **WHEN** the setting is on, the user's language is English, and a bill item reads "Milch"
- **THEN** the item shows the translation "Milk" derived from the bundled dictionary

#### Scenario: Unknown item shows no translation
- **WHEN** the setting is on and a bill item is not present in the dictionary
- **THEN** only the original item name is shown, with no translation line and no error

#### Scenario: Case and whitespace insensitive match
- **WHEN** a bill item reads "  BROT " and the dictionary contains "brot"
- **THEN** the item is matched and translated as if it read "Brot"

### Requirement: Suppress translation when languages match
The system SHALL determine the item's source language from the dictionary match and MUST NOT show a translation line when the matched source language equals the user's chosen app language.

#### Scenario: Same language is not translated
- **WHEN** the setting is on, the user's language is German, and a bill item reads "Milch" (a German dictionary term)
- **THEN** no translation line is shown because the item is already in the user's language

#### Scenario: Different language is translated
- **WHEN** the setting is on, the user's language is French, and a bill item reads "Milch"
- **THEN** the item shows the French form "Lait" beneath the original

#### Scenario: No target form available
- **WHEN** a dictionary entry has no form for the user's language
- **THEN** no translation line is shown for that item

### Requirement: Display the translation as a secondary line
The system SHALL keep the original scanned item name as the primary label and SHALL render any translation beneath it in a smaller, visually de-emphasized style, wherever scanned item names are shown to the user — the Bill detail screen and the Insights top-cost / most-bought lists. The original name MUST never be replaced or overwritten.

#### Scenario: Original stays primary
- **WHEN** an item "Eier" is translated for an English user
- **THEN** "Eier" remains the primary item label and "Eggs" appears below it in a smaller muted font

#### Scenario: Updates on language switch
- **WHEN** the user switches the app language while viewing a bill
- **THEN** the translation lines re-render to the newly chosen language (or disappear when they now match the item's language)

### Requirement: Only translate genuine purchased line items
On the Bill detail screen the system SHALL show a translation only for line items that have **both** a price and a quantity present. A line missing money or quantity is treated as a non-item (e.g. a parsed heading or noise) and MUST NOT show a translation, even when the word exists in the dictionary.

#### Scenario: Priced, quantified item is translated
- **WHEN** the setting is on, the user's language is English, and a line reads "Milch" with a quantity and a price
- **THEN** the "Milk" translation line is shown

#### Scenario: Line missing price or quantity is not translated
- **WHEN** a line has no price, or no quantity
- **THEN** no translation line is shown for it, regardless of any dictionary match
