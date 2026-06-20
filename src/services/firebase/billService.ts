import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  updateDoc,
  getDocs,
  writeBatch,
  onSnapshot,
  query,
  orderBy,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Bill, BillItem } from '../../types/bill';
import type { QuantityUnit } from '../../types/shopping';
import { withAuthorship, withUpdate } from '../../utils/authorship';
import { normalizeTitle } from '../../utils/defaultEmojis';

const billsCollection = (familyId: string) => collection(db, 'families', familyId, 'bills');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toBill = (familyId: string, id: string, data: any): Bill => ({
  id,
  familyId,
  shopId: data.shopId ?? null,
  storeName: data.storeName ?? '',
  purchasedAt: data.purchasedAt ?? '',
  total: typeof data.total === 'number' ? data.total : 0,
  currency: data.currency ?? '',
  items: Array.isArray(data.items) ? (data.items as BillItem[]) : [],
  addedBy: data.addedBy ?? data.createdBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface AddBillInput {
  shopId: string | null;
  storeName: string;
  purchasedAt: string;
  total: number;
  currency: string;
  items: { name: string; quantity: number | null; unit: QuantityUnit | null; price: number | null }[];
}

export const billService = {
  // Single-field orderBy → Firestore's automatic index covers it (no composite index).
  subscribeBills: (familyId: string, cb: (bills: Bill[]) => void): Unsubscribe =>
    onSnapshot(query(billsCollection(familyId), orderBy('purchasedAt', 'desc')), (snap) => {
      cb(snap.docs.map((d) => toBill(familyId, d.id, d.data())));
    }),

  addBill: async (familyId: string, input: AddBillInput, byUid: string): Promise<string> => {
    const items: BillItem[] = input.items.map((it) => ({
      name: it.name.trim(),
      normalizedName: normalizeTitle(it.name),
      quantity: it.quantity ?? null,
      unit: it.unit ?? null,
      price: it.price ?? null,
    }));
    const ref = await addDoc(
      billsCollection(familyId),
      withAuthorship(
        {
          familyId,
          shopId: input.shopId ?? null,
          storeName: input.storeName.trim(),
          purchasedAt: input.purchasedAt,
          total: input.total,
          currency: input.currency,
          items,
          addedBy: byUid,
        },
        byUid,
      ),
    );
    return ref.id;
  },

  // Replace the full items array (used to persist a per-item tier override).
  // Firestore embeds items in the bill doc, so we write the whole array.
  updateBillItems: async (familyId: string, billId: string, items: BillItem[], byUid: string): Promise<void> => {
    await updateDoc(doc(billsCollection(familyId), billId), withUpdate({ items }, byUid));
  },

  deleteBill: async (familyId: string, billId: string): Promise<void> => {
    await deleteDoc(doc(billsCollection(familyId), billId));
  },

  deleteAllBills: async (familyId: string): Promise<void> => {
    const snap = await getDocs(billsCollection(familyId));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  },
};
