## ADDED Requirements

### Requirement: Consent gate before non-essential processing
The system SHALL obtain user consent before initializing or sending data to non-essential SDKs (analytics, marketing) and push-notification token registration. Essential processing required to provide the core service (authentication, the family data store) MAY proceed. Until consent is granted, non-essential collection MUST NOT occur.

#### Scenario: No analytics before consent
- **WHEN** a new user has not yet made a consent choice
- **THEN** the analytics SDK is not initialized and no analytics events are sent

#### Scenario: Decline keeps non-essential off
- **WHEN** the user declines consent
- **THEN** analytics and push-token registration remain disabled while core features still work

#### Scenario: Grant enables collection
- **WHEN** the user grants consent
- **THEN** analytics may initialize and push registration may proceed, and the choice is persisted across launches

### Requirement: Consent state is persisted and revocable
The system SHALL persist the user's consent choice and SHALL let the user change it later from settings; revoking consent MUST stop further non-essential collection.

#### Scenario: Choice survives reload
- **WHEN** the user has made a consent choice and reloads the app
- **THEN** the prior choice is applied without re-prompting

#### Scenario: Revoke from settings
- **WHEN** the user turns consent off in settings
- **THEN** non-essential SDKs stop collecting from that point

### Requirement: Sensitive data protected in transit and at rest
Item data and media (which may reveal home layout and item locations) SHALL be transmitted over TLS and stored encrypted at rest by the provider, with access restricted to family members by security rules. Public/unauthenticated access to media MUST NOT be possible.

#### Scenario: Media is not publicly accessible
- **WHEN** someone without family membership obtains a media path
- **THEN** they cannot download the file without an authorized, member-scoped request
