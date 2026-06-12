import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Member, Relationship } from '../../types/family';
import { withAuthorship, withUpdate } from '../../utils/authorship';

const membersCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'members');

const toMember = (familyId: string, id: string, data: any): Member => ({
  id,
  familyId,
  uid: data.uid ?? null,
  name: data.name,
  relationship: data.relationship,
  email: data.email ?? null,
  emoji: data.emoji,
  avatarColor: data.avatarColor,
  createdAt: typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
  updatedAt: typeof data.updatedAt?.toDate === 'function' ? data.updatedAt.toDate().toISOString() : (data.updatedAt ?? ''),
  createdBy: data.createdBy,
});

export interface AddAccountHolderInput {
  uid: string;
  email: string;
  displayName: string;
  relationship?: Relationship | string;
  emoji?: string;
  avatarColor?: string;
}

export interface AddTrackedMemberInput {
  name: string;
  relationship: Relationship | string;
  emoji?: string;
  avatarColor: string;
}

export const memberService = {
  /**
   * Creates a member record for a Firebase auth user joining the family.
   * Used both when a user creates a new family (relationship: 'self') and
   * when a user redeems an invitation (relationship defaults to 'spouse').
   */
  addAccountHolderMember: async (
    familyId: string,
    input: AddAccountHolderInput,
  ): Promise<string> => {
    const ref = doc(membersCollection(familyId));
    await setDoc(
      ref,
      withAuthorship(
        {
          familyId,
          uid: input.uid,
          name: input.displayName,
          email: input.email,
          relationship: input.relationship ?? 'spouse',
          emoji: input.emoji,
          avatarColor: input.avatarColor ?? '#4F46E5',
        },
        input.uid,
      ),
    );
    return ref.id;
  },

  addTrackedMember: async (
    familyId: string,
    input: AddTrackedMemberInput,
    byUid: string,
  ): Promise<string> => {
    const ref = await addDoc(
      membersCollection(familyId),
      withAuthorship(
        {
          familyId,
          uid: null,
          name: input.name,
          email: null,
          relationship: input.relationship,
          emoji: input.emoji,
          avatarColor: input.avatarColor,
        },
        byUid,
      ),
    );
    return ref.id;
  },

  updateMember: async (
    familyId: string,
    memberId: string,
    data: Partial<Pick<Member, 'name' | 'relationship' | 'emoji' | 'avatarColor'>>,
    byUid: string,
  ): Promise<void> => {
    await updateDoc(doc(membersCollection(familyId), memberId), withUpdate(data, byUid));
  },

  removeMember: async (familyId: string, memberId: string): Promise<void> => {
    await deleteDoc(doc(membersCollection(familyId), memberId));
  },

  subscribeMembers: (familyId: string, cb: (members: Member[]) => void): Unsubscribe => {
    return onSnapshot(
      query(membersCollection(familyId), orderBy('createdAt', 'asc')),
      (snap) => {
        const members = snap.docs.map((d) => toMember(familyId, d.id, d.data()));
        cb(members);
      },
    );
  },
};
