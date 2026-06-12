import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  increment,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import { TitleUsage } from '../../types/titlePreset';
import { normalizeTitle, titleIdFor } from '../../utils/defaultEmojis';

const usageCollection = (familyId: string) => collection(db, 'families', familyId, 'titleUsage');

export const titleUsageService = {
  /**
   * Increment use count for a title. Returns the post-increment usage record so
   * callers can decide whether to auto-promote.
   */
  recordTitleUse: async (familyId: string, originalTitle: string): Promise<TitleUsage | null> => {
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
    const data = snap.data() as Partial<TitleUsage>;
    return {
      id,
      original: data.original ?? trimmed,
      useCount: typeof data.useCount === 'number' ? data.useCount : 0,
      lastUsedAt: '',
      suppressed: data.suppressed,
    };
  },

  markSuppressed: async (familyId: string, normalizedId: string): Promise<void> => {
    await updateDoc(doc(usageCollection(familyId), normalizedId), { suppressed: true });
  },

  isSuppressed: async (familyId: string, originalTitle: string): Promise<boolean> => {
    const id = titleIdFor(originalTitle);
    const snap = await getDoc(doc(usageCollection(familyId), id));
    if (!snap.exists()) return false;
    return Boolean((snap.data() as { suppressed?: boolean }).suppressed);
  },
};

export { normalizeTitle, titleIdFor } from '../../utils/defaultEmojis';

export type { Unsubscribe };
