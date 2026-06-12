import {
  collection,
  doc,
  addDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { ShoppingPreset, ShoppingPresetSource } from '../../types/shopping';
import { normalizeTitle } from '../../utils/defaultEmojis';
import { shouldAutoPromote } from '../../utils/shopping';
import { shoppingUsageService } from './shoppingUsageService';

const presetsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'shoppingPresets');

const toPreset = (id: string, data: any): ShoppingPreset => ({
  id,
  name: data.name,
  position: typeof data.position === 'number' ? data.position : 0,
  source: (data.source as ShoppingPresetSource) ?? 'manual',
  createdAt:
    typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString() : (data.createdAt ?? ''),
  updatedAt:
    typeof data.updatedAt?.toDate === 'function' ? data.updatedAt.toDate().toISOString() : (data.updatedAt ?? ''),
});

export const shoppingPresetsService = {
  getPresets: async (familyId: string): Promise<ShoppingPreset[]> => {
    const snap = await getDocs(query(presetsCollection(familyId), orderBy('position', 'asc')));
    return snap.docs.map((d) => toPreset(d.id, d.data()));
  },

  subscribePresets: (familyId: string, cb: (presets: ShoppingPreset[]) => void): Unsubscribe =>
    onSnapshot(query(presetsCollection(familyId), orderBy('position', 'asc')), (snap) => {
      cb(snap.docs.map((d) => toPreset(d.id, d.data())));
    }),

  addPreset: async (
    familyId: string,
    name: string,
    source: ShoppingPresetSource,
    byUid: string,
  ): Promise<string> => {
    const existing = await shoppingPresetsService.getPresets(familyId);
    const nextPosition = existing.length === 0 ? 0 : Math.max(...existing.map((p) => p.position)) + 1;
    const ref = await addDoc(presetsCollection(familyId), {
      name: name.trim(),
      position: nextPosition,
      source,
      createdBy: byUid,
      updatedBy: byUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  },

  deletePreset: async (familyId: string, preset: ShoppingPreset): Promise<void> => {
    await deleteDoc(doc(presetsCollection(familyId), preset.id));
    // Suppress re-promotion of an auto preset the family deliberately removed.
    if (preset.source === 'auto') {
      try {
        await shoppingUsageService.markSuppressed(familyId, normalizeTitle(preset.name));
      } catch {
        // usage doc may not exist; ignore
      }
    }
  },

  /**
   * Creates an `auto` preset exactly once when usage crosses the threshold.
   * Skips when suppressed or when a preset with the same normalized name exists.
   */
  autoPromoteIfThresholdReached: async (
    familyId: string,
    originalTitle: string,
    useCount: number,
    suppressed: boolean | undefined,
    byUid: string,
  ): Promise<boolean> => {
    const normalized = normalizeTitle(originalTitle);
    const existing = await shoppingPresetsService.getPresets(familyId);
    const hasDuplicate = existing.some((p) => normalizeTitle(p.name) === normalized);
    if (!shouldAutoPromote(useCount, suppressed, hasDuplicate)) return false;
    await shoppingPresetsService.addPreset(familyId, originalTitle.trim(), 'auto', byUid);
    return true;
  },
};
