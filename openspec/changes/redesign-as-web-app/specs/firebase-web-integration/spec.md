## ADDED Requirements

### Requirement: Firebase JS SDK replaces native Firebase modules
The application SHALL use the modular `firebase` JS SDK for all Firebase operations (Auth, Firestore, Messaging, Analytics) instead of `@react-native-firebase/*`.

#### Scenario: No native Firebase imports remain
- **WHEN** the project is searched for `from '@react-native-firebase`
- **THEN** zero matches are returned

#### Scenario: Firebase initializes in the browser
- **WHEN** the web bundle loads
- **THEN** `initializeApp()` is called once with the project's web config and subsequent calls to `getAuth()`, `getFirestore()`, and `getMessaging()` return working instances

### Requirement: Auth flows work on web
Sign-in, sign-up, sign-out, and session persistence SHALL function via the Firebase JS Auth SDK using browser local persistence.

#### Scenario: Email/password sign-in
- **WHEN** the user submits valid credentials on the login screen
- **THEN** `signInWithEmailAndPassword` resolves, the user object is stored in Redux, and the user is navigated to the home screen

#### Scenario: Session persists across reloads
- **WHEN** an authenticated user reloads the browser tab
- **THEN** the auth state is restored from local persistence and the user lands on the home screen without re-entering credentials

### Requirement: Firestore reads and writes use the JS SDK
All existing Firestore operations SHALL be migrated to the modular JS SDK while preserving the exported API of the service layer.

#### Scenario: Service-layer signatures unchanged
- **WHEN** a Redux thunk imports `getEventsForUser` from `src/services/firebase/eventsService`
- **THEN** the function signature and return shape are identical to before the migration, with only the internal implementation changed to use `firebase/firestore`

#### Scenario: Real-time listeners work in the browser
- **WHEN** a screen subscribes to events via `onSnapshot`
- **THEN** updates pushed from another client appear in the UI within seconds, without requiring a manual refresh

### Requirement: Firebase web config is environment-driven
The Firebase web config (apiKey, authDomain, projectId, messagingSenderId, appId) SHALL be loaded from environment variables, not hard-coded.

#### Scenario: Config from env at build time
- **WHEN** the web bundle is built
- **THEN** Firebase config values are sourced from `EXPO_PUBLIC_FIREBASE_*` env vars and injected into the bundle
