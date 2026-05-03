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

const usageCollection = (uid: string) => collection(db, 'users', uid, 'titleUsage');

export const titleUsageService = {
  /**
   * Increment use count for a title. Returns the post-increment usage record so
   * callers can decide whether to auto-promote.
   */
  recordTitleUse: async (uid: string, originalTitle: string): Promise<TitleUsage | null> => {
    const trimmed = originalTitle.trim();
    if (!trimmed) return null;
    const id = titleIdFor(trimmed);
    const ref = doc(usageCollection(uid), id);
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

  markSuppressed: async (uid: string, normalizedId: string): Promise<void> => {
    await updateDoc(doc(usageCollection(uid), normalizedId), { suppressed: true });
  },

  isSuppressed: async (uid: string, originalTitle: string): Promise<boolean> => {
    const id = titleIdFor(originalTitle);
    const snap = await getDoc(doc(usageCollection(uid), id));
    if (!snap.exists()) return false;
    return Boolean((snap.data() as { suppressed?: boolean }).suppressed);
  },
};

export { normalizeTitle, titleIdFor } from '../../utils/defaultEmojis';

export type { Unsubscribe };
