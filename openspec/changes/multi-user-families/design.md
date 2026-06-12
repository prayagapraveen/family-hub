## Context

Family Hub today treats one Firebase auth user as the entire family. Family members live as records under `users/{uid}/familyMembers/`, and shared data (events, presets) is per-account. This design has run its course — the next logical step is genuine multi-user families where each adult signs in on their own device and edits the same shared data live.

This change introduces:
- A `families/{familyId}` entity
- A redesigned member model with two flavors (account-holder vs tracked-only)
- A 6-digit code-based invitation flow (no server-side email)
- Firestore security rules that enforce family-scoped reads/writes
- A namespace move for shared collections from `users/{uid}/...` to `families/{familyId}/...`

Constraints:
- No Cloud Functions in this change (invite redemption is client-side; email push is a later concern)
- No data migration — existing test data is abandoned, users start fresh
- Adult-only auth in v1 (children are tracked-only members)
- Equal roles — no admin/member distinction
- Both Email/Password (existing) and Google OAuth (new) auth providers supported

The follow-up changes (Reminders/To-Dos/Shopping/Goals; Cloud Function notifications; etc.) all sit on top of this foundation and benefit from it directly — authorship attribution becomes free, shared data becomes really shared, and security rules already protect everything.

## Goals / Non-Goals

