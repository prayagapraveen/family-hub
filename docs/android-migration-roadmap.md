# Android Migration Roadmap

Status: **deferred / planning** — captured 2026-06-16, not started.

Family Hub is built on React Native + Expo (SDK 54). The UI already uses RN
primitives (`View`/`Text`/`Pressable`) via `react-native-web`, so the screens,
navigation, Redux store, hooks, types, and **all pure utils** (`receiptParse`,
`itemCategory`, `billDictionary`, `healthStats`, …) port to a native Android
build essentially unchanged. The work is concentrated in the handful of
**web-only seams** that reach for the DOM, a CDN `<script>`, Web Push, or a
browser popup. This doc lists every one of them with its native replacement.

When this is picked up, convert the relevant section into an OpenSpec change
(`/opsx:propose android-<area>`); this file is the backlog, not the spec.

---

## Approach

- Keep the single Expo codebase. Add the Android target via `expo prebuild` +
  **EAS Build** (or a local dev client). No rewrite.
- Prefer **platform-split modules** (`foo.web.ts` / `foo.native.ts`, same export
  signature) over `Platform.OS` branches inside one file, so the web bundle
  never imports native-only deps and vice-versa. The service-layer signatures
  (`receiptOcrService.recognize`, `notificationService.*`) already make this
  clean — the callers (thunks/hooks/screens) don't change.
- Decide early: stay on the **Firebase JS SDK** (works in RN, least churn) or
  move to **`@react-native-firebase/*`** (better native offline + native FCM,
  but a larger change). Recommendation: start on the JS SDK, adopt RN Firebase
  only for Messaging (see Notifications).

---

## 1. Receipt / bill reading — the headline item

**Current (web only):** `src/services/receiptOcrService.ts` is entirely
DOM-bound — it injects **Tesseract.js** and **pdf.js** from a CDN as `<script>`
tags, rasterizes via `<canvas>` / `createImageBitmap`, and `throw`s on
`Platform.OS !== 'web'`. None of this runs on Android.

**Android replacement — Google ML Kit (the "Google bill reading kit"):**

- **Text Recognition v2** (on-device, **free**, no per-scan API cost) via
  `@react-native-ml-kit/text-recognition` — feed it an image URI, get back text
  + per-line bounding boxes. More accurate than Tesseract on phone photos.
