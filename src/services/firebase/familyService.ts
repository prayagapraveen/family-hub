import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './app';

interface FamilyMemberData {
  id: string;
  name: string;
  relationship: string;
  email?: string;
  phone?: string;
  avatarColor: string;
  createdAt: any;
  updatedAt: any;
}

const familyCollection = (userId: string) =>
  collection(db, 'users', userId, 'familyMembers');

export const familyService = {
  addFamilyMember: async (
    userId: string,
    member: Omit<FamilyMemberData, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> => {
    const docRef = await addDoc(familyCollection(userId), {
      ...member,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  getFamilyMembers: async (userId: string): Promise<FamilyMemberData[]> => {
    const snapshot = await getDocs(familyCollection(userId));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as FamilyMemberData));
  },

  updateFamilyMember: async (
    userId: string,
    memberId: string,
    data: Partial<FamilyMemberData>,
  ): Promise<void> => {
    await updateDoc(doc(familyCollection(userId), memberId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  deleteFamilyMember: async (userId: string, memberId: string): Promise<void> => {
    await deleteDoc(doc(familyCollection(userId), memberId));
  },

  onFamilyMembersChanged: (
    userId: string,
    callback: (members: FamilyMemberData[]) => void,
  ) => {
    return onSnapshot(familyCollection(userId), (snapshot) => {
      const members = snapshot.docs.map(
        (d) => ({ id: d.id, ...d.data() } as FamilyMemberData),
      );
      callback(members);
    });
  },
};
