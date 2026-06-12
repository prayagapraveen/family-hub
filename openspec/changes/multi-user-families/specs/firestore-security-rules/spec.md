## ADDED Requirements

### Requirement: User documents readable and writable only by their owner
A signed-in user SHALL be able to read and write `users/{uid}` and any subcollection under it only when `uid == request.auth.uid`. All other users (signed in or not) SHALL be denied.

#### Scenario: Owner reads own user doc
- **GIVEN** user A signed in with uid "abc"
- **WHEN** they read `users/abc`
- **THEN** the read succeeds

#### Scenario: User cannot read another user's doc
- **GIVEN** user A signed in with uid "abc"
- **WHEN** they attempt to read `users/xyz`
- **THEN** the read is denied

#### Scenario: User cannot write to another user's subcollection
- **WHEN** user A attempts to write `users/xyz/fcmTokens/some-token`
- **THEN** the write is denied

### Requirement: Family-scoped data accessible only to family members
A signed-in user SHALL be able to read and write any document under `families/{familyId}/` (including nested subcollections) only when their `users/{uid}.familyId == familyId`. All other users SHALL be denied.

#### Scenario: Member of family A reads family A data
- **GIVEN** user A's `users/A.familyId == "fam1"`
- **WHEN** they read `families/fam1/events/evt-123`
- **THEN** the read succeeds

#### Scenario: Member of family A cannot read family B data
- **GIVEN** user A's `users/A.familyId == "fam1"`
- **WHEN** they attempt to read `families/fam2/events/evt-456`
- **THEN** the read is denied

#### Scenario: Unauthenticated user denied
- **GIVEN** no auth session
- **WHEN** any read or write to any path is attempted
- **THEN** the request is denied

### Requirement: Invitation reads broadly allowed for code lookup
Any signed-in user SHALL be able to read invitation documents at `families/{familyId}/invitations/{inviteId}` regardless of which family they belong to. This is required so the join flow can find an invitation by code before the user is in the family. Writes and deletes on invitations SHALL be restricted to family members (so an attacker can't tamper with invitations they didn't create).

#### Scenario: Authenticated user can read invitation by code
- **GIVEN** any signed-in user (regardless of familyId)
- **WHEN** they query `families/{*}/invitations/` with a `where('code', '==', '342817')` filter
- **THEN** the query succeeds and returns the matching doc if any

#### Scenario: Non-family-member cannot delete invitation
- **GIVEN** user A is in family-1
- **WHEN** they attempt to delete `families/family-2/invitations/some-invite`
- **THEN** the write is denied

### Requirement: Rule tests run in CI using the Firebase emulator
The repository SHALL include a suite of security-rule tests using the Firebase Rules emulator. The tests SHALL cover, at minimum:

- Owner reads own user doc → allowed
- Cross-user read of user doc → denied
- Cross-family read of any family doc → denied
- Same-family read of family doc → allowed
- Unauthenticated read → denied
- Invitation read by any authed user → allowed
- Invitation write by non-family-member → denied
- After "leave family" (familyId removed from user doc), previously accessible family data becomes denied

These tests SHALL be runnable via `npm run test:rules` and SHALL pass before any deploy.

#### Scenario: Rule test suite runs
- **WHEN** a developer runs `npm run test:rules`
- **THEN** the Firebase emulator starts
- **AND** every rule test passes
- **AND** the suite exits with code 0

### Requirement: Helpful denial messages in development
When a rule denial occurs in development, the client SHALL surface a clear, debug-friendly error message via the existing logging system (not just a generic "Permission denied"). Production builds SHALL strip or anonymize these details.

#### Scenario: Dev sees rule denial detail
- **GIVEN** the app is running in dev mode
- **WHEN** a Firestore operation is denied by rules
- **THEN** the console logs include the path attempted, the operation type, and the user's familyId

#### Scenario: Production hides rule denial detail
- **GIVEN** a production build
- **WHEN** a rule denial occurs
- **THEN** the user sees a generic error message ("Something went wrong, please try again")
- **AND** detailed path/operation info is not exposed to the client UI
