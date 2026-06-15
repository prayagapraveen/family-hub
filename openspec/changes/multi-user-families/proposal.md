
## Why

Family Hub today is single-account: every Firebase user owns their own private world. "Family members" are just records inside one account, not real users. That works for one parent tracking everyone's schedules, but it can't deliver the actual product promise — a household where **every adult signs in on their own phone and shares the same calendar, to-dos, and shopping list, in real time**.

Without multi-user families:
- Spouse can't add an item to the shopping list while at the store
- Only one person sees the family's reminders push-notify
- "Who added this?" is unanswerable, because every change is by the same uid
- Future Lists features (reminders, to-dos, shopping, goals) would have to be rebuilt later when multi-user lands, doubling the work

This change is the foundation. Once it ships, every existing surface (calendar, family members, presets) becomes genuinely shared, and follow-up features layer on top cleanly.

## What Changes

- **Firestore namespace shift**: shared family data moves from `users/{uid}/...` to `families/{familyId}/...`. The `users/{uid}/` namespace is retained for *personal* metadata (preferences, FCM tokens, last-used UI state). **BREAKING**: existing test data is not migrated — see Impact section.
- **New `families/{familyId}` document**: each family has its own document with `name`, `createdAt`, `createdBy`. Created automatically when a user first signs up via "Start a new family."
- **New `users/{uid}` document**: each authed user has a top-level user doc with `familyId`, `email`, `displayName`. Replaces the implicit "user is the family" model.
- **Family members collection redesigned**: `families/{familyId}/members/{memberId}` replaces `users/{uid}/familyMembers/`. Members come in two flavors:
  - **Account-holder member** — has a Firebase auth user (`uid` field set), can sign in and edit data
  - **Tracked-only member** — no auth (`uid: null`), used for kids and others whose schedules/goals/todos the family wants to track without giving them an account. Acts as an attendee on events, just like today.
- **Auth providers**:
  - **Email/password** (already supported) continues to work
  - **NEW: Google OAuth** added as a sign-in option. Sign-in screen offers both side by side.
- **Onboarding flow**: first-time users get a one-time choice on first sign-in:
  - **"Start a new family"** → creates a family doc, makes them the first member, lands on the empty home screen
  - **"Join an existing family"** → asks for a 6-digit family code, validates, joins them to that family
- **Family invitation via 6-digit code** (no email sending in v1):
  - Any family member taps "Invite someone" → app generates a 6-digit code valid for 24h
  - Inviter shares the code via whatever channel (text, in person, etc.)
  - Invitee signs up (or signs in), picks "Join an existing family", enters the code, joins the family
  - Code is single-use; consumed when redeemed
