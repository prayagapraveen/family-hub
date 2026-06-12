## ADDED Requirements

### Requirement: Sign-in screen offers both Google OAuth and email/password
The sign-in screen SHALL present two authentication options: a Google sign-in button (Google OAuth via Firebase) and the existing email/password form. Both SHALL be functional from the same screen without requiring navigation.

#### Scenario: Both options visible
- **WHEN** the user opens the sign-in screen
- **THEN** the screen shows a "Continue with Google" button at the top
- **AND** the email + password form below
- **AND** a divider with "or" between them

#### Scenario: Google sign-in success
- **WHEN** the user taps "Continue with Google" and completes the OAuth flow
- **THEN** the system creates or refreshes the Firebase auth session
- **AND** the user is routed based on whether they have a `users/{uid}` doc (existing user → main app; new user → onboarding)

#### Scenario: Email/password sign-in unchanged
- **WHEN** the user enters valid email and password and taps "Sign in"
- **THEN** the system authenticates via Firebase email/password (today's behavior)
- **AND** routing follows the same user-doc check as Google sign-in

### Requirement: Sign-up screen mirrors sign-in
The sign-up screen SHALL also offer both Google OAuth and email/password creation options, with the same layout and routing behavior post-creation.

#### Scenario: New user via Google
- **WHEN** a brand-new user taps "Continue with Google" on the sign-up screen
- **THEN** the OAuth flow runs
- **AND** because no `users/{uid}` doc exists, they are routed to the onboarding screen

#### Scenario: New user via email
- **WHEN** a brand-new user fills out email + password and taps "Create account"
- **THEN** the Firebase user is created
- **AND** they are routed to onboarding

### Requirement: Auth provider recorded on user doc
The system SHALL record which provider (`'password'` or `'google'`) the user used at account creation in the `users/{uid}.authProvider` field.

#### Scenario: Google provider recorded
- **GIVEN** a user signs up via Google OAuth
- **WHEN** their `users/{uid}` doc is created
- **THEN** `authProvider: 'google'` is set

#### Scenario: Password provider recorded
- **GIVEN** a user signs up via email/password
- **WHEN** their `users/{uid}` doc is created
- **THEN** `authProvider: 'password'` is set

### Requirement: Display name and photo from OAuth profile
For Google OAuth users, the system SHALL initialize `displayName` and `photoURL` on the user doc from the Google profile data when available.

#### Scenario: Google profile imported
- **GIVEN** a Google account with displayName "Aria Smith" and photoURL set
- **WHEN** the user signs up via Google
- **THEN** `users/{uid}.displayName` is "Aria Smith"
- **AND** `users/{uid}.photoURL` is the Google profile image URL

#### Scenario: Email user prompts for displayName during onboarding
- **GIVEN** a user who signed up via email/password (no profile data)
- **WHEN** they reach onboarding
- **THEN** the onboarding screen includes a displayName input that defaults to the email local-part
- **AND** the value entered is saved to `users/{uid}.displayName`
