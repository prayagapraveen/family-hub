import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Shop } from '../../types/shopping';
import { DEFAULT_SHOPS } from '../../types/shopping';

const shopsCollection = (familyId: string) => collection(db, 'families', familyId, 'shops');
const itemsCollection = (familyId: string) => collection(db, 'families', familyId, 'shoppingItems');

const toShop = (familyId: string, id: string, data: any): Shop => ({
  id,
  familyId,
  name: data.name,
  order: typeof data.order === 'number' ? data.order : 0,
  createdBy: data.createdBy ?? '',
  createdAt:
    typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
  updatedAt:
    typeof data.updatedAt?.toDate === 'function' ? data.updatedAt.toDate().toISOString() : (data.updatedAt ?? ''),
});

export const shopsService = {
  getShops: async (familyId: string): Promise<Shop[]> => {
    const snap = await getDocs(query(shopsCollection(familyId), orderBy('order', 'asc')));
    return snap.docs.map((d) => toShop(familyId, d.id, d.data()));
  },

  subscribeShops: (familyId: string, cb: (shops: Shop[]) => void): Unsubscribe =>
    onSnapshot(query(shopsCollection(familyId), orderBy('order', 'asc')), (snap) => {
      cb(snap.docs.map((d) => toShop(familyId, d.id, d.data())));
    }),

  /**
   * Seeds the default shop labels only when the family has none yet.
   * Idempotent: a no-op once any shop exists (including after the family
   * has deleted some), so two simultaneous opens cannot double-seed badly.
   */
  seedDefaultsIfEmpty: async (familyId: string, byUid: string): Promise<boolean> => {
    const existing = await getDocs(shopsCollection(familyId));
    if (!existing.empty) return false;
    const batch = writeBatch(db);
    DEFAULT_SHOPS.forEach((name, idx) => {
      const ref = doc(shopsCollection(familyId));
      batch.set(ref, {
        name,
        order: idx,
        createdBy: byUid,
        updatedBy: byUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return true;
  },

  addShop: async (familyId: string, name: string, byUid: string): Promise<string> => {
    const existing = await shopsService.getShops(familyId);
    const nextOrder = existing.length === 0 ? 0 : Math.max(...existing.map((s) => s.order)) + 1;
    const ref = await addDoc(shopsCollection(familyId), {
      name: name.trim(),
      order: nextOrder,
      createdBy: byUid,
      updatedBy: byUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  },

  renameShop: async (familyId: string, shopId: string, name: string, byUid: string): Promise<void> => {
    await updateDoc(doc(shopsCollection(familyId), shopId), {
      name: name.trim(),
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  /**
   * Deletes a shop and clears `shopId` on any items tagged to it so those
   * items survive as untagged rather than vanishing with the shop.
   */
  removeShop: async (familyId: string, shopId: string, byUid: string): Promise<void> => {
    const tagged = await getDocs(query(itemsCollection(familyId), where('shopId', '==', shopId)));
    const batch = writeBatch(db);
    tagged.docs.forEach((d) => {
      batch.update(d.ref, { shopId: null, updatedBy: byUid, updatedAt: serverTimestamp() });
    });
    batch.delete(doc(shopsCollection(familyId), shopId));
    await batch.commit();
  },
};