- **Member management screen** (replaces today's Family list):
  - Lists all members, distinguishes account-holders from tracked-only
  - Add tracked-only member (kid, parent without a phone) → no invite needed, just creates the record
  - Add account-holder member → opens invite-code share sheet
  - Remove member → confirmation dialog; removes their record but does **not** delete the user's auth account; if they were an account-holder, they lose access to this family's data immediately
  - Leave family → only available when more than one account-holder exists; user becomes "free" and can start a new family or join another
- **Authorship attribution everywhere**: every Firestore write carries `createdBy: uid` and `updatedBy: uid` from `request.auth.uid`. UI surfaces show "Added by Aria" naturally — no picker needed.
- **Roles**: equal — any account-holder can invite, edit, remove anyone (except themselves cannot self-remove if last). No "owner" or "admin" distinction in v1.
- **Adult-only logins**: Firebase auth is restricted to adult users. Children are tracked-only members (no auth). Future change can add managed kid accounts.
- **Firestore security rules**: real rules enforced. A user can read/write only within their `families/{familyId}/...` (where `familyId` matches `users/{uid}.familyId`). User docs are readable by their owner only. Invitation codes are readable by anyone authenticated (so the join flow can find them) but writable only by the inviter.
- **Existing collections moved**:
  - `users/{uid}/familyMembers/` → `families/{familyId}/members/`
  - `users/{uid}/events/` → `families/{familyId}/events/`
  - `users/{uid}/titlePresets/` → `families/{familyId}/titlePresets/` (presets become family-shared — anyone's usage promotes them for everyone)
  - `users/{uid}/titleUsage/` → `families/{familyId}/titleUsage/`
- **Per-user collections (unchanged or new at user-level)**:
  - `users/{uid}/notificationPreferences` (new — per-device notification settings)
  - `users/{uid}/fcmTokens/` (per-device push tokens)
  - `users/{uid}/uiState/` (last-used quick-add type, etc.)

## Capabilities

### New Capabilities
- `family-account`: the `families/{familyId}` entity, family creation, leaving a family, family-name management
- `auth-providers`: Google OAuth sign-in alongside existing email/password; unified sign-in screen with both options
- `family-invitation`: 6-digit family code generation, sharing, and redemption flow
- `member-management`: account-holder vs tracked-only members, add/list/remove, role-equal model
- `firestore-security-rules`: rule-based authorization enforcing family-scoped reads/writes and per-user privacy

### Modified Capabilities
- `data-namespace`: shared collections (events, family members, title presets, usage) move from `users/{uid}/...` to `families/{familyId}/...`. Personal metadata stays at `users/{uid}/...`

## Impact

- **Code (new)**:
  - Auth: Google OAuth provider integration, expanded sign-in/sign-up screens
  - Services: `familyService`, `invitationService`, `memberService`; refactored `eventsService`, `titlePresetsService`, `titleUsageService` to family-scoped paths
  - Slices: `familySlice` rewritten to model the family doc + members; new `invitationSlice`; existing `eventSlice` and `titlePresetsSlice` updated for new paths
  - Screens: onboarding screen ("Start new family" / "Join existing"), invitation share screen, join-family screen, member management screen (replaces FamilyListScreen)
  - Components: invite code display + share button, code input field
  - Hooks: `useFamily()` exposes `familyId`, `members`, `isAccountHolder`
  - Utils: code generation (6-digit, collision-resistant), authorship helpers (`createdBy`, `updatedBy` injection)

- **Code (changed)**:
  - `AppInitializer.tsx` — gates everything on `users/{uid}.familyId` being set; routes to onboarding if missing
  - All Firestore service callers — paths change from `users/{uid}/X` to `families/{familyId}/X`
  - All write paths — inject `createdBy`/`updatedBy` from auth uid
  - `MainTabNavigator` — Family tab renamed to "Family & Members" or similar

- **Firestore**:
  - New top-level collection `families/`
  - New top-level collection `users/` (replaces the implicit per-account namespace; old `users/{uid}/...` subcollections are no longer used for shared data)
  - Existing `users/{uid}/familyMembers/`, `users/{uid}/events/`, `users/{uid}/titlePresets/`, `users/{uid}/titleUsage/` are abandoned (no longer read or written by new code)
  - Security rules deployed (today the project is presumably in test mode with permissive rules; rules become enforcing)

- **Auth**:
  - Firebase project must enable the Google provider in console
  - OAuth consent screen needs basic configuration in Google Cloud Console (project name, support email)

- **No Cloud Functions** in this change (invite code redemption is client-side; no email sending)

- **Documentation**:
  - `CLAUDE.md` updated to describe the multi-user model
  - Onboarding screen has clear "first time?" copy
  - In-app "About families" help link explains the model

- **BREAKING — existing data**:
  - Test data at `users/{uid}/familyMembers/` and `users/{uid}/events/` is **not migrated**
  - Any user signing in after this release will be routed to onboarding to start a new family
  - Their old family members and events will not appear in the new namespace
  - Acceptable because the app has no production users yet (per user direction)

- **Out of scope for this change** (deferred to follow-ups):
  - Email-based invitations (today: code only)
  - Managed kid accounts with auth
  - Family roles/permissions (admin vs member)
  - Multi-family membership (one user in many families)
  - Data migration tools for existing test data
  - Invite revocation UI (codes simply expire after 24h)
  - The Reminders / To-Dos / Shopping / Goals features — those resume in a separate change once this lands
