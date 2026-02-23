import firestore from '@react-native-firebase/firestore';

interface UserProfile {
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: any;
  updatedAt: any;
}

const usersCollection = firestore().collection('users');

export const userService = {
  createUserProfile: async (uid: string, data: { email: string; displayName: string }): Promise<void> => {
    await usersCollection.doc(uid).set({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  getUserProfile: async (uid: string): Promise<UserProfile | null> => {
    const doc = await usersCollection.doc(uid).get();
    if (!doc.exists) return null;
    return doc.data() as UserProfile;
  },

  updateUserProfile: async (uid: string, data: Partial<UserProfile>): Promise<void> => {
    await usersCollection.doc(uid).update({
      ...data,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },
};
