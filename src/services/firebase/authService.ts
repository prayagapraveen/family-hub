import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth } from './app';
import { userService } from './userService';

interface AuthResult {
  success: boolean;
  error?: string;
  user?: { uid: string; email: string; displayName: string | null };
}

export const authService = {
  signUp: async (email: string, password: string, displayName: string): Promise<AuthResult> => {
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName });
      await userService.createUserProfile(credential.user.uid, { email, displayName });
      return {
        success: true,
        user: { uid: credential.user.uid, email, displayName },
      };
    } catch (error: any) {
      return { success: false, error: error.message || 'Sign up failed' };
    }
  },

  signIn: async (email: string, password: string): Promise<AuthResult> => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const user = credential.user;
      return {
        success: true,
        user: { uid: user.uid, email: user.email || '', displayName: user.displayName },
      };
    } catch (error: any) {
      return { success: false, error: error.message || 'Sign in failed' };
    }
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

  getCurrentUser: () => {
    const user = auth.currentUser;
    if (!user) return null;
    return { uid: user.uid, email: user.email || '', displayName: user.displayName };
  },

  onAuthStateChanged: (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, callback);
  },
};
