import firestore from '@react-native-firebase/firestore';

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

const getFamilyCollection = (userId: string) =>
  firestore().collection('users').doc(userId).collection('familyMembers');

export const familyService = {
  addFamilyMember: async (
    userId: string,
    member: Omit<FamilyMemberData, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> => {
    const docRef = await getFamilyCollection(userId).add({
      ...member,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    return docRef.id;
  },

  getFamilyMembers: async (userId: string): Promise<FamilyMemberData[]> => {
    const snapshot = await getFamilyCollection(userId).get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FamilyMemberData));
  },

  updateFamilyMember: async (
    userId: string,
    memberId: string,
    data: Partial<FamilyMemberData>,
  ): Promise<void> => {
    await getFamilyCollection(userId).doc(memberId).update({
      ...data,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  deleteFamilyMember: async (userId: string, memberId: string): Promise<void> => {
    await getFamilyCollection(userId).doc(memberId).delete();
  },

  onFamilyMembersChanged: (
    userId: string,
    callback: (members: FamilyMemberData[]) => void,
  ) => {
    return getFamilyCollection(userId).onSnapshot((snapshot) => {
      const members = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FamilyMemberData));
      callback(members);
    });
  },
};
