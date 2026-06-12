import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { ShoppingItem, QuantityUnit } from '../../types/shopping';
import { withAuthorship, withUpdate } from '../../utils/authorship';

const ARCHIVE_AFTER_DAYS = 14;

const itemsCollection = (familyId: string) => collection(db, 'families', familyId, 'shoppingItems');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toItem = (familyId: string, id: string, data: any): ShoppingItem => ({
  id,
  familyId,
  title: data.title,
  quantity: typeof data.quantity === 'number' ? data.quantity : null,
  unit: (data.unit as QuantityUnit) ?? null,
  shopId: data.shopId ?? null,
  neededBy: data.neededBy ?? null,
  notes: data.notes ?? null,
  addedBy: data.addedBy ?? data.createdBy ?? null,
  purchased: Boolean(data.purchased),
  purchasedAt: data.purchasedAt ? toIso(data.purchasedAt) : null,
  purchasedBy: data.purchasedBy ?? null,
  archivedAt: data.archivedAt ? toIso(data.archivedAt) : null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface AddShoppingItemInput {
  title: string;
  quantity?: number | null;
  unit?: QuantityUnit | null;
  shopId?: string | null;
  neededBy?: string | null;
  notes?: string | null;
}

export type UpdatableItemFields = Partial<
  Pick<ShoppingItem, 'title' | 'quantity' | 'unit' | 'shopId' | 'neededBy' | 'notes'>
>;

export const shoppingService = {
  /** Subscribe to all unarchived items for the family. Sorting/filtering is done in selectors. */
  subscribeItems: (familyId: string, cb: (items: ShoppingItem[]) => void): Unsubscribe =>
    onSnapshot(query(itemsCollection(familyId), where('archivedAt', '==', null)), (snap) => {
      cb(snap.docs.map((d) => toItem(familyId, d.id, d.data())));
    }),

  addItem: async (familyId: string, input: AddShoppingItemInput, byUid: string): Promise<string> => {
    const ref = await addDoc(
      itemsCollection(familyId),
      withAuthorship(
        {
          familyId,
          title: input.title.trim(),
          quantity: input.quantity ?? null,
          unit: input.unit ?? null,
          shopId: input.shopId ?? null,
          neededBy: input.neededBy ?? null,
          notes: input.notes?.trim() ? input.notes.trim() : null,
          addedBy: byUid,
          purchased: false,
          purchasedAt: null,
          purchasedBy: null,
          archivedAt: null,
        },
        byUid,
      ),
    );
    return ref.id;
  },

  updateItem: async (
    familyId: string,
    itemId: string,
    data: UpdatableItemFields,
    byUid: string,
  ): Promise<void> => {
    await updateDoc(doc(itemsCollection(familyId), itemId), withUpdate(data, byUid));
  },

  deleteItem: async (familyId: string, itemId: string): Promise<void> => {
    await deleteDoc(doc(itemsCollection(familyId), itemId));
  },

  setPurchased: async (
    familyId: string,
    itemId: string,
    purchased: boolean,
    byUid: string,
  ): Promise<void> => {
    await updateDoc(doc(itemsCollection(familyId), itemId), {
      purchased,
      purchasedAt: purchased ? serverTimestamp() : null,
      purchasedBy: purchased ? byUid : null,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  /**
   * Lazy client-side archive: marks purchased items whose purchasedAt is older
   * than ARCHIVE_AFTER_DAYS so the active list stays short. Runs on tab open;
   * a server-side sweep can replace this later without a data change.
   */
  sweepArchive: async (familyId: string): Promise<number> => {
    const cutoff = Date.now() - ARCHIVE_AFTER_DAYS * 24 * 60 * 60 * 1000;
    const purchased = await getDocs(query(itemsCollection(familyId), where('purchased', '==', true)));
    const batch = writeBatch(db);
    let count = 0;
    purchased.docs.forEach((d) => {
      const data = d.data();
      if (data.archivedAt) return;
      const at = typeof data.purchasedAt?.toDate === 'function' ? data.purchasedAt.toDate().getTime() : NaN;
      if (!Number.isNaN(at) && at < cutoff) {
        batch.update(d.ref, { archivedAt: serverTimestamp() });
        count += 1;
      }
    });
    if (count > 0) await batch.commit();
    return count;
  },
};
