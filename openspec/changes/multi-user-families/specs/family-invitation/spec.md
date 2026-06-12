## ADDED Requirements

### Requirement: Invitation document
The system SHALL persist invitations at `families/{familyId}/invitations/{inviteId}` with the fields: `inviteId` (matches doc id), `code` (6-digit string, indexed), `createdBy` (uid), `createdAt` (server timestamp), `expiresAt` (server timestamp = createdAt + 24h), `consumedAt` (server timestamp or null), `consumedBy` (uid or null).

#### Scenario: Generate invitation
- **WHEN** an account-holder taps "Invite someone" on the member-management screen
- **THEN** the system generates a 6-digit code (cryptographically random, not 000000 or sequential)
- **AND** writes a new invitation document with `code`, `createdBy`, `expiresAt = now + 24h`, `consumedAt: null`
- **AND** displays the code to the inviter on screen, with a copy button and a native share button

### Requirement: Code uniqueness
The system SHALL ensure no two active (unexpired, unconsumed) invitations across the entire app share the same code at any moment in time.

#### Scenario: Code collision detected
- **GIVEN** an existing invitation with code "342817" that is unconsumed and unexpired
- **WHEN** the system attempts to generate another invitation
- **AND** the random number generator produces "342817"
- **THEN** the system regenerates a new code and re-checks
- **AND** the persisted invitation has a code different from any existing active one

### Requirement: Invitation redemption
The system SHALL allow an authenticated user without an existing `users/{uid}` doc to redeem a 6-digit code to join an existing family.

#### Scenario: Successful redemption
- **GIVEN** an authenticated user on the onboarding "Join an existing family" screen
- **AND** an active invitation with code "342817" for `familyId: family-abc`
- **WHEN** the user enters "342817" and taps "Join"
- **THEN** the system creates `users/{uid}` with `familyId: family-abc`
- **AND** creates a member record at `families/family-abc/members/{newMemberId}` with the user's uid
- **AND** marks the invitation `consumedAt` and `consumedBy: <user uid>`
- **AND** routes the user into the main app

#### Scenario: Invalid code
- **WHEN** the user enters a code that does not match any active invitation
- **THEN** the system shows an error: "That code isn't valid. Check with the person who invited you."
- **AND** the user remains on the join screen

#### Scenario: Expired code
- **GIVEN** an invitation whose `expiresAt` is in the past
- **WHEN** the user enters that code
- **THEN** the system shows an error: "This invitation has expired. Ask for a new one."

#### Scenario: Already-consumed code
- **GIVEN** an invitation with `consumedAt` already set
- **WHEN** the user enters that code
- **THEN** the system shows an error: "This invitation has already been used."

### Requirement: Auto-cleanup of expired invitations
The system SHALL hide expired invitations from the inviter's "active invitations" view.

#### Scenario: Expired invitation hidden
- **GIVEN** an invitation generated 25 hours ago, never consumed
- **WHEN** the inviter opens the member-management screen
- **THEN** the expired invitation does not appear in the active-invitations list
- **AND** a "Generate new code" button is offered instead

### Requirement: Invitation share UX
On code generation, the system SHALL display the code in a large, readable format and SHALL offer the following share affordances:

- **Copy** button — copies the 6-digit code to the clipboard
- **Share** button — opens the platform's native share sheet via `navigator.share` (where supported); falls back to copy with a toast on unsupported platforms
- **QR code thumbnail** — small QR rendered inline encoding the join URL; tapping the thumbnail enlarges it to fill the screen for easy scanning by another device
- **Join URL** — a shareable URL of the form `https://<app-host>/join?code=XYZ` displayed below the code with a Copy-link button. The same URL is encoded in the QR.

#### Scenario: Copy to clipboard
- **WHEN** the inviter taps "Copy"
- **THEN** the 6-digit code is placed on the clipboard
- **AND** a brief toast confirms "Code copied"

#### Scenario: Share via native sheet
- **GIVEN** the user is on a platform supporting `navigator.share`
- **WHEN** the inviter taps "Share"
- **THEN** the native share sheet opens with the message "Join my family on Family Hub. Use code: 342817 or open https://<app-host>/join?code=342817"

#### Scenario: QR code rendered and enlargeable
- **WHEN** the InvitationShareScreen renders for an active invitation
- **THEN** a QR code thumbnail is shown alongside the code
- **AND** the QR encodes the join URL (not just the bare code)
- **WHEN** the inviter taps the QR thumbnail
- **THEN** the QR enlarges to a near-full-screen overlay
- **AND** tapping the overlay (or pressing Esc) dismisses it back to the share screen

#### Scenario: Join URL auto-fills the code on landing
- **GIVEN** an authenticated user without a `users/{uid}` doc
- **WHEN** they open the URL `https://<app-host>/join?code=342817`
- **THEN** the JoinFamilyScreen is shown with the code field pre-populated with "342817"
- **AND** the user only needs to tap "Join" to attempt redemption

#### Scenario: Join URL with malformed code
- **WHEN** the URL `https://<app-host>/join?code=abc` is opened
- **THEN** the JoinFamilyScreen shows an empty code field with an inline hint "The link contained an invalid code. Enter the 6 digits manually."

### Requirement: Existing-user join flow
A user who is already an account-holder in a family SHALL NOT be able to redeem an invitation. (One user belongs to exactly one family in v1.)

#### Scenario: Block redemption when already in a family
- **GIVEN** a signed-in user whose `users/{uid}.familyId` is already set
- **WHEN** they navigate to the join screen and enter a code
- **THEN** the system shows an error: "You're already in a family. Leave your current family first to join another."
- **AND** the redemption is not performed
