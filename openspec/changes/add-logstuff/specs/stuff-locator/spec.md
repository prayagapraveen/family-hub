## ADDED Requirements

### Requirement: Add a household item
The system SHALL let a family member create an item with a required `name` and `location`, and optional `description`, photo(s), and a voice note. New items SHALL record the creator and creation time via the existing authorship helpers and SHALL be scoped to the member's family.

#### Scenario: Create with required fields
- **WHEN** a member enters a name and location and saves
- **THEN** the item is created in the family's store with `createdBy`/`createdAt` set and appears for all family members

#### Scenario: Required fields missing
- **WHEN** a member tries to save with an empty name or empty location
- **THEN** the save is blocked and a clear validation message is shown

#### Scenario: Add completes quickly
- **WHEN** a member saves a text-only item
- **THEN** the item is persisted and visible within ~2 seconds under normal conditions

### Requirement: Capture photos with client-side compression
The system SHALL allow attaching one or more photos captured via the browser camera or file picker, and MUST compress and resize each photo on-device and generate a thumbnail before upload. Photos SHALL be stored in family-scoped Firebase Storage.

#### Scenario: Photo is compressed before upload
- **WHEN** a member attaches a multi-megapixel photo
- **THEN** the uploaded image is downscaled/compressed (e.g. ≤ ~1280px, reduced quality) and a thumbnail is produced

#### Scenario: Oversized or non-image upload is rejected
- **WHEN** an upload exceeds the image size limit or is not an image type
- **THEN** Storage rules reject it and the user sees an error

#### Scenario: Camera permission denied falls back to text
- **WHEN** camera/file access is denied
- **THEN** the user can still create the item with text only

### Requirement: Capture a voice note
The system SHALL allow recording a short voice note stored as audio in family-scoped Storage, with an optional manual caption used for search. Auto-transcription is not required for MVP.

#### Scenario: Record and play back
- **WHEN** a member records a voice note and saves the item
- **THEN** other members can play the voice note on the item

#### Scenario: Voice exceeds limit
- **WHEN** a voice recording exceeds the allowed size/length
- **THEN** it is rejected by Storage rules / client check with a clear message

#### Scenario: Microphone denied falls back to typing
- **WHEN** microphone access is denied
- **THEN** the user can still create the item with text (and optionally a typed caption)

### Requirement: Keyword search across items
The system SHALL provide keyword search that matches an item's name, location, description, and voice caption, returning results instantly from locally synced data.

#### Scenario: Match by location
- **WHEN** a member searches a word that appears in an item's location
- **THEN** that item appears in the results

#### Scenario: Match by voice caption
- **WHEN** the query matches text in an item's voice caption
- **THEN** that item appears in the results

#### Scenario: Fast response
- **WHEN** a family has up to ~1000 items
- **THEN** search results update in under ~1 second

### Requirement: View item with trust signals
The item detail SHALL show name, location, description, photos, voice playback, last-updated time, and **last updated by** (resolved to a member name).

#### Scenario: Shows who last updated
- **WHEN** a member opens an item that was last edited by another member
- **THEN** the detail shows that member's name and the last-updated time

### Requirement: Edit and soft-delete items
The system SHALL let members edit an item's fields and media, and SHALL soft-delete items (recoverable) rather than immediately destroying them; a soft-deleted item SHALL stop appearing in lists and search. Authorship `updatedBy`/`updatedAt` SHALL be set on edit.

#### Scenario: Edit updates authorship
- **WHEN** a member edits an item
- **THEN** `updatedBy`/`updatedAt` reflect that member and time

#### Scenario: Soft delete hides the item
- **WHEN** a member deletes an item (confirmed)
- **THEN** it disappears from lists and search but is retained for the recovery window

### Requirement: Family data isolation
Items, photos, and voice notes SHALL be readable and writable only by members of the owning family; cross-family access MUST be denied by Firestore and Storage rules.

#### Scenario: Non-member is blocked
- **WHEN** a signed-in user who is not in the family requests its items or media
- **THEN** the request is denied by security rules

### Requirement: Offline-first behaviour
The system SHALL allow adding, viewing, and searching items without a network connection, queue changes locally, and sync automatically when connectivity returns, resolving concurrent edits last-write-wins.

#### Scenario: Add while offline
- **WHEN** a member adds an item with no connection
- **THEN** the item is usable locally and is uploaded once the device is back online

#### Scenario: Cross-device sync
- **WHEN** a member edits an item on one device while online
- **THEN** other logged-in devices reflect the change within a few seconds

### Requirement: Per-family freemium item cap
A free-plan family SHALL be limited to a fixed number of active items (MVP: 5). The cap MUST be enforced both client-side (with an upgrade prompt) and server-side via a `families/{familyId}.itemCount` counter checked in Firestore rules. A paid plan SHALL remove the cap.

#### Scenario: Free family hits the cap
- **WHEN** a free family already has 5 active items and a member tries to add another
- **THEN** the create is blocked client-side and by rules, and an upgrade prompt is shown

#### Scenario: Soft delete frees a slot
- **WHEN** a free family at the cap soft-deletes an item
- **THEN** the counter decreases and a new item can be added

#### Scenario: Paid family is uncapped
- **WHEN** a family's plan is paid
- **THEN** item creation is not blocked by the free cap

### Requirement: Onboarding suggestions
When a family's store is empty, the system SHALL suggest common items to log (e.g. passport, keys, documents) to seed first use.

#### Scenario: Empty state suggests items
- **WHEN** a member opens an empty LogStuff section
- **THEN** suggested starter items are offered as quick add prompts
