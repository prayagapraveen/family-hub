# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Family Hub** is a **web app** (URL-accessible from any modern browser, on laptop or mobile) for family schedule and appointment management. The MVP focuses on a **Day Planner** for managing family appointments. Future sections will be added later.

The app is built with React Native + Expo for Web (`react-native-web`), giving us a single codebase that renders in the browser. A future native **Android** build is planned from the same codebase — see `docs/android-migration-roadmap.md` for the web-only seams that need native replacements (receipt OCR → Google ML Kit, Web Push → native FCM, Google sign-in, Health Connect).

Requirements document: `docs/FamilyHubProjectPrompt.txt`

## Tech Stack

- **Framework**: React Native with Expo for Web (managed workflow, SDK 54), bundled via Metro
- **Language**: TypeScript (strict mode)
- **State Management**: Redux Toolkit (`@reduxjs/toolkit` + `react-redux`)
- **Navigation**: React Navigation v7 (native-stack + bottom-tabs); responsive nav swaps to a side rail at >=768px via a custom `tabBar`
- **Backend**: Firebase JS SDK (Auth, Firestore, Cloud Messaging, Analytics) via the `firebase` package. Auth providers: email/password and Google. Data is stored in Cloud Firestore (see **Firestore data model** below); access is enforced server-side by `firestore.rules`.
- **Notifications**: Web Push via `firebase/messaging` + a service worker at `public/firebase-messaging-sw.js`
- **Date handling**: `date-fns`
- **Calendar UI**: `react-native-calendars`
- **Local storage**: `@react-native-async-storage/async-storage` (resolves to `localStorage` on web)
- **Hosting**: Firebase Hosting (planned — see `openspec/changes/redesign-as-web-app/specs/web-hosting/spec.md`)

## Build & Development Commands

```bash
npm start            # Start Expo dev server (web)
npm run web          # Same as start
npm run build:web    # Export production web bundle to dist/
npm test             # Run Jest tests
npm run lint         # ESLint check
npm run lint:fix     # ESLint auto-fix
npm run type-check   # TypeScript check (tsc --noEmit)
npm run format       # Prettier format src/
```

Required env vars (see `.env.example`): `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_FIREBASE_VAPID_KEY`.

## Code Organization

- **Screens**: `src/screens/[FeatureName]/[ScreenName]Screen.tsx`
- **Components**: `src/components/[ComponentName]/index.tsx`
- **Navigation**: `src/navigation/[NavigatorName]Navigator.tsx`
- **Services**: `src/services/firebase/[serviceName].ts` (Firebase JS SDK adapters; `app.ts` initializes the SDK)
- **Store**: `src/store/slices/[featureName]Slice.ts`
- **Hooks**: `src/hooks/use[HookName].ts`
- **Types**: `src/types/[domain].ts`
- **Theme**: `src/theme/` (colors, typography, spacing)
- **Utils**: `src/utils/[utilName].ts`
- **Tests**: `__tests__/[category]/`
- **Static web assets**: `public/` (served at the site root, e.g. `public/manifest.json` -> `/manifest.json`)
- **HTML template**: `web/index.html`

Path aliases: `@/` maps to `src/` (configured in `tsconfig.json` and `babel.config.js`).

## Key Domain Concepts

