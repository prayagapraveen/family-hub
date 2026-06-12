## 1. Firebase project configuration

- [ ] 1.1 Enable the Google sign-in provider in the Firebase console (Authentication → Sign-in method) *(needs you — Firebase Console UI)*
- [ ] 1.2 Configure the OAuth consent screen in Google Cloud Console (project name, user-facing app name, support email, app domain) *(needs you — GCP Console UI)*
- [ ] 1.3 Add the production web domain and `localhost` to the Firebase Auth authorized domains list *(needs you — Firebase Console UI)*
- [x] 1.4 Note Google OAuth client IDs in `.env.example` (no secret values committed)

## 2. Auth — types, services, slice updates

- [x] 2.1 Add Google sign-in to `src/services/firebase/authService.ts` (`signInWithGoogle()`, `signUpWithGoogle()` using Firebase `GoogleAuthProvider` + `signInWithPopup`)
- [x] 2.2 Update `AuthUser` type to include `photoURL` and `authProvider`
- [x] 2.3 Update `authSlice` thunks to handle the Google flow and to surface provider-specific errors
- [x] 2.4 Persist `authProvider` from the chosen sign-in method into the new `users/{uid}` doc (in step 4.x)

## 3. Family + user types and services

- [x] 3.1 Add types: `Family`, `Member`, `Invitation` in `src/types/family.ts` (extend or replace existing)
- [x] 3.2 Update `FamilyMember` (existing) to align with `Member` shape — add `uid`, `email` fields, drop `userId` (redundant under family namespace)
- [x] 3.3 Add `User` type for `users/{uid}` doc in `src/types/user.ts`
- [x] 3.4 Create `src/services/firebase/familyService.ts` (replaces existing) — methods: `createFamily(uid, displayName)`, `getFamilyById(familyId)`, `updateFamilyName(familyId, name)`, `subscribeFamilyMembers(familyId, cb)`, `leaveFamilyForUser(uid)`
- [x] 3.5 Create `src/services/firebase/memberService.ts` — methods: `addAccountHolderMember(familyId, uid, email, displayName)`, `addTrackedMember(familyId, data, byUid)`, `updateMember(familyId, memberId, data, byUid)`, `removeMember(familyId, memberId)`
- [x] 3.6 Create `src/services/firebase/userService.ts` — methods: `getUserDoc(uid)`, `createUserDoc(uid, familyId, profile)`, `deleteUserDoc(uid)`, `subscribeUserDoc(uid, cb)`
- [x] 3.7 Create `src/services/firebase/invitationService.ts` — methods: `generateInvitation(familyId, byUid)` (returns 6-digit code), `findInvitationByCode(code)` (collection-group query), `consumeInvitation(invitationDoc, byUid)`, `subscribeActiveInvitations(familyId, cb)`
- [x] 3.8 Add `src/utils/inviteCode.ts` with `generateCode()` (cryptographically random 6 digits, avoiding 000000 / 111111 / sequential patterns) and `isValidCodeShape(s)` (6-digit string)
- [x] 3.9 Add `src/utils/authorship.ts` with `withAuthorship(data, uid)` and `withUpdate(data, uid)` helpers — used by every service that writes shared docs
- [x] 3.10 Add `src/utils/familyName.ts` with `defaultFamilyName(displayName)` — extracts last whitespace-separated alphabetic token (>= 2 chars) as surname → "The X Family"; falls back to "<displayName>'s Family"
- [x] 3.11 Add `src/utils/joinUrl.ts` with `buildJoinUrl(code)` and `parseJoinUrl(url)` helpers (uses `process.env.EXPO_PUBLIC_APP_HOST` or `window.location.origin` for the base)

## 4. Redux slices

- [x] 4.1 Create `src/store/slices/familySlice.ts` (rewrite of existing) — state shape: `{ family: Family | null, members: Member[], invitations: Invitation[], isLoading, error }`
- [x] 4.2 Add thunks: `loadFamilyForUser`, `createNewFamily`, `joinFamilyWithCode`, `leaveFamily`, `updateFamilyName`, `addTrackedMember`, `updateMember`, `removeMember`, `generateInvitation`
- [x] 4.3 Add selectors: `selectFamilyId`, `selectMembers`, `selectAccountHolderMembers`, `selectMemberByUid`, `selectMemberById`
- [x] 4.4 Update `authSlice` to also load the `users/{uid}` doc on auth state change (or add a small `userSlice` if the auth slice gets too big)
- [x] 4.5 Wire all slices into `src/store/index.ts` *(no change needed — slices auto-wired via index)*

## 5. AppInitializer routing — onboarding gate

- [x] 5.1 Update `AppInitializer.tsx` to subscribe to `users/{uid}` doc on auth
- [x] 5.2 If the user has no `users/{uid}` doc, set app state to "needs onboarding"; main navigator does not mount
- [x] 5.3 If the user has `users/{uid}` doc with valid `familyId`, subscribe to family + members and mount main navigator
- [x] 5.4 Replace the existing `onFamilyMembersChanged(uid, …)` subscription with a family-scoped equivalent
- [x] 5.5 Cancel all subscriptions on sign-out (avoid stale listeners after auth change)

