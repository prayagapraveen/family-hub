## ADDED Requirements

### Requirement: Shared collections moved to family namespace
The system SHALL store the following collections under `families/{familyId}/` rather than `users/{uid}/`:

- `families/{familyId}/members/` (replaces `users/{uid}/familyMembers/`)
- `families/{familyId}/events/` (replaces `users/{uid}/events/`)
- `families/{familyId}/titlePresets/` (replaces `users/{uid}/titlePresets/`)
- `families/{familyId}/titleUsage/` (replaces `users/{uid}/titleUsage/`)

All client code that reads or writes these collections SHALL use the family-scoped path. There SHALL be no remaining production code paths that read from or write to the old `users/{uid}/familyMembers/`, `users/{uid}/events/`, `users/{uid}/titlePresets/`, or `users/{uid}/titleUsage/` paths.

#### Scenario: Event create writes to family path
- **WHEN** a user creates an event via the Quick Add modal
- **THEN** the event is written to `families/{familyId}/events/{eventId}`
- **AND** no write occurs to any path under `users/{uid}/events/`

#### Scenario: Event listener subscribes to family path
- **WHEN** the Calendar list view subscribes to events
- **THEN** the subscription is on `families/{familyId}/events/`
- **AND** events appear for any family member viewing the calendar from any device

#### Scenario: Title presets shared across family
- **GIVEN** family member A and family member B both signed in
- **WHEN** member A creates a custom title preset "Therapy"
- **THEN** member B sees the preset in their Quick Add modal within seconds (via realtime listener)

### Requirement: Per-user collections retained at user namespace
The following collections SHALL remain under `users/{uid}/` (per-user, per-device, not shared across the family):

- `users/{uid}/notificationPreferences/` (one doc per device or single doc with per-device map — implementation detail)
- `users/{uid}/fcmTokens/` (push notification registrations)
- `users/{uid}/uiState/` (last-used Quick Add type, dismissed banners, etc.)

#### Scenario: FCM token written per-user
- **WHEN** the client registers an FCM token after sign-in
- **THEN** the token is written to `users/{uid}/fcmTokens/{tokenId}`
- **AND** no write occurs to any family-scoped path

### Requirement: Authorship fields injected on every shared write
Every write to a family-scoped document SHALL include `createdBy: <uid>` (on creation) and `updatedBy: <uid>`, `updatedAt: <serverTimestamp>` (on every write). This SHALL be enforced at the service layer via a `withAuthorship(data, uid)` helper.

#### Scenario: Event creation populates createdBy
- **WHEN** user with uid "abc" creates an event
- **THEN** the event document includes `createdBy: "abc"`, `createdAt: <serverTimestamp>`, `updatedBy: "abc"`, `updatedAt: <serverTimestamp>`

#### Scenario: Event update populates updatedBy
- **WHEN** user with uid "xyz" updates an existing event (createdBy "abc")
- **THEN** the event document's `createdBy` remains "abc"
- **AND** `updatedBy` is set to "xyz"
- **AND** `updatedAt` is refreshed

### Requirement: Member name snapshot for historical attribution
When a member is removed, references to them by `attendeeId`, `createdBy`, etc. on existing documents SHALL continue to display a recognizable name. The system SHALL achieve this either by snapshotting `attendeeName` on the event/todo/etc. at write time, or by gracefully degrading to "Removed member" when lookup fails.

#### Scenario: Removed member's events still readable
- **GIVEN** an event whose `attendeeId` references a member who has since been removed
- **WHEN** the event is rendered in the calendar list view
- **THEN** the row displays the attendee's historical name (snapshot) or "Removed member" as a fallback
- **AND** the app does not crash or render an empty row

#### Scenario: Removed user's createdBy still attributable
- **GIVEN** a shared document with `createdBy` pointing to a uid no longer present in the family
- **WHEN** the UI shows authorship
- **THEN** the display reads "Added by [historical name] (removed)" or simply "Added by a removed member" — never an empty string or a raw uid
