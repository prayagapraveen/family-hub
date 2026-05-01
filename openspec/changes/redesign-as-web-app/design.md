## Context

Family Hub is currently a React Native + Expo (SDK 52) app intended for native Android/iOS. Recent commits land Phase 2 screens, Redux slices wired to Firebase services (`@react-native-firebase/*`), and unit tests. No app-store publish has happened yet, so we have a clean window to pivot delivery to the web before any users are on a native build.

The user's directive: launch as a **web app** (no Android/iOS deployment); mobile users access the same web app via their phone browser.

Key constraints:
- Reuse as much of the existing screen/component/Redux code as possible — rewrites are expensive.
- Single deployment target. One URL works on laptop and phone.
- Firebase backend (Auth, Firestore, FCM, Analytics) is keepable; only the SDK surface changes.

## Goals / Non-Goals

**Goals:**
- Ship a single web bundle accessible at a public URL, working in modern Chromium/Safari/Firefox on laptop and mobile.
- Reuse existing React Native screens, Redux slices, hooks, and types via `react-native-web`.
- Responsive layout: mobile-browser layouts mirror today's tab-based UI; laptop layouts use a side rail + multi-pane where useful (e.g., calendar with detail pane).
- Keep Firebase as the backend; swap to the JS SDK transparently behind the existing service layer.
- Deliver browser notifications for the daily summary and 1-hr pre-event reminder use cases.

