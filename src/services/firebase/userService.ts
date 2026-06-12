import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { User, AuthProvider } from '../../types/user';

const userDoc = (uid: string) => doc(db, 'users', uid);

export interface CreateUserDocInput {
  familyId: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: AuthProvider;
}

export const userService = {
  getUserDoc: async (uid: string): Promise<User | null> => {
    const snap = await getDoc(userDoc(uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      familyId: data.familyId,
      email: data.email,
      displayName: data.displayName,
      photoURL: data.photoURL ?? null,
      authProvider: data.authProvider,
      createdAt: typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
      joinedFamilyAt: typeof data.joinedFamilyAt?.toDate === 'function' ? data.joinedFamilyAt.toDate().toISOString() : (data.joinedFamilyAt ?? ''),
    };
  },

  createUserDoc: async (uid: string, input: CreateUserDocInput): Promise<void> => {
    await setDoc(userDoc(uid), {
      familyId: input.familyId,
      email: input.email,
      displayName: input.displayName,
      photoURL: input.photoURL,
      authProvider: input.authProvider,
      createdAt: serverTimestamp(),
      joinedFamilyAt: serverTimestamp(),
    });
  },

  deleteUserDoc: async (uid: string): Promise<void> => {
    await deleteDoc(userDoc(uid));
  },

  updateUserDoc: async (uid: string, data: Partial<Pick<User, 'displayName' | 'photoURL' | 'familyId'>>): Promise<void> => {
    await updateDoc(userDoc(uid), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  subscribeUserDoc: (uid: string, cb: (user: User | null) => void): Unsubscribe => {
    return onSnapshot(userDoc(uid), (snap) => {
      if (!snap.exists()) {
        cb(null);
        return;
      }
      const data = snap.data();
      cb({
        id: snap.id,
        familyId: data.familyId,
        email: data.email,
        displayName: data.displayName,
        photoURL: data.photoURL ?? null,
        authProvider: data.authProvider,
        createdAt: typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
        joinedFamilyAt: typeof data.joinedFamilyAt?.toDate === 'function' ? data.joinedFamilyAt.toDate().toISOString() : (data.joinedFamilyAt ?? ''),
      });
    });
  },

  // FCM tokens stay as an array on the user doc for now (matches the existing
  // notification flow and avoids a separate refactor in this change).
  addFcmToken: async (uid: string, token: string): Promise<void> => {
    await updateDoc(userDoc(uid), {
      fcmTokens: arrayUnion(token),
      updatedAt: serverTimestamp(),
    });
  },

  removeFcmToken: async (uid: string, token: string): Promise<void> => {
    await updateDoc(userDoc(uid), {
      fcmTokens: arrayRemove(token),
      updatedAt: serverTimestamp(),
    });
  },
};
