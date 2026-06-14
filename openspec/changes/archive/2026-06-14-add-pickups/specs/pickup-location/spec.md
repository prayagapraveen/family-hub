## ADDED Requirements

### Requirement: Structured location on a pickup
A pickup MAY carry a structured location with an optional name, address, coordinates (latitude/longitude), and a maps link. The location SHALL be displayed in the pickup's list and detail views.

#### Scenario: Manual entry
- **WHEN** a member types a place name or address into the location field and saves
- **THEN** that location is stored and shown on the pickup

#### Scenario: Displayed where shown
- **WHEN** a pickup has a location
- **THEN** its name/address is visible wherever the pickup appears

### Requirement: Paste a shared maps link
The system SHALL accept a pasted Google or Apple Maps link as a location, store the raw link, and extract coordinates from the link when they are present in its URL — without any network call or geocoding service.

#### Scenario: Link with coordinates
- **WHEN** a member pastes a maps link that contains coordinates in the URL
- **THEN** the link is stored and the coordinates are extracted onto the location

#### Scenario: Link without parseable coordinates
- **WHEN** a member pastes a shortened or coordinate-less maps link
- **THEN** the link is still stored and usable for navigation, with no error

### Requirement: One-tap navigation
Tapping a pickup's location SHALL open the device's maps/navigation, using the stored maps link if present, otherwise the coordinates, otherwise the address or name as a query.

#### Scenario: Open navigation
- **WHEN** a member taps a pickup's location
- **THEN** the maps app or site opens directed to that place

#### Scenario: Falls back gracefully
- **WHEN** a location has only an address (no link or coordinates)
- **THEN** tapping it opens maps searching for that address
