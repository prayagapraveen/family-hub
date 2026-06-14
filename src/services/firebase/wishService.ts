import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Wish, WishCategory, MealType, WishPriority, WishStatus } from '../../types/wish';
import { withAuthorship, withUpdate } from '../../utils/authorship';

const wishesCollection = (familyId: string) => collection(db, 'families', familyId, 'wishes');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toWish = (familyId: string, id: string, data: any): Wish => ({
  id,
  familyId,
  memberId: data.memberId,
  category: (data.category as WishCategory) ?? 'general',
  mealType: (data.mealType as MealType) ?? null,
  wish: data.wish,
  priority: (data.priority as WishPriority) ?? null,
  dateNeeded: data.dateNeeded ?? null,
  status: (data.status as WishStatus) ?? 'new',
  notes: data.notes ?? null,
  link: data.link ?? null,
  votes: data.votes && typeof data.votes === 'object' ? data.votes : {},
  createdBy: data.createdBy ?? null,
  updatedBy: data.updatedBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface AddWishInput {
  memberId: string;
  category: WishCategory;
  mealType?: MealType | null;
  wish: string;
  priority?: WishPriority | null;
  dateNeeded?: string | null;
  notes?: string | null;
  link?: string | null;
}

export type UpdatableWishFields = Partial<AddWishInput>;

export const wishService = {
  subscribeWishes: (familyId: string, cb: (rows: Wish[]) => void): Unsubscribe =>
    onSnapshot(query(wishesCollection(familyId)), (snap) =>
      cb(snap.docs.map((d) => toWish(familyId, d.id, d.data()))),
    ),

  addWish: async (familyId: string, input: AddWishInput, byUid: string): Promise<string> => {
    const ref = await addDoc(
      wishesCollection(familyId),
      withAuthorship(
        {
          familyId,
          memberId: input.memberId,
          category: input.category,
          mealType: input.category === 'meals' ? input.mealType ?? null : null,
          wish: input.wish.trim(),
          priority: input.priority ?? null,
          dateNeeded: input.dateNeeded ?? null,
          notes: input.notes?.trim() ? input.notes.trim() : null,
          link: input.link?.trim() ? input.link.trim() : null,
          status: 'new' as WishStatus,
          votes: {},
        },
        byUid,
      ),
    );
    return ref.id;
  },

  updateWish: async (familyId: string, wishId: string, data: UpdatableWishFields, byUid: string): Promise<void> => {
    const patch: Record<string, unknown> = { ...data };
    if (typeof data.wish === 'string') patch.wish = data.wish.trim();
    if (data.category && data.category !== 'meals') patch.mealType = null;
    await updateDoc(doc(wishesCollection(familyId), wishId), withUpdate(patch, byUid));
  },

  setStatus: async (familyId: string, wishId: string, status: WishStatus, byUid: string): Promise<void> => {
    await updateDoc(doc(wishesCollection(familyId), wishId), {
      status,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  setVotes: async (familyId: string, wishId: string, votes: Record<string, true>): Promise<void> => {
    await updateDoc(doc(wishesCollection(familyId), wishId), { votes });
  },

  deleteWish: async (familyId: string, wishId: string): Promise<void> => {
    await deleteDoc(doc(wishesCollection(familyId), wishId));
  },
};
