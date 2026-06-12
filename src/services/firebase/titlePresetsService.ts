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

const presetsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'titlePresets');

export const titlePresetsService = {
  getPresets: async (familyId: string): Promise<TitlePreset[]> => {
    const snap = await getDocs(query(presetsCollection(familyId), orderBy('position', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as TitlePreset));
  },

  addPreset: async (
    familyId: string,
    preset: { name: string; defaultLabelId?: string; source?: TitlePresetSource },
    byUid: string,
  ): Promise<string> => {
    const existing = await titlePresetsService.getPresets(familyId);
    const nextPosition = existing.length === 0 ? 0 : Math.max(...existing.map((p) => p.position)) + 1;
    const docRef = await addDoc(presetsCollection(familyId), {
      name: preset.name,
      defaultLabelId: preset.defaultLabelId,
      position: nextPosition,
      source: preset.source ?? 'user',
      createdBy: byUid,
      updatedBy: byUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  updatePreset: async (
    familyId: string,
    presetId: string,
    data: Partial<Omit<TitlePreset, 'id' | 'createdAt' | 'updatedAt'>>,
    byUid: string,
  ): Promise<void> => {
    await updateDoc(doc(presetsCollection(familyId), presetId), {
      ...data,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  deletePreset: async (familyId: string, presetId: string): Promise<void> => {
    await deleteDoc(doc(presetsCollection(familyId), presetId));
  },

  onPresetsChanged: (familyId: string, callback: (presets: TitlePreset[]) => void): Unsubscribe => {
    return onSnapshot(query(presetsCollection(familyId), orderBy('position', 'asc')), (snap) => {
      const presets = snap.docs.map((d) => ({ id: d.id, ...d.data() } as TitlePreset));
      callback(presets);
    });
  },

  /**
   * Seeds default presets only when the family's collection is empty.
   * Idempotent: re-runs no-op once any preset exists, including ones the family has deleted.
   */
  seedDefaultsIfEmpty: async (familyId: string, byUid: string): Promise<boolean> => {
    const existing = await titlePresetsService.getPresets(familyId);
    if (existing.length > 0) return false;
    const batch = writeBatch(db);
    DEFAULT_TITLE_PRESETS.forEach((name, idx) => {
      const ref = doc(presetsCollection(familyId));
      batch.set(ref, {
        name,
        position: idx,
        source: 'default' as TitlePresetSource,
        createdBy: byUid,
        updatedBy: byUid,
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
    familyId: string,
    originalTitle: string,
    useCount: number,
    suppressed: boolean | undefined,
    byUid: string,
  ): Promise<TitlePreset | null> => {
    if (useCount !== AUTO_PROMOTE_THRESHOLD) return null;
    if (suppressed) return null;

    const normalized = normalizeTitle(originalTitle);
    const existing = await titlePresetsService.getPresets(familyId);
    const dup = existing.find((p) => normalizeTitle(p.name) === normalized);
    if (dup) return null;

    const id = await titlePresetsService.addPreset(
      familyId,
      { name: originalTitle.trim(), source: 'auto' },
      byUid,
    );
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