- **Document Scanner** (Google's ML Kit Document Scanner) for capture: auto edge
  detection, perspective crop, glare/shadow cleanup → a clean page image, then
  hand that to Text Recognition. This is the big quality jump over "user uploads
  a crooked photo." Options: ML Kit Document Scanner API, or VisionCamera +
  frame processor for live capture.
- **Reuse `parseReceiptText` as-is.** It is a pure util and platform-agnostic —
  the recent Coop/Aldi/Mago/Lidl fixes (money-column name splitting, rate-line
  dropping, leading-quantity, tax-column guards) all carry over. Only the
  *text-extraction front end* changes.

**Plan:**
1. Split `receiptOcrService` into `.web.ts` (current Tesseract/pdf.js) and
   `.native.ts` (ML Kit), both returning `ExtractedReceipt` from
   `parseReceiptText(text)`.
2. ML Kit text recognition supports Latin script (covers en/de/fr/it/es). Drop
   the explicit `eng+deu` language list — ML Kit auto-handles Latin.
3. **PDFs:** ML Kit is image-only. Either keep PDF import web-only, or add a
   native PDF→image step (e.g. `react-native-pdf-to-image` / `pdf.js` in a
   WebView). Most phone-captured receipts are images, so PDF can be Phase 2.
4. Add camera permission + the Document Scanner capture flow to the
   Shopping/Spending "scan receipt" entry points (`ReceiptReviewModal`,
   `BillReviewModal`).
5. Remove the CDN `<script>` loader path from the native build (it relies on
   `document`).

**Cost note:** ML Kit on-device recognition is free and offline — consistent
with the app's "no paid models" stance. Avoid the *Cloud* Vision/Document AI
APIs (those are billed per page); on-device ML Kit is the right tier.

---

## 2. Push notifications

**Current (web):** `src/services/notificationService.ts` uses
`firebase/messaging` (Web Push): VAPID key, `getToken`, and a service worker at
`public/firebase-messaging-sw.js`. Web-only APIs (`Notification`,
`navigator.serviceWorker`).

**Android changes:**
- Native FCM via **`@react-native-firebase/messaging`** (or Expo Notifications
  with an FCM `google-services.json`). No VAPID, no service worker — replace the
  SW background handler with a native background message handler.
- Token registration (`userService.addFcmToken` / `removeFcmToken`) stays the
  same — only the token *source* changes. Keep the `fcmTokens[]` array on
  `users/{uid}`.
- Request the Android 13+ `POST_NOTIFICATIONS` runtime permission.

**Intersecting pre-existing TODO — server-side scheduler is still not built.**
`scheduleDailySummary` / `scheduleEventReminder` are **no-ops today** (see the
comments in `notificationService.ts`); the design assumes Cloud Functions will
push the 8:30 PM daily summary and 1-hour reminders, but those functions don't
exist yet. Pickup/event reminders are currently **stored-only** (see
`docs/pickups-roadmap.md`). Android unlocks an alternative: **Expo Notifications
local scheduling** can fire event/pickup/reminder notifications on-device
without any Cloud Function — worth considering for the reminder features instead
of (or before) building the server scheduler.

---

## 3. Authentication (Google sign-in)

**Current (web):** `authService.ts` uses `signInWithPopup(auth, new
GoogleAuthProvider())` — popup is web-only. Email/password is cross-platform and
needs no change.

**Android change:** native Google Sign-In via
`@react-native-google-signin/google-signin` to get an `idToken`, then
`signInWithCredential(auth, GoogleAuthProvider.credential(idToken))`.
`GoogleSignInButton` already ships a native "G" glyph fallback, so only the
`onPress` handler wiring changes. Needs the SHA-1/SHA-256 signing certs
registered in Firebase + `google-services.json`.

---

## 4. Health tracker — Android *unlocks* the deferred feature

`docs/health-tracker-roadmap.md` deferred device sync because Google Fit is
web-incompatible and its REST API is sunsetting. On Android this becomes the
natural unlock:

- **Health Connect** (Google's Fit successor) via `react-native-health-connect`
  for **steps** (and optionally weight/BP/sugar reads), replacing manual-only
  entry. Requires the Health Connect permissions flow + the activity-recognition
  permission.
- Keep manual entry as the cross-platform fallback (and the only path on web).
- Privacy model is unchanged: metrics stay private under `users/{uid}`,
  opt-in family sharing via `sharedHealth/{familyId}/members/{ownerUid}`.

---

## 5. Smaller web-only shims to port

| Area | File(s) | Current (web) | Android change |
|------|---------|---------------|----------------|
| QR code | `src/components/QrCode/index.tsx` | Renders SVG via `dangerouslySetInnerHTML`; shows a **"QR" placeholder on native** (non-functional) | Use `react-native-qrcode-svg` for real native rendering (invitation share) |
| Deep links / invites | `src/utils/joinUrl.ts`, `InvitationShareScreen`, `JoinFamilyScreen` | Web join URL | Add Android **App Links** + deep-link config so invite URLs open the app; keep code-entry fallback |
| Destructive confirm | `src/utils/confirm.ts` | ✅ already has a native `Alert.alert` branch | none |
| Shadows | `src/theme/shadows.ts` | verify web `boxShadow` vs native `elevation`/shadow* | confirm native shadow props are set |
| PWA shell | `web/index.html`, `public/manifest.json`, `IosInstallBanner`, `firebase-messaging-sw.js` | Web/PWA only | no-op on native; ensure they're not imported in the native bundle |
| Platform detection | `src/utils/platformDetection.ts` | check assumptions | audit for `window`/`navigator` use |

Sweep for remaining seams before each phase:
`Platform.OS`, `typeof window`, `typeof document`, `navigator.`, `import.meta`,
raw `<img>`/`dangerouslySetInnerHTML` (37 files currently reference one of these
— most are harmless RN responsive logic, but each scan-/auth-/QR-related one
needs review).

---

## 6. Data & storage

- **AsyncStorage** is already cross-platform (resolves to `localStorage` on web,
  native store on Android) — no change.
- **Firestore offline persistence** differs between JS SDK and RN Firebase;
  validate offline reads/writes on a real device.
- `firestore.rules` are backend config — unchanged by the client platform.

---

## 7. Build & release checklist

- `expo prebuild` → generate `android/`; configure **EAS Build**.
- `google-services.json` from the Firebase Android app; register debug + release
  SHA certs (needed for Google sign-in and FCM).
- Android permissions: `CAMERA` (receipt scan), `POST_NOTIFICATIONS`,
  `ACTIVITY_RECOGNITION` + Health Connect perms (if steps sync).
- App icon / splash / adaptive icon; package name; versionCode.
- Play Store listing, signing key, internal-testing track.

---

## Suggested phasing

1. **Bootstrap** — prebuild, EAS, `google-services.json`, app launches on a
   device with email/password auth + Firestore working.
2. **Receipt OCR via ML Kit** (the headline) — Document Scanner + Text
   Recognition → `parseReceiptText`; images first, PDFs later.
3. **Notifications** — native FCM; decide server scheduler vs Expo local
   notifications for reminders.
4. **Google sign-in** — native flow.
5. **Health Connect** — steps sync (the Android-unlocked feature).
6. **Polish** — QR native rendering, deep links/App Links, shadows, store
   release.