**Goals:**
- Each adult in a family signs in on their own device and sees the same shared data live (real-time Firestore listeners already in place)
- Onboarding clearly distinguishes "I'm starting a new family" from "I'm joining one"
- Inviting a new member is a 30-second flow on each side (generate code → share → enter code)
- Authorship is captured naturally on every write (`createdBy`, `updatedBy`)
- Children and other non-auth members can still be tracked as attendees on events/todos/etc. (no regression from today)
- Firestore security rules enforce family scoping — a malicious user can't read another family's data even by guessing IDs
- Default sign-in remains email/password (today's flow); Google OAuth is an additional option that doesn't displace it
- Existing UI patterns (modal, chips, screens) carry forward unchanged where possible — minimal regression risk

**Non-Goals:**
- Email-based invitations (deferred — codes only in v1)
- Managed kid accounts (auth for children) — kids stay as tracked-only members
- Roles/permissions (admin, viewer, etc.) — everyone is equal in v1
- Multi-family membership (a user in two families simultaneously) — one user, one family
- Data migration from old per-user collections — abandoned, fresh start
- Invite revocation UI — codes simply expire in 24h or on first use
- Family-name customization beyond a simple text field — no logos, themes, etc.
- Account deletion / GDPR data-export tooling — separate concern

## Decisions

### D1: Path strategy for shared collections — `families/{familyId}/...` vs flat collections with `familyId` field

**Chose:** Nested under `families/{familyId}/...` for all shared data.

**Why:** Firestore security rules can match the `familyId` from the path (`match /families/{familyId}/{document=**}`) and compare it against the user's `users/{uid}.familyId`. This is one extra read per request (the user doc) but the result caches well and the rule logic stays readable. With flat collections, every doc would need a `familyId` field and every query would need a `where('familyId', '==', X)` clause — easy to forget, easy to leak data with a missing filter.

**Alternative considered:** Flat collections with `familyId` denormalized on every doc. Rejected — query discipline is brittle and rules are harder to read.

**Trade-off:** Nested paths are slightly longer to type. Acceptable.

### D2: Invitation mechanism — 6-digit code vs email link

**Chose:** 6-digit family code, valid for 24h, single-use.

**Why:** Fastest path to ship. No Cloud Function or transactional email service needed (those add ~3 weeks of work for SendGrid/Mailgun setup, deliverability tuning, spam compliance). 6-digit code is the same UX as Apple's family-sharing or "join a Slack workspace" flows — users understand it.

**Alternative considered:** Email-link invites (industry standard). Rejected for v1 due to infrastructure cost. Will revisit when (a) onboarding friction becomes a real complaint or (b) we have Cloud Functions for other reasons (notifications) and emails become cheap to add.

**Implementation detail:** Codes generated client-side using cryptographically random digits (avoiding 000000 and other obvious patterns). Stored at `families/{familyId}/invitations/{inviteId}` with `code` (indexed), `createdBy`, `createdAt`, `expiresAt`, `consumedAt`, `consumedBy`. Collision check: query for any active (non-consumed, non-expired) code matching before persisting; regenerate on collision (vanishingly rare with 1M code space and short lifetime).

**Risk:** 6-digit codes are guessable in principle (1 in 1,000,000). Mitigation: codes auto-expire in 24h, are single-use, and joining only succeeds for authenticated users (so the attacker also has to have a Family Hub account). Worst case: an attacker brute-forces and joins someone's family. Future: rate-limit redemption attempts via Cloud Function, or shorten code lifetime.

### D3: Two member flavors — account-holder vs tracked-only

**Chose:** Both flavors live in the same `families/{familyId}/members/` collection. Differentiated by `uid` field — non-null = account-holder, null = tracked-only.

**Why:** Simpler than two collections. UI surfaces (member chips, attendee picker) treat both identically — they're both "people in the family." Only the member-management screen distinguishes (showing an "invitable" badge vs. a "tracked-only" badge).

**Alternative considered:** Separate `members/` (authed) and `trackedMembers/` (no auth) collections. Rejected — code paths would diverge needlessly.

**Trade-off:** Code that needs to know "is this member someone who can sign in?" reads `member.uid != null`. Trivial.

### D4: First-time sign-in routing — onboarding decision

**Chose:** When a user signs in (email/password or Google) and has no `users/{uid}` doc yet, route to a one-time onboarding screen with two choices: **"Start a new family"** (creates family + user doc + first member record) or **"Join an existing family"** (asks for code, validates, creates user doc with the looked-up familyId, creates member record).

**Why:** Explicit user choice avoids ambiguity. A returning user (already has `users/{uid}.familyId`) skips onboarding entirely. The decision happens once.

**Edge case:** If a user enters an invalid/expired code, they remain on the join screen with an error and a "Start a new family instead?" CTA. They aren't trapped.

**Alternative considered:** Auto-create a family on first sign-in, then offer "join existing" only inside the app later. Rejected — confuses users who were invited (they'd accidentally create their own family).

### D5: User document at `users/{uid}` — what lives there

**Chose:** Top-level `users/{uid}` document with the following minimal fields:
```
familyId: string
email: string
displayName: string
photoURL: string | null   // populated from Google profile if signed in via OAuth
authProvider: 'password' | 'google'
createdAt: timestamp
joinedFamilyAt: timestamp
```

Per-user *subcollections* (under `users/{uid}/`) are reserved for things that are **per-user, not per-family**:
- `notificationPreferences/` (default reminders on/off, etc.)
- `fcmTokens/` (push tokens, one per device)
- `uiState/` (last-used quick-add type, dismissed banners, etc.)

**Why:** Clear split: anything personal stays user-scoped. Anything shared moves to `families/{familyId}/`. The user doc itself holds just enough to bootstrap (look up familyId, display name, etc.).

### D6: Equal roles in v1 — no admin distinction

**Chose:** Every account-holder can: invite new members, remove members (including other account-holders), edit any shared data, leave the family. The only protection: cannot remove yourself if you'd leave the family with zero account-holders (must invite a replacement first or delete the family explicitly — but family deletion is also out of v1; in practice, the last account-holder cannot leave).

**Why:** Simpler. Couples don't need an admin/member hierarchy. If conflict arises, families can sort it out socially. Adding roles later is a minor change (add `role` field to member, update UI gates, update security rules).

**Trade-off:** A family member could maliciously remove others. Accepted for v1 — same risk as any shared family password. Document in the help screen.

### D7: Children and other non-auth household members

**Chose:** Tracked-only members. Add via "Add a person we're tracking" button on the member-management screen. Form: name, relationship, optional emoji, optional avatar color. No invite code, no email.

**Why:** Most apps' kid-account models are heavyweight (parental consent flows, COPPA compliance, separate Firebase project tier). Tracked-only members deliver 90% of the value (kids' schedules show up correctly) without the regulatory surface. When kids are old enough to want their own account, they sign up like an adult and the parent removes the tracked-only record.

**Trade-off:** A kid can't tick off their own to-do without a parent doing it. Acceptable — for the target age range, this is the parent's job anyway.

### D8: Authorship attribution — `createdBy` and `updatedBy`

**Chose:** Every Firestore document for shared data carries `createdBy: uid` and `updatedBy: uid`, populated from `request.auth.uid` at write time. UI surfaces opt in to displaying it where it's useful (e.g., shopping items show "added by Aria"; events/calendar may not need it).

**Why:** Free attribution from auth. UI displays it via `members.find(m => m.uid === doc.createdBy)?.name ?? 'Removed member'`.

**Implementation detail:** Inject via a service-layer helper `withAuthorship(data, uid)` so individual screens don't have to remember. Also handles `updatedBy` and `updatedAt` on writes.

### D9: Firestore security rules — structure

**Chose:**
```
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() { return request.auth != null; }
    function getFamilyId() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.familyId;
    }
    function isInFamily(familyId) {
      return isSignedIn() && getFamilyId() == familyId;
    }

    // Each user can read/write only their own user doc + subcollections
    match /users/{uid} {
      allow read, write: if isSignedIn() && request.auth.uid == uid;
      match /{document=**} {
        allow read, write: if isSignedIn() && request.auth.uid == uid;
      }
    }

    // Family-scoped data
    match /families/{familyId} {
      allow read, write: if isInFamily(familyId);

      // Invitations: signed-in users can READ to look up by code,
      // only family members can write/delete
      match /invitations/{inviteId} {
        allow read: if isSignedIn();
        allow write, delete: if isInFamily(familyId);
      }

      // All other subcollections: members of the family only
      match /{collection}/{docId} {
        allow read, write: if isInFamily(familyId);
      }
    }
  }
}
```

**Why:** Path-scoped rules are the simplest correct design. The one extra read per request to fetch `users/{uid}` is the standard cost. Invitations need a special case (anyone authed can read by code) because the join flow needs to look up an invitation before the user is in the family.

**Risk:** The invitation read rule is intentionally broad (any authed user can read any invitation). With 6-digit codes and 24h lifetime this is acceptable, but we should query by `code` (indexed) so the read returns exactly one doc — never list all invitations.

### D10: Onboarding — "Start fresh" copy and recovery path

**Chose:** Onboarding is a single screen with two buttons and clear copy:
- *"Start a new family"* → "You'll be the first member. You can invite others later."
- *"Join an existing family"* → "Someone in your family will share a 6-digit code with you."

Below the buttons: a subtle "Why am I seeing this?" link that explains the model in 2 sentences.

After they pick, the choice is recorded by virtue of `users/{uid}.familyId` being set. If a user accidentally creates a family when they meant to join: provide a "Leave family" button on the member-management screen that sets their `familyId` back to null (after deleting their `users/{uid}` doc and member record), routing them back to onboarding next sign-in. Recovery path exists; not promoted.

## Risks / Trade-offs

- **[Risk]** First user who signs in after this release loses access to their old data. **Mitigation:** Documented in proposal, acceptable per user direction (no production users yet). Banner on first onboarding: "Family Hub now supports multi-user families. Your previous data isn't carried over — start fresh."
- **[Risk]** Invitation codes are guessable (1 in 1M). **Mitigation:** 24h expiry, single-use, requires authenticated account to redeem. Future: rate-limit via Cloud Function.
- **[Risk]** Security rules misconfiguration leaks data across families. **Mitigation:** Comprehensive rule tests using Firebase emulator (test that family A cannot read family B's data, even by direct path query). Tests run in CI.
- **[Risk]** A malicious or accidental "leave family" by the last account-holder strands the family's data. **Mitigation:** Block "leave" UI when the user is the only account-holder. Tracked-only members continue to exist as records under the family doc — they don't disappear, but no one can access them. Future: family deletion flow.
- **[Risk]** Per-doc authorship adds a small write overhead and slightly enlarges documents. **Mitigation:** Cost is negligible; uid is ~28 chars. Worth the UX value.
- **[Trade-off]** Two auth providers (email/password + Google OAuth) means two sign-in code paths and two error-handling surfaces. Accepted — Google OAuth is a small addition (~1 day of work) and meaningfully reduces friction.
- **[Trade-off]** Code-based invitations feel less polished than email links. Accepted for v1 — ship faster, upgrade later.
- **[Trade-off]** All shared collections moving in one release means lots of touch points (every screen that reads/writes data is updated). Accepted — done together to avoid intermediate states. Captured in tasks 5.x.

## Migration Plan

- **Schema:** purely additive at the new namespace. Existing `users/{uid}/familyMembers/` and other per-account subcollections are not deleted from Firestore (they remain, abandoned). New code never reads or writes them.
- **Code:** all reads and writes for shared data are updated to family-scoped paths in the same release. No phased rollout; the change is atomic.
- **Auth:** Google OAuth is added; email/password keeps working unchanged. Existing users (test accounts) continue to sign in but are routed to onboarding on first post-release sign-in (because their `users/{uid}` doc doesn't exist yet at the new top-level path).
- **Security rules:** deployed simultaneously with the code release. Old rules (likely permissive test-mode) are replaced with the strict rules in D9. Verify rule deployment via the Firebase console before code release.
- **Rollback:** non-trivial. Once data lives at `families/{familyId}/...`, reverting the code would orphan it. Mitigation: don't release until rule tests + manual smoke pass. If a critical bug surfaces, fix forward rather than roll back.
- **Communication:** in-app banner on first onboarding explaining the new model and the fresh-start expectation.

## Resolved Questions (formerly open)

- **Family name** — auto-generate on family creation. Try to extract the last whitespace-separated token of the creator's `displayName` as a surname; if that yields a plausible token (>= 2 chars, alphabetic), the default is `"The <Surname> Family"` (e.g., "The Prayaga Family"). Otherwise fall back to `"<displayName>'s Family"` ("Aria's Family"). Any account-holder can edit the family name afterward from the member-management screen. No prompt during onboarding.
- **Display when an account-holder is removed** — show as `"Added by <name> (removed)"` where `<name>` is read from the snapshot field stored at write time (see D8 / data-namespace spec). If no snapshot exists for older docs, fall back to `"Added by a removed member"`. Never display a raw uid or an empty string.
- **Sign-out vs. leave family** — surface them in clearly different places to avoid mistakes. Sign-out lives in the account menu (top-right user avatar) and is non-destructive. Leave-family lives on the member-management screen at the bottom under a divider, behind a confirmation modal that explicitly says "You will lose access to this family's data." Different button colors (sign-out neutral, leave-family destructive red).
- **6-digit code format** — stick with the industry-standard 6-digit numeric code. No word phrases in v1.
- **Invitation share UX** — show all of the following on the InvitationShareScreen: (a) the 6-digit code in large text; (b) a Copy button; (c) a native Share button using `navigator.share` (falls back to copy where unsupported); (d) a small QR code thumbnail that taps to enlarge full-screen; (e) a shareable join URL of the form `https://<app-host>/join?code=XYZ` that auto-fills the code field on the JoinFamilyScreen when opened. The QR encodes the same join URL.
