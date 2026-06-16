import { collection, doc, setDoc, deleteDoc, onSnapshot, serverTimestamp, Unsubscribe } from 'firebase/firestore';
import { db } from './app';
import type { SharedHealthSnapshot } from '../../types/health';

// Opt-in shared snapshots: sharedHealth/{familyId}/{ownerUid}. Family-readable,
// owner-write (enforced by firestore.rules).
const sharedCollection = (familyId: string) => collection(db, 'sharedHealth', familyId);
const sharedDoc = (familyId: string, ownerUid: string) => doc(db, 'sharedHealth', familyId, ownerUid);

const toSnapshot = (ownerUid: string, data: any): SharedHealthSnapshot => ({
  ownerUid,
  weight: data?.weight ?? undefined,
  bp: data?.bp ?? undefined,
  sugar: data?.sugar ?? undefined,
  updatedAt: typeof data?.updatedAt?.toDate === 'function' ? data.updatedAt.toDate().toISOString() : (data?.updatedAt ?? ''),
});

export const sharedHealthService = {
  subscribeFamily: (familyId: string, cb: (rows: SharedHealthSnapshot[]) => void): Unsubscribe =>
    onSnapshot(sharedCollection(familyId), (snap) => cb(snap.docs.map((d) => toSnapshot(d.id, d.data())))),

  /** Publish (or replace) a member's shared snapshot. Owner-only by rule. */
  setSnapshot: async (
    familyId: string,
    ownerUid: string,
    snapshot: Omit<SharedHealthSnapshot, 'updatedAt'>,
  ): Promise<void> => {
    await setDoc(sharedDoc(familyId, ownerUid), { ...snapshot, updatedAt: serverTimestamp() });
  },

  /** Remove the snapshot entirely (nothing shared). */
  clearSnapshot: async (familyId: string, ownerUid: string): Promise<void> => {
    await deleteDoc(sharedDoc(familyId, ownerUid));
  },
};