**Non-Goals:**
- Native Android or iOS app store publishing.
- Offline-first sync (rely on browser cache + Firestore's built-in offline persistence only).
- Native-only integrations (device calendar import, contacts, biometrics).
- Server-side rendering / SEO (this is an authenticated app — no SSR needed).

## Decisions

### D1. Build target: Expo for Web (react-native-web), not a Next.js rewrite

**Choice**: Keep the Expo project; add the web target via `expo export --platform web`, which uses `react-native-web` to render existing RN primitives (`View`, `Text`, `Pressable`) as DOM nodes.

**Why**: The repo already has Phase 2 screens, Redux slices, and tests built against React Native. A Next.js rewrite would discard most of that and add weeks of work. `react-native-web` covers ~95% of our component surface; the remaining 5% (mostly platform-specific imports) gets stubbed or branched with `Platform.OS === 'web'`.

**Alternatives considered**:
- *Next.js / Vite + React rewrite*: Best web-native UX (real `<div>`, real CSS, SSR if needed) but throws away existing screens. Rejected — disproportionate cost for a family-scale app.
- *Dual codebase (RN mobile + separate React web)*: Maximum flexibility but doubles maintenance for a solo project. Rejected.

### D2. Firebase: swap `@react-native-firebase/*` for the `firebase` JS SDK

**Choice**: Remove all `@react-native-firebase/*` packages; add `firebase` (v10+) and configure modular imports (`firebase/auth`, `firebase/firestore`, `firebase/messaging`, `firebase/analytics`).

**Why**: `@react-native-firebase` is native-only — it requires linked native modules and won't load in the browser. The JS SDK is the official web path and exposes the same Firestore/Auth concepts.

**Migration approach**: The existing `src/services/firebase/*` modules act as an adapter layer. Rewrite each module's internals to import from `firebase/*` instead of `@react-native-firebase/*`; keep the exported function signatures stable so Redux thunks and hooks don't have to change.

### D3. Notifications: Web Push via FCM Web SDK

**Choice**: Replace `expo-notifications` with `firebase/messaging` web push. Register a service worker (`firebase-messaging-sw.js`), request `Notification.permission`, capture the FCM web token, and store it on the user document just like today.

**Why**: We keep the existing Cloud Functions / scheduled triggers that send push payloads — only the client receiver and token format change. Browser push works on Android Chrome and desktop browsers. **iOS Safari requires the user to "Add to Home Screen" first** to enable push (iOS 16.4+); we'll surface an in-app prompt for iOS users.

**Trade-off acknowledged**: iOS browser push UX is worse than native. Acceptable given the no-app-store constraint.

### D4. Responsive layout strategy

**Choice**: Introduce a `useBreakpoint()` hook returning `'mobile' | 'tablet' | 'desktop'` based on `useWindowDimensions()`. Two adaptive surfaces:
- **Navigation**: bottom tab bar at `<768px`, persistent left side rail at `≥768px`.
- **Calendar / detail**: single-screen stack on mobile; calendar + selected-event detail in a 2-pane split on desktop.

Other screens render the same on all widths but with constrained max-width (~720px) on desktop to avoid stretched-line readability issues.

**Why**: Bottom tabs are the established mobile pattern; side rails are standard on desktop dashboards. A handful of screens (calendar, settings) benefit visibly from a wider layout; everything else is fine constrained.

### D5. Hosting: Firebase Hosting

**Choice**: Deploy `dist/` (output of `expo export -p web`) to Firebase Hosting. PR preview channels via `firebase hosting:channel:deploy`.

**Why**: Same Firebase project, same auth domain, no extra vendor. PR previews give us per-branch URLs for review.

**Alternatives**: Vercel (great DX but separate vendor + auth-domain config), Netlify (similar). Rejected for simplicity.

### D6. Path alias and bundler

**Choice**: Keep Metro as the bundler (Expo for Web supports it). The `@/` alias defined in `tsconfig.json` and `babel.config.js` continues to resolve.

**Why**: Avoids reconfiguring Webpack/Vite. Metro's web output is production-grade in Expo SDK 52.

## Risks / Trade-offs

- **`react-native-calendars` web compatibility** → Verify in spike; if it breaks, swap to `react-big-calendar` for desktop and a lighter mobile-web variant. Mitigation: spike before committing other screens.
- **iOS Safari push notifications require PWA install** → In-app banner that detects iOS Safari and instructs the user to "Add to Home Screen" before enabling reminders. Daily-summary email could be a fallback if uptake is poor.
- **AsyncStorage on web uses localStorage** (~5MB cap, synchronous under the hood) → Fine for our auth tokens / preferences. If we ever cache large datasets, switch to IndexedDB.
- **`expo-notifications` removal breaks current `notificationService.ts`** → Rewrite the service against `firebase/messaging`; preserve the exported API so callers don't change.
- **No service-worker auth interception** → Firestore SDK handles auth in-memory; no SW-level auth needed. The service worker is messaging-only.
- **Bundle size** → `react-native-web` + Firebase modular SDK is ~250KB gzipped. Acceptable for an authenticated app behind a login wall. Code-split routes if it grows.
- **Testing matrix** → Add Chrome desktop + Chrome Android + iOS Safari to manual smoke tests. Jest tests with jsdom should cover unit logic without changes.

## Migration Plan

1. **Spike (1–2 days)**: Add `react-native-web` + `react-dom`, run `expo start --web`, confirm a representative screen (e.g., Day Planner) renders. Validate `react-native-calendars`.
2. **Firebase swap (2–3 days)**: Replace `@react-native-firebase` with `firebase` JS SDK across `src/services/firebase/*`, keep exported APIs stable. Run unit tests.
3. **Notifications swap (1–2 days)**: Rewrite `notificationService.ts` against `firebase/messaging`; add service worker; add iOS PWA-install prompt.
4. **Responsive layout (2–3 days)**: Add `useBreakpoint`, side-rail navigator variant, calendar 2-pane on desktop, max-width wrapper on other screens.
5. **Hosting + CI (1 day)**: `firebase init hosting`, GitHub Action to build + deploy on merge to `main`, preview channels on PRs.
6. **Cleanup (1 day)**: Remove Android/iOS-only deps and assets; update `CLAUDE.md` and `package.json` scripts.

**Rollback**: Until first production deploy, rollback is `git revert`. Post-deploy, Firebase Hosting keeps prior versions — one click to re-promote.

## Open Questions

- Domain for hosting: a Firebase default subdomain (`*.web.app`) for now, or set up a custom domain?
- Do we want PWA installability (manifest + service worker for caching) on day one, or after launch?
- Analytics: keep Firebase Analytics web SDK, or switch to a privacy-friendlier option (Plausible) given family-only use?
