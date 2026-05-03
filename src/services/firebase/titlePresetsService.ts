import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import { TitlePreset, TitlePresetSource } from '../../types/titlePreset';
import { DEFAULT_TITLE_PRESETS, AUTO_PROMOTE_THRESHOLD } from '../../utils/constants';
import { normalizeTitle } from '../../utils/defaultEmojis';
import { titleUsageService } from './titleUsageService';

const presetsCollection = (uid: string) => collection(db, 'users', uid, 'titlePresets');

export const titlePresetsService = {
  getPresets: async (uid: string): Promise<TitlePreset[]> => {
    const snap = await getDocs(query(presetsCollection(uid), orderBy('position', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as TitlePreset));
  },

  addPreset: async (
    uid: string,
    preset: { name: string; defaultLabelId?: string; source?: TitlePresetSource },
  ): Promise<string> => {
    const existing = await titlePresetsService.getPresets(uid);
    const nextPosition = existing.length === 0 ? 0 : Math.max(...existing.map((p) => p.position)) + 1;
    const docRef = await addDoc(presetsCollection(uid), {
      name: preset.name,
      defaultLabelId: preset.defaultLabelId,
      position: nextPosition,
      source: preset.source ?? 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  updatePreset: async (
    uid: string,
    presetId: string,
    data: Partial<Omit<TitlePreset, 'id' | 'createdAt' | 'updatedAt'>>,
  ): Promise<void> => {
    await updateDoc(doc(presetsCollection(uid), presetId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  deletePreset: async (uid: string, presetId: string): Promise<void> => {
    await deleteDoc(doc(presetsCollection(uid), presetId));
  },

  onPresetsChanged: (uid: string, callback: (presets: TitlePreset[]) => void): Unsubscribe => {
    return onSnapshot(query(presetsCollection(uid), orderBy('position', 'asc')), (snap) => {
      const presets = snap.docs.map((d) => ({ id: d.id, ...d.data() } as TitlePreset));
      callback(presets);
    });
  },

  /**
   * Seeds default presets only when the user's collection is empty.
   * Idempotent: re-runs no-op once any preset exists, including ones the user has deleted.
   */
  seedDefaultsIfEmpty: async (uid: string): Promise<boolean> => {
    const existing = await titlePresetsService.getPresets(uid);
    if (existing.length > 0) return false;
    const batch = writeBatch(db);
    DEFAULT_TITLE_PRESETS.forEach((name, idx) => {
      const ref = doc(presetsCollection(uid));
      batch.set(ref, {
        name,
        position: idx,
        source: 'default' as TitlePresetSource,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return true;
  },

  /**
   * Inspects the latest usage count for a title and creates an `auto` preset
   * exactly once when the count crosses AUTO_PROMOTE_THRESHOLD. Skips if a
   * preset with the same normalized name already exists or if usage is suppressed.
   */
  autoPromoteIfThresholdReached: async (
    uid: string,
    originalTitle: string,
    useCount: number,
    suppressed?: boolean,
  ): Promise<TitlePreset | null> => {
    if (useCount !== AUTO_PROMOTE_THRESHOLD) return null;
    if (suppressed) return null;

    const normalized = normalizeTitle(originalTitle);
    const existing = await titlePresetsService.getPresets(uid);
    const dup = existing.find((p) => normalizeTitle(p.name) === normalized);
    if (dup) return null;

    const id = await titlePresetsService.addPreset(uid, {
      name: originalTitle.trim(),
      source: 'auto',
    });
    return {
      id,
      name: originalTitle.trim(),
      position: existing.length === 0 ? 0 : Math.max(...existing.map((p) => p.position)) + 1,
      source: 'auto',
      createdAt: '',
      updatedAt: '',
    };
  },
};

export { titleUsageService };
