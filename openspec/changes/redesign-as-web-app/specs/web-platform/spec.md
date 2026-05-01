## ADDED Requirements

### Requirement: Web build target via Expo for Web
The system SHALL produce a deployable web bundle from the existing Expo project using `react-native-web`, so that all current React Native screens and components render in a browser without per-screen rewrites.

#### Scenario: Developer runs the web dev server
- **WHEN** the developer runs `npm run web` (mapped to `expo start --web`)
- **THEN** Metro starts, opens a browser tab on `http://localhost:19006` (or next free port), and the app renders the authenticated home screen for an existing test user

#### Scenario: Production web bundle is generated
- **WHEN** the developer runs `npm run build:web` (mapped to `expo export -p web`)
- **THEN** a `dist/` directory is produced containing `index.html`, hashed JS/CSS bundles, and static assets, ready to upload to a static host

### Requirement: Native-only platform branches must not crash the web bundle
Any code that imports a native-only API SHALL be guarded so the web bundle compiles and runs without runtime errors.

#### Scenario: A screen uses a native-only module
- **WHEN** a component imports an API that has no web implementation (e.g., a native push API)
- **THEN** the import is wrapped in a `Platform.OS === 'web'` branch or replaced with a web-compatible alternative, and the web bundle loads without throwing

#### Scenario: Web bundle loads cleanly
- **WHEN** the production web bundle is loaded in Chrome, Safari, and Firefox (latest two versions)
- **THEN** no console errors appear during initial render, and the login screen is interactive

### Requirement: Path aliases continue to work on web
The `@/` path alias defined for the project SHALL resolve correctly under the web build.

#### Scenario: Importing via @/ alias on web
- **WHEN** a web-rendered component imports `@/components/Foo`
- **THEN** Metro resolves it to `src/components/Foo` and the bundle includes the module
