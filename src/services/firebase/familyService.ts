import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Family } from '../../types/family';
import { defaultFamilyName } from '../../utils/familyName';

const familyDoc = (familyId: string) => doc(db, 'families', familyId);
const familiesCollection = () => collection(db, 'families');

const toFamily = (id: string, data: any): Family => ({
  familyId: id,
  name: data.name,
  createdAt: typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
  createdBy: data.createdBy,
});

export const familyService = {
  /**
   * Creates a new family doc, seeded with a default name derived from the
   * creator's displayName. Returns the new familyId.
   */
  createFamily: async (uid: string, displayName: string): Promise<string> => {
    const ref = doc(familiesCollection());
    await setDoc(ref, {
      name: defaultFamilyName(displayName),
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
    return ref.id;
  },

  getFamilyById: async (familyId: string): Promise<Family | null> => {
    const snap = await getDoc(familyDoc(familyId));
    if (!snap.exists()) return null;
    return toFamily(snap.id, snap.data());
  },

  updateFamilyName: async (familyId: string, name: string, byUid: string): Promise<void> => {
    await updateDoc(familyDoc(familyId), {
      name,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  subscribeFamily: (familyId: string, cb: (family: Family | null) => void): Unsubscribe => {
    return onSnapshot(familyDoc(familyId), (snap) => {
      if (!snap.exists()) {
        cb(null);
        return;
      }
      cb(toFamily(snap.id, snap.data()));
    });
  },
};
