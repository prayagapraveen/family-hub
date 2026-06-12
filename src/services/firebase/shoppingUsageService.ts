import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db } from './app';
import type { ShoppingUsage } from '../../types/shopping';
import { titleIdFor } from '../../utils/defaultEmojis';

const usageCollection = (familyId: string) => collection(db, 'families', familyId, 'shoppingUsage');

export const shoppingUsageService = {
  /**
   * Increment the use count for an item title. Returns the post-increment record
   * so callers can decide whether to auto-promote. Ids are case/whitespace
   * insensitive (shared `titleIdFor` normalizer).
   */
  recordItemUse: async (familyId: string, originalTitle: string): Promise<ShoppingUsage | null> => {
    const trimmed = originalTitle.trim();
    if (!trimmed) return null;
    const id = titleIdFor(trimmed);
    const ref = doc(usageCollection(familyId), id);
    await setDoc(
      ref,
      {
        original: trimmed,
        useCount: increment(1),
        lastUsedAt: serverTimestamp(),
      },
      { merge: true },
    );
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<ShoppingUsage>;
    return {
      id,
      original: data.original ?? trimmed,
      useCount: typeof data.useCount === 'number' ? data.useCount : 0,
      suppressed: data.suppressed,
    };
  },

  markSuppressed: async (familyId: string, normalizedId: string): Promise<void> => {
    await updateDoc(doc(usageCollection(familyId), normalizedId), { suppressed: true });
  },
};
