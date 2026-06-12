import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from './app';
import type { AuthProvider } from '../../types/user';

export interface AuthSessionUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: AuthProvider;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: AuthSessionUser;
}

const toSessionUser = (
  fbUser: FirebaseUser,
  provider: AuthProvider,
  displayNameOverride?: string,
): AuthSessionUser => ({
  uid: fbUser.uid,
  email: fbUser.email || '',
  displayName: displayNameOverride || fbUser.displayName || (fbUser.email || '').split('@')[0] || '',
  photoURL: fbUser.photoURL ?? null,
  authProvider: provider,
});

export const authService = {
  signUp: async (email: string, password: string, displayName: string): Promise<AuthResult> => {
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName });
      return {
        success: true,
        user: toSessionUser(credential.user, 'password', displayName),
      };
    } catch (error: any) {
      return { success: false, error: error.message || 'Sign up failed' };
    }
  },

  signIn: async (email: string, password: string): Promise<AuthResult> => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: toSessionUser(credential.user, 'password') };
    } catch (error: any) {
      return { success: false, error: error.message || 'Sign in failed' };
    }
  },

  signInWithGoogle: async (): Promise<AuthResult> => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      return { success: true, user: toSessionUser(credential.user, 'google') };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { success: false, error: 'Sign-in cancelled' };
      }
      if (code === 'auth/account-exists-with-different-credential') {
        return {
          success: false,
          error: 'An account already exists with this email using a different sign-in method.',
        };
      }
      return { success: false, error: error.message || 'Google sign-in failed' };
    }
  },

  // signUpWithGoogle is functionally identical — Google decides whether the
  // account is new based on its own state. Aliased for caller clarity.
  signUpWithGoogle: async (): Promise<AuthResult> => {
    return authService.signInWithGoogle();
  },

  signOut: async (): Promise<void> => {
    await signOut(auth);
  },

  resetPassword: async (email: string): Promise<AuthResult> => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Password reset failed' };
    }
  },

  getCurrentUser: (): AuthSessionUser | null => {
    const u = auth.currentUser;
    if (!u) return null;
    // Provider can't be inferred from Firebase user object alone; default to 'password'.
    // Real provider lives on the users/{uid} doc and is loaded by AppInitializer.
    return toSessionUser(u, 'password');
  },

  onAuthStateChanged: (callback: (user: FirebaseUser | null) => void) => {
    return onAuthStateChanged(auth, callback);
  },
};