## 6. Onboarding screen

- [x] 6.1 Create `src/screens/Onboarding/OnboardingScreen.tsx` with two big CTAs ("Start a new family" / "Join an existing family") + "Why am I seeing this?" link
- [x] 6.2 Wire "Start a new family" → if email/password user, prompt for displayName first, then dispatch `createNewFamily` (which uses `defaultFamilyName(displayName)` from 3.10 to seed the family name)
- [x] 6.3 Wire "Join an existing family" → navigate to `JoinFamilyScreen` with code-input form
- [x] 6.4 Create `src/screens/Onboarding/JoinFamilyScreen.tsx` — 6-digit code input (auto-advance between digit boxes), "Join" button, error states (invalid / expired / consumed), back link to "Start a new family instead"
- [x] 6.5 Onboarding routing: when `OnboardingScreen` is mounted, the main tab navigator is not visible (fullscreen takeover)

## 7. Sign-in / Sign-up screen updates

- [x] 7.1 Add "Continue with Google" button at the top of `LoginScreen.tsx` and `RegisterScreen.tsx`
- [x] 7.2 Add divider with "or" between Google button and email/password form
- [x] 7.3 Wire Google button → `signInWithGoogle()` thunk; on success, AppInitializer routes correctly
- [x] 7.4 Surface provider-specific error states (e.g. "Sign-in cancelled", "Account already exists with email")

## 8. Member-management screen (replaces FamilyListScreen)

- [x] 8.1 Create `src/screens/Family/FamilyMembersScreen.tsx` (rename or replace `FamilyListScreen.tsx`) *(replaced FamilyListScreen.tsx in place)*
- [x] 8.2 Render family-name editable header
- [x] 8.3 Render member list with avatar + name + relationship + badge ("Account holder" / "Tracked" / "(You)")
- [x] 8.4 "Invite someone" button → opens InvitationShareScreen
- [x] 8.5 "Add a person we're tracking" button → opens existing AddFamilyMemberScreen with `tracked: true` mode (no email field)
- [x] 8.6 Per-member edit (tap row) → opens edit modal/screen for name, relationship, emoji, color
- [x] 8.7 Per-member remove (action button or swipe) → confirm modal → dispatch `removeMember` *(in EditMember screen)*
- [x] 8.8 Hide "Remove" on the current user's row; show "Leave family" link at the bottom (gated by D6 constraint)
- [x] 8.9 List of active outstanding invitations (code + expires-in countdown) with "Cancel" action
- [x] 8.10 Update tab nav label to "Family" (unchanged) but route to the new screen

## 9. Invitation share + redemption UI

- [x] 9.1 Create `src/screens/Family/InvitationShareScreen.tsx` — generates a code on mount, displays large code, "Copy" button, "Share" button (uses `navigator.share` with fallback to copy), expires-in display, "Cancel and generate new" link
- [x] 9.2 Code input component (`src/components/CodeInput/`) — 6 styled boxes, auto-advance on input, paste support, shows error border on invalid attempt
- [x] 9.3 Wire `JoinFamilyScreen` to use the code input + `joinFamilyWithCode` thunk
- [x] 9.4 Toast notifications: "Code copied", "Member added", "Link copied" *("Welcome to <Family Name>!" surfaced via auto-routing to Main)*
- [x] 9.5 Add a QR code component (`src/components/QrCode/`) using a small QR lib (`qrcode` SVG generation under react-native-web). Renders inline thumbnail (~100×100) and supports a "fullscreen" mode that fills the viewport with backdrop dismiss
- [x] 9.6 Render the QR thumbnail next to the code on InvitationShareScreen, encoding the join URL from `buildJoinUrl(code)`
- [x] 9.7 Display the join URL text below the code with a "Copy link" button
- [x] 9.8 Update the native Share message to include both the code and the join URL
- [x] 9.9 Wire deep-link handling: when the app loads at `/join?code=XYZ`, route to JoinFamilyScreen with the code pre-filled (web router; works for both signed-in-needs-onboarding and not-signed-in flows — latter routes through sign-in then back to onboarding/join)
- [x] 9.10 Handle malformed `?code=` query param: pre-fill is skipped, inline hint shown

## 10. Update existing services to family-scoped paths

- [x] 10.1 Refactor `src/services/firebase/eventsService.ts` — all paths from `users/{uid}/events/...` → `families/{familyId}/events/...`; service methods now take `familyId` as a parameter (or read from a context/hook)
- [x] 10.2 Refactor `src/services/firebase/titlePresetsService.ts` — paths to `families/{familyId}/titlePresets/...`
- [x] 10.3 Refactor `src/services/firebase/titleUsageService.ts` — paths to `families/{familyId}/titleUsage/...`
- [x] 10.4 All write methods inject `withAuthorship(data, uid)`
- [x] 10.5 Update all call sites in slices (`eventSlice`, `titlePresetsSlice`) to pass `familyId` (selector reading from `familySlice`)
- [x] 10.6 Verify Quick Add modal, Calendar list view, Event detail screen, Title Presets screen all read/write from new paths

