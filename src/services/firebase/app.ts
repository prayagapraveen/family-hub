import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  Auth,
} from 'firebase/auth';
import { initializeFirestore, getFirestore, Firestore } from 'firebase/firestore';

const realApiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;

const firebaseConfig = {
  // getAuth() throws synchronously on a missing/empty apiKey, which would crash the
  // bundle and leave the page blank. Use harmless placeholders so the bundle loads;
  // any actual auth/firestore call will surface a clear error until .env is filled.
  apiKey: realApiKey || 'AIza_PLACEHOLDER_FILL_IN_ENV',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'placeholder.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'placeholder-project',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'placeholder.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '0',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '0:0:web:0',
};

if (!realApiKey) {
  console.warn(
    '[firebase] EXPO_PUBLIC_FIREBASE_* env vars are missing. The page will render with ' +
      'placeholder config, but auth/firestore calls will fail. Copy .env.example to .env, ' +
      'fill in your Firebase web config (Firebase Console -> Project Settings -> General -> ' +
      'Your apps -> Web), then restart the dev server.',
  );
}

export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);

// initializeFirestore must run before any getFirestore() call. ignoreUndefinedProperties
// makes the JS SDK behave like the native SDK we replaced — undefined fields are dropped
// instead of throwing, so optional form fields (email, phone, etc.) work without callers
// having to strip undefined before each write.
let _db: Firestore;
try {
  _db = initializeFirestore(app, { ignoreUndefinedProperties: true });
} catch {
  _db = getFirestore(app);
}
export const db: Firestore = _db;

if (typeof window !== 'undefined' && realApiKey) {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('[firebase] Failed to set browser local persistence', err);
  });
}
