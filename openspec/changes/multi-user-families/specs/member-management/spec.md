## ADDED Requirements

### Requirement: Member document
The system SHALL persist family members at `families/{familyId}/members/{memberId}` with the fields: `memberId` (matches doc id), `familyId` (string), `uid` (Firebase auth uid for account-holders, `null` for tracked-only), `name` (string, max 50 chars), `relationship` (`'self' | 'spouse' | 'child' | 'parent' | 'other'`), `email` (string or null — set for account-holders), `emoji` (string or null), `avatarColor` (string), `createdAt` (server timestamp), `updatedAt` (server timestamp), `createdBy` (uid).

#### Scenario: Account-holder member created on family creation
- **WHEN** a user creates a new family during onboarding
- **THEN** the system writes a member record with `uid: <user-uid>`, `relationship: 'self'`, `name: <displayName>`, `email: <user-email>`

#### Scenario: Account-holder member created on invitation acceptance
- **WHEN** a user redeems a valid invitation code
- **THEN** the system writes a member record with `uid: <user-uid>`, `email: <user-email>`, and a default relationship of `'spouse'` (the inviter can edit afterward)

#### Scenario: Tracked-only member created via "Add a person"
- **WHEN** an account-holder uses "Add a person we're tracking" and submits the form
- **THEN** the system writes a member record with `uid: null`, `email: null`, and the supplied name/relationship/emoji/color

### Requirement: Member-management screen
The system SHALL provide a member-management screen accessible from the main navigation. The screen SHALL show:

- The family name (editable inline by any account-holder)
- A list of all members, with a visual badge distinguishing account-holders from tracked-only
- Each row: avatar, name, relationship, badge ("Account holder" or "Tracked"), edit and remove actions
- An "Invite someone" button (opens the invitation flow)
- An "Add a person we're tracking" button (opens a form for tracked-only members)
- The current user's row marked "(You)" and not removable by the user themselves
- A "Leave family" link at the bottom (subject to the constraint in family-account spec)

#### Scenario: Account-holder badge visible
- **GIVEN** a family with two account-holders and three tracked-only members
- **WHEN** the user opens the member-management screen
- **THEN** the two account-holders show a "Account holder" badge
- **AND** the three tracked-only members show a "Tracked" badge

#### Scenario: Add tracked-only member
- **WHEN** the user taps "Add a person we're tracking" and submits name="Aria", relationship="child", emoji="👧"
- **THEN** a new member record is written with `uid: null`
- **AND** Aria appears in the member list immediately
- **AND** Aria is selectable as an attendee on events, todos, etc.

### Requirement: Edit member
The system SHALL allow any account-holder to edit a member's `name`, `relationship`, `emoji`, and `avatarColor`. The `uid` and `email` of an account-holder member SHALL NOT be editable.

#### Scenario: Edit name and emoji
- **WHEN** an account-holder edits a tracked member's name from "Aria" to "Aria Smith" and changes emoji to "🧒"
- **THEN** the member record is updated
- **AND** the changes appear across all surfaces (calendar, modal, lists)

#### Scenario: uid and email read-only on account-holders
- **GIVEN** the editor is open for an account-holder member
- **THEN** the `uid` and `email` fields are displayed but not editable

### Requirement: Remove member
The system SHALL allow any account-holder to remove any other member, with confirmation. Removing an account-holder SHALL NOT delete their Firebase auth account but SHALL revoke their access to this family's data immediately.

#### Scenario: Remove tracked-only member
- **WHEN** an account-holder taps "Remove" on a tracked-only member and confirms
- **THEN** the member record is deleted
- **AND** events/todos/etc. that reference the member by `attendeeId` continue to display the historical name (read from a denormalized snapshot, or fall back to "Removed member")

#### Scenario: Remove account-holder
- **GIVEN** Family A has account-holders Praveen and Spouse
- **WHEN** Praveen removes Spouse
- **AND** Spouse currently has the app open
- **THEN** Spouse's member record is deleted
- **AND** within seconds, Spouse's app realizes (via security-rule-rejected reads or their `users/{uid}.familyId` invalidation) and signs them out / routes to onboarding

#### Scenario: Cannot self-remove via the remove button
- **GIVEN** the member-management screen
- **WHEN** the current user views their own row
- **THEN** the "Remove" action is hidden or disabled (they can use "Leave family" instead, subject to constraints)

### Requirement: Member visibility across the app
Every existing surface that displayed family members (the attendee chip row in Quick Add, the member picker on event detail, the calendar list view, the family list) SHALL continue to function with the new `families/{familyId}/members/` source. There SHALL be no behavioral regression for tracked-only members compared to today's family member experience.

#### Scenario: Quick Add attendee chips
- **GIVEN** a family with both account-holder and tracked-only members
- **WHEN** the user opens the Quick Add modal
- **THEN** the attendee chip row shows Me, every member of either flavor, and Everyone
- **AND** the chips are visually identical regardless of member flavor (only the management screen distinguishes)

#### Scenario: Calendar list view
- **GIVEN** events whose `attendeeId` references a tracked-only member
- **WHEN** the calendar list view renders
- **THEN** the member's name and emoji appear correctly on the event row
