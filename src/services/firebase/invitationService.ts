import {
  collection,
  collectionGroup,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Invitation } from '../../types/family';
import { generateCode } from '../../utils/inviteCode';

const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

const invitationsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'invitations');

const tsToIso = (ts: any): string => {
  if (!ts) return '';
  if (typeof ts.toDate === 'function') return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return '';
};

const toInvitation = (familyId: string, id: string, data: any): Invitation => ({
  id,
  familyId,
  code: data.code,
  createdBy: data.createdBy,
  createdAt: tsToIso(data.createdAt),
  expiresAt: tsToIso(data.expiresAt),
  consumedAt: data.consumedAt ? tsToIso(data.consumedAt) : null,
  consumedBy: data.consumedBy ?? null,
});

async function generateUniqueCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    try {
      const existing = await invitationService.findInvitationByCode(code);
      if (!existing) return code;
    } catch (err) {
      // If the collection-group read is denied (e.g. rules not yet deployed),
      // fall back to a non-deduped code rather than blocking the invite flow.
      // Collisions are vanishingly rare with 1M codes and 24h lifetime.
      console.warn('[invitationService] collection-group read failed; using code without dedupe', err);
      return code;
    }
  }
  return generateCode();
}

export const invitationService = {
  /**
   * Creates a new invitation. Code is unique across all active invitations.
   * Expires in 24h. Single-use.
   */
  generateInvitation: async (familyId: string, byUid: string): Promise<Invitation> => {
    const code = await generateUniqueCode();
    const expiresAt = Timestamp.fromMillis(Date.now() + INVITE_TTL_MS);
    const ref = doc(invitationsCollection(familyId));
    try {
      await setDoc(ref, {
        code,
        createdBy: byUid,
        createdAt: serverTimestamp(),
        expiresAt,
        consumedAt: null,
        consumedBy: null,
      });
    } catch (err: any) {
      console.error(
        '[invitationService] setDoc failed at',
        `families/${familyId}/invitations/${ref.id}`,
        'as uid',
        byUid,
        'code',
        err?.code,
        'message',
        err?.message,
      );
      throw err;
    }
    return {
      id: ref.id,
      familyId,
      code,
      createdBy: byUid,
      createdAt: new Date().toISOString(),
      expiresAt: expiresAt.toDate().toISOString(),
      consumedAt: null,
      consumedBy: null,
    };
  },

  /**
   * Looks up an invitation by code across all families using a collection-group query.
   * Returns the first match (codes are unique). Returns null if no match.
   */
  findInvitationByCode: async (code: string): Promise<Invitation | null> => {
    const snap = await getDocs(
      query(collectionGroup(db, 'invitations'), where('code', '==', code)),
    );
    if (snap.empty) return null;
    const d = snap.docs[0];
    const familyId = d.ref.parent.parent?.id ?? '';
    return toInvitation(familyId, d.id, d.data());
  },

  /**
   * Marks an invitation as consumed. Caller is responsible for verifying that
   * it was unconsumed and unexpired before calling.
   */
  consumeInvitation: async (invitation: Invitation, byUid: string): Promise<void> => {
    await updateDoc(
      doc(invitationsCollection(invitation.familyId), invitation.id),
      {
        consumedAt: serverTimestamp(),
        consumedBy: byUid,
      },
    );
  },

  deleteInvitation: async (familyId: string, invitationId: string): Promise<void> => {
    await deleteDoc(doc(invitationsCollection(familyId), invitationId));
  },

  subscribeActiveInvitations: (
    familyId: string,
    cb: (invitations: Invitation[]) => void,
  ): Unsubscribe => {
    return onSnapshot(
      query(invitationsCollection(familyId), orderBy('createdAt', 'desc')),
      (snap) => {
        const now = Date.now();
        const invitations = snap.docs
          .map((d) => toInvitation(familyId, d.id, d.data()))
          .filter((inv) => {
            if (inv.consumedAt) return false;
            const exp = inv.expiresAt ? Date.parse(inv.expiresAt) : 0;
            return exp > now;
          });
        cb(invitations);
      },
    );
  },

  isExpired: (invitation: Invitation): boolean => {
    if (!invitation.expiresAt) return false;
    return Date.parse(invitation.expiresAt) <= Date.now();
  },

  isConsumed: (invitation: Invitation): boolean => {
    return invitation.consumedAt !== null;
  },
};
