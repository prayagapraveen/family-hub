## Why

The current Family Hub app targets native Android/iOS via React Native + Expo, which requires app-store distribution and complicates laptop access. We want the app delivered as a **web app** (URL-accessible) that works equally well in a desktop browser and a mobile browser. This removes app-store friction, eliminates a separate laptop experience, and lets us ship to all family members from a single deploy.

## What Changes

- **BREAKING**: Drop native Android and iOS build targets. App is delivered exclusively via the web.
- **BREAKING**: Replace `@react-native-firebase/*` packages with the Firebase JS SDK (web-compatible).
- **BREAKING**: Replace native push notifications (FCM via `expo-notifications`) with Web Push (FCM Web SDK + browser notification permission).
- Add **Expo for Web** as the build target (uses `react-native-web` to render existing RN components in the browser).
- Add a **responsive layout system** so screens adapt between mobile-browser widths (~360–480px) and laptop widths (≥1024px) — e.g., bottom tab bar on mobile, side rail on desktop.
- Add a **web hosting + deployment** pipeline (Firebase Hosting, with PR preview channels).
- Mobile users access the app via the mobile browser; optionally make it installable as a PWA so it appears on their home screen.

## Capabilities

### New Capabilities
- `web-platform`: Expo for Web build target, browser entry point, web bundling, and react-native-web compatibility for the existing screen/component code.
- `responsive-layout`: Breakpoint system, adaptive navigation (bottom tabs on narrow viewports, side rail on wide viewports), and responsive variants for primary screens.
- `firebase-web-integration`: Firebase JS SDK setup for Auth, Firestore, and Messaging on the web, replacing the `@react-native-firebase` modules.
- `web-notifications`: Browser-based notification flow (permission request, FCM web token registration, foreground/background message handling, daily summary + 1hr pre-event reminders) replacing native push.
- `web-hosting`: Production hosting on Firebase Hosting, build artifact pipeline, and PR preview deploys.

### Modified Capabilities
<!-- None — openspec/specs/ is currently empty, so every capability above is new. -->

## Impact

- **Code**: `src/services/notificationService.ts` and any `src/services/firebase/*` modules rewritten against the JS SDK; navigation layer extended with responsive variants; small touch-ups across screens that use platform-only APIs.
- **Dependencies**: Remove `@react-native-firebase/*` and `expo-notifications`; add `firebase` (JS SDK) and `react-native-web` + `react-dom`. Keep Redux, React Navigation, `date-fns`, `react-native-calendars` (web-compatible).
- **Build & infra**: Add `npm run web` / `expo export --platform web` scripts; remove Android/iOS build commands from CI; add Firebase Hosting config (`firebase.json`, `.firebaserc`).
- **Assets**: Add web `index.html` template, favicon, PWA manifest. Native splash/icon assets become unused.
- **Tests**: Jest config additions for the web environment; some RN-specific tests may need a `react-native-web` test renderer.
- **Docs**: Update `CLAUDE.md` (tech stack, build commands, mobile-specific standards) and `docs/FamilyHubProjectPrompt.txt` to reflect web-first delivery.
- **Out of scope**: Native iOS/Android publishing, offline-first sync (browser caching only for now), deep OS integrations (calendar, contacts).
