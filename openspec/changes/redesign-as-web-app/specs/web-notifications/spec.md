## ADDED Requirements

### Requirement: Browser notification permission is requested in-flow
The application SHALL request browser notification permission only after the user explicitly opts in (e.g., toggles "Enable reminders" in settings), not on first page load.

#### Scenario: User opts in to reminders
- **WHEN** the user toggles "Enable reminders" on for the first time
- **THEN** the browser's `Notification.requestPermission()` prompt is shown and the user's choice is persisted

#### Scenario: Permission previously granted
- **WHEN** the user toggles "Enable reminders" on after previously granting permission
- **THEN** no prompt is shown and the FCM token registration proceeds immediately

#### Scenario: Permission previously denied
- **WHEN** the user toggles "Enable reminders" on after previously denying permission
- **THEN** an in-app message explains how to re-enable notifications in browser settings, and the toggle reverts to off

### Requirement: FCM web token is registered with the user document
On successful permission grant, the system SHALL retrieve an FCM web token via `getToken()` and store it on the user's Firestore document so server-side functions can target the device.

#### Scenario: Token stored after opt-in
- **WHEN** the user grants notification permission
- **THEN** `getToken({ vapidKey })` returns a token and the user's Firestore doc is updated with `fcmTokens: arrayUnion(token)`

#### Scenario: Token refresh handled
- **WHEN** Firebase rotates the FCM token (`onTokenRefresh`-equivalent flow)
- **THEN** the new token replaces the old one in the user's Firestore doc

### Requirement: Foreground and background messages are delivered
Push messages SHALL be received in both foreground (tab open) and background (tab closed/minimized) states.

#### Scenario: Foreground message
- **WHEN** an FCM message arrives while the app tab is focused
- **THEN** an in-app toast or banner displays the message

#### Scenario: Background message via service worker
- **WHEN** an FCM message arrives while the tab is closed or backgrounded
- **THEN** the registered `firebase-messaging-sw.js` service worker shows a system notification with the message title and body

### Requirement: iOS Safari users are guided to install the PWA before enabling push
The app SHALL detect iOS Safari users and instruct them to add the app to their home screen before push notifications can be enabled, since iOS only supports web push from installed PWAs.

#### Scenario: iOS Safari user toggles reminders
- **WHEN** the user is on iOS Safari and the app is not installed to home screen
- **THEN** an instructional banner appears explaining how to "Add to Home Screen" and the reminders toggle stays off until the app is opened from the installed icon

### Requirement: Existing notification use cases continue to fire
The daily summary (~8:30 PM) and 1-hour pre-event reminder use cases SHALL continue to fire on the web target, with no change required to server-side scheduling.

#### Scenario: Daily summary reminder
- **WHEN** the scheduled function fires the daily summary at 8:30 PM
- **THEN** subscribed web users receive a browser notification listing tomorrow's events

#### Scenario: 1-hour pre-event reminder
- **WHEN** an event is due to start in one hour
- **THEN** subscribed web users receive a browser notification with the event title, time, and location