- **Multi-user families**: the **family** (`families/{familyId}`) is the top-level container; all shared data hangs off it. A user signs up (email/password or Google) and either **creates a new family** or **joins an existing one via an invitation code**. Their `users/{uid}` doc holds a `familyId` pointer to the one family they belong to. See `openspec/changes/multi-user-families/design.md` for intent.
- **Members vs. users**: a `families/{familyId}/members` doc represents a person the family tracks. A member with a non-null `uid` is an **account holder** (a real logged-in user — relationship `self` for the creator, others join by invite); a member with `uid: null` is a **tracked-only member** (kids, parents, etc. with no login). Each member has an **emoji avatar** (picked from a curated set; sensible default per relationship) — emoji renders alongside or instead of the colored initial wherever a member appears.
- **Invitations**: a family member generates a short **invite code** (`families/{familyId}/invitations`), shared as a code or join URL/QR. Redeeming runs a Firestore collection-group query on `invitations` to find the matching code, then points the joiner's `users/{uid}.familyId` at that family and creates their account-holder member doc.
- Events have: title, location, start/end time, recurrence, notes, and an optional **things-to-bring** field (free text, e.g. "soccer cleats, water bottle").
- **Quick-add modal**: tapping a date in any calendar view, or the FAB, opens a bottom-sheet (mobile) / centered card (desktop) modal with title-preset chips, family-member chips, time presets, and the things-to-bring field. Median entry is a few taps.
- **Title presets**: a per-family list of quick-pick chips (default: School, Therapy, Course, Doctor, Dentist, Sport). Free-text titles used 3+ times automatically promote to presets (`source: 'auto'`); managed in Settings → Title presets. Stored at `families/{familyId}/titlePresets/`. Usage tracking lives at `families/{familyId}/titleUsage/{normalizedId}` with case/whitespace-insensitive ids.
- **Conflict detection**: when scheduling, show other family members' appointments (1hr before, during, after).
- **Notifications**: daily summary at ~8:30 PM for next day; 1-hour pre-event reminders. Scheduling lives server-side (Cloud Functions); the client receives Web Push notifications via FCM.
- **Calendar views**: day, week, month, **list** (vertical chronological feed of upcoming events) — with filters per family member.
- Users can customize labels, notification preferences, themes, and title presets.

## Firestore Data Model

All persistent data lives in Cloud Firestore under two top-level collections. Service adapters in `src/services/firebase/*` own the read/write paths; keep paths and signatures in sync with them.

- `users/{uid}` — one doc per authenticated user (keyed by Firebase Auth UID). Fields: `familyId`, `email`, `displayName`, `photoURL`, `authProvider` (`'password' | 'google'`), `fcmTokens[]`, `createdAt`, `joinedFamilyAt`. Readable/writable only by that user. (`userService.ts`)
- `families/{familyId}` — the family doc (`name`, `createdBy`, `createdAt`) plus all shared subcollections, readable/writable by family members only (`isInFamily` rule):
  - `members/{memberId}` — family members; `uid` non-null = account holder, `null` = tracked-only. (`memberService.ts`)
  - `events/{eventId}` — appointments. (`eventService.ts`)
  - `invitations/{inviteId}` — join codes; readable by any signed-in user (collection-group query) so codes can be redeemed before joining. (`invitationService.ts`)
  - `titlePresets/{presetId}` and `titleUsage/{normalizedId}` — title-preset chips and usage tracking. (`titlePresetsService.ts`, `titleUsageService.ts`)

Authorship helpers (`createdBy`/`updatedBy`/timestamps) come from `src/utils/authorship.ts` (`withAuthorship`, `withUpdate`).

## Branch Strategy

1. Create feature branches: `feature/[feature-name]`
2. Use conventional commits: `feat:`, `fix:`, `refactor:`, etc.
3. Run `npm run lint` and `npm run type-check` before commits
4. Verify the feature works in the browser before merging

## Web-Specific Standards

- Use React Native primitives (`View`, `Text`, `Pressable`) — they render to DOM via `react-native-web`. Avoid raw `<div>`/`<button>` to keep cross-component consistency.
- Guard native-only APIs with `Platform.OS === 'web'` or `typeof window !== 'undefined'`. Anything that imports a native-only module breaks the bundle.
- Use `useBreakpoint()` (`'mobile' | 'tablet' | 'desktop'`) for responsive logic. Wrap form-heavy screens with `<ResponsiveContainer>` to cap content width on desktop.
- Use FlatList for large datasets; it works on web and gives virtualization.
- Keep service-layer signatures stable when modifying `src/services/firebase/*` — callers (Redux thunks, hooks) depend on them.
- Notification scheduling is server-side. Client `notificationService` only receives messages and registers/unregisters tokens.
- Browser push on iOS Safari requires the user to install the PWA first; the `IosInstallBanner` component handles the prompt.

## Design Principles

- Minimize steps for common actions (event creation should be fast)
- Visually indicate conflicting/overlapping appointments
- Support accessibility: screen readers, high contrast, large touch targets (min 48px)
- Material Design–style consistency
- Subtle animations for transitions and feedback
- Layout adapts: bottom tab bar on mobile widths, side rail on tablet/desktop, calendar two-pane on desktop (when implemented)