## 11. Update existing components to surface family data correctly

- [x] 11.1 Quick Add modal attendee chips: render members from `familySlice.members`
- [x] 11.2 Calendar list view: ensure event rows display correctly when an `attendeeId` no longer matches any member (shows historical snapshot or "Removed member")
- [x] 11.3 Event detail screen: display "Added by <name>" using the new `createdBy` field + member lookup
- [ ] 11.4 Title presets screen: presets are now family-shared; UI labeling clarifies this ("Shared with your family")

## 12. Firestore security rules

- [x] 12.1 Author `firestore.rules` matching the structure in design D9
- [x] 12.2 Set up Firebase emulator in `firebase.json` and `.firebaserc`
- [x] 12.3 Add `npm run emulators` script to start Firestore + Auth emulators locally
- [ ] 12.4 Write `__tests__/rules/firestore-rules.test.ts` covering all scenarios in the firestore-security-rules spec
- [ ] 12.5 Add `npm run test:rules` script (boots emulator, runs rule tests, tears down)
- [ ] 12.6 Wire `test:rules` into CI (or document running locally before deploy)
- [ ] 12.7 Deploy rules to staging Firebase project and smoke-test
- [ ] 12.8 Deploy rules to production project as part of release

## 13. Member-name snapshotting (defensive)

- [x] 13.1 Update event create/update writes to also store `attendeeNameSnapshot` so the row still has a name to show after a member is removed
- [x] 13.2 Update list/detail rendering to prefer the live member lookup, falling back to the snapshot, falling back to "Removed member"
- [ ] 13.3 (Optional, nice-to-have) On member edit (e.g. name change), do **not** retro-update existing snapshots — keep the historical name on past events as it was at the time of the event

## 14. Tests

- [x] 14.1 Unit tests for `inviteCode` (collision behavior, format validation)
- [x] 14.2 Unit tests for `authorship` helpers
- [x] 14.2.1 Unit tests for `defaultFamilyName()` (surname extraction, fallback cases, edge cases like empty / whitespace / numeric-only)
- [x] 14.2.2 Unit tests for `buildJoinUrl()` / `parseJoinUrl()` (normal, malformed, missing param)
- [ ] 14.3 Unit tests for new services: `familyService`, `memberService`, `invitationService`, `userService`
- [ ] 14.4 Unit tests for `familySlice` thunks and selectors (mocked Firestore)
- [ ] 14.5 Integration test: sign up → onboarding → start family → invite code → second user joins → both see same data
- [ ] 14.6 Integration test: sign up → onboarding → join with bad code → see error → join with good code → success
- [ ] 14.7 Integration test: account-holder removes another account-holder → removed user's app session ends gracefully
- [ ] 14.8 Security-rule tests (covered in 12.4)

## 15. Documentation

- [ ] 15.1 Update `CLAUDE.md` Domain Concepts section to describe the multi-user family model, member flavors, and the family namespace
- [ ] 15.2 Update README with new sign-in flow and onboarding overview
- [ ] 15.3 In-app "About families" help screen (linked from the "Why am I seeing this?" link on onboarding) explaining model, invitations, and removal
- [ ] 15.4 Document the deployment checklist for security rules (run rule tests, deploy rules separately from code if needed, verify with manual smoke)

## 16. Polish and release prep

- [ ] 16.1 Run `npm run lint` and `npm run type-check` clean
- [ ] 16.2 Manual smoke pass on web: create account A → start family (verify default name uses surname format) → invite B (verify QR + join URL work) → B signs up via Google → B joins family via QR scan from a second device → both see shared events live → B adds tracked-only kid member → both see kid in attendee chips → A removes B → B's app routes back to onboarding → verify A still sees old events with "Added by B (removed)"
- [ ] 16.3 Verify existing flows (Quick Add modal, calendar, presets, member chips) work identically post-refactor
- [ ] 16.4 Visual review: onboarding, sign-in (with Google button), member-management, invitation-share, join-family screens all match modern theme
- [ ] 16.5 Mobile-responsive check (mobile / tablet / desktop) for all new screens
- [ ] 16.6 Check overdue-banner / quick-add-modal / etc. handle a freshly-onboarded user with zero family data gracefully (no crashes, sensible empty states)
- [ ] 16.7 Release note draft: explain the multi-user model, fresh-start expectation, invite flow

## 17. Follow-up coordination (not in this change)

- [ ] 17.1 Once Change A ships, refresh the parked `add-reminders-todos-shopping-goals` change to use the new `families/{familyId}/...` namespace and the now-real authorship attribution
- [ ] 17.2 Plan Cloud Function change for: reminder push delivery, code-redemption rate-limiting, optional invitation cleanup (delete expired invitations)
- [ ] 17.3 Plan future change for: email-link invitations, family roles/permissions, managed kid accounts

> Tasks 17.x are forward-looking notes only. Do not implement as part of this change.
