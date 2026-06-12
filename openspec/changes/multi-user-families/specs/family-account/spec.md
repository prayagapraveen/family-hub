## ADDED Requirements

### Requirement: Family document
The system SHALL persist each family at `families/{familyId}` with the fields: `familyId` (matches doc id), `name` (string, max 60 chars; default derived from creator's displayName per the rule below), `createdAt` (server timestamp), `createdBy` (uid of the user who created the family).

#### Scenario: Family auto-created with surname-style default name
- **WHEN** a first-time user with displayName "Praveen Prayaga" picks "Start a new family"
- **THEN** the system creates a new `families/{familyId}` document
- **AND** `name` defaults to "The Prayaga Family" (last whitespace-separated alphabetic token used as surname)
- **AND** `createdBy` is set to the user's uid
- **AND** the user's `users/{uid}.familyId` is set to the new familyId

#### Scenario: Single-name displayName falls back to possessive form
- **WHEN** a user with displayName "Aria" picks "Start a new family"
- **THEN** `name` defaults to "Aria's Family"

#### Scenario: Non-alphabetic last token also falls back to possessive form
- **WHEN** a user with displayName "User 123" picks "Start a new family"
- **THEN** `name` defaults to "User 123's Family" (because "123" is not a plausible surname)

### Requirement: User document
The system SHALL persist each authenticated user at `users/{uid}` with the fields: `familyId` (string), `email` (string), `displayName` (string), `photoURL` (string or null), `authProvider` (`'password'` or `'google'`), `createdAt` (server timestamp), `joinedFamilyAt` (server timestamp). The user doc is created the moment the user completes onboarding (either by starting or joining a family).

#### Scenario: User doc created on first onboarding completion
- **WHEN** a newly-authenticated user completes onboarding
- **THEN** the system writes `users/{uid}` with all required fields
- **AND** `familyId` references either the newly created family or the joined family

#### Scenario: User doc absent → onboarding required
- **GIVEN** a user has signed in but has no `users/{uid}` document
- **WHEN** the app initializes
- **THEN** the user is routed to the onboarding screen
- **AND** the user cannot access the main app until they complete onboarding

### Requirement: Family-name editing
The system SHALL allow any account-holder member to edit the family name from the member-management screen.

#### Scenario: Edit family name
- **WHEN** an account-holder taps the family name on the member-management screen and saves a new value
- **THEN** the `families/{familyId}.name` is updated
- **AND** other family members see the updated name within seconds (via realtime listener)

#### Scenario: Family name validation
- **WHEN** the user enters an empty string or more than 60 characters
- **THEN** the save is blocked with a validation message

### Requirement: Leave family
The system SHALL allow an account-holder member to leave their family, but SHALL block the action when they are the only account-holder remaining.

#### Scenario: Successful leave
- **GIVEN** a family has two account-holder members
- **WHEN** one of them taps "Leave family" and confirms
- **THEN** the system removes their member record
- **AND** their `users/{uid}` document is deleted
- **AND** they are signed out and routed to the sign-in screen
- **AND** their old shared data (events they created, etc.) remains in the family with `createdBy` pointing to their now-removed uid

#### Scenario: Block leave when sole account-holder
- **GIVEN** a family has only one account-holder (and any number of tracked-only members)
- **WHEN** the account-holder taps "Leave family"
- **THEN** the system shows an error: "You are the only account-holder. Invite another adult before leaving."
- **AND** the leave action is not performed
