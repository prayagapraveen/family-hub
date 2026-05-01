import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from './app';

interface UserProfile {
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: any;
  updatedAt: any;
}

const usersCollection = () => collection(db, 'users');

export const userService = {
  createUserProfile: async (
    uid: string,
    data: { email: string; displayName: string },
  ): Promise<void> => {
    await setDoc(doc(usersCollection(), uid), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  },

  getUserProfile: async (uid: string): Promise<UserProfile | null> => {
    const snap = await getDoc(doc(usersCollection(), uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  },

  updateUserProfile: async (uid: string, data: Partial<UserProfile>): Promise<void> => {
    await updateDoc(doc(usersCollection(), uid), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  addFcmToken: async (uid: string, token: string): Promise<void> => {
    await updateDoc(doc(usersCollection(), uid), {
      fcmTokens: arrayUnion(token),
      updatedAt: serverTimestamp(),
    });
  },

  removeFcmToken: async (uid: string, token: string): Promise<void> => {
    await updateDoc(doc(usersCollection(), uid), {
      fcmTokens: arrayRemove(token),
      updatedAt: serverTimestamp(),
    });
  },
};
