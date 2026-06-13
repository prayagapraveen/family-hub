import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Chore, ChoreScoring, ChoreCategory, ChoreTaskType } from '../../types/chore';
import { calcPoints } from '../../utils/chorePoints';
import { withAuthorship, withUpdate } from '../../utils/authorship';

const choresCollection = (familyId: string) => collection(db, 'families', familyId, 'chores');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toChore = (familyId: string, id: string, data: any): Chore => ({
  id,
  familyId,
  name: data.name,
  category: data.category as ChoreCategory,
  taskType: data.taskType as ChoreTaskType,
  effort: data.effort,
  painLevel: data.painLevel,
  frequency: data.frequency,
  points: typeof data.points === 'number' ? data.points : calcPoints(data),
  assigneeMemberId: data.assigneeMemberId ?? null,
  active: data.active !== false,
  createdBy: data.createdBy ?? null,
  updatedBy: data.updatedBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface AddChoreInput extends ChoreScoring {
  name: string;
  category: ChoreCategory;
  taskType: ChoreTaskType;
  assigneeMemberId?: string | null;
}

export type UpdatableChoreFields = Partial<AddChoreInput>;

export const choreService = {
  subscribeChores: (familyId: string, cb: (chores: Chore[]) => void): Unsubscribe =>
    onSnapshot(query(choresCollection(familyId), where('active', '==', true)), (snap) => {
      cb(snap.docs.map((d) => toChore(familyId, d.id, d.data())));
    }),

  addChore: async (familyId: string, input: AddChoreInput, byUid: string): Promise<string> => {
    const ref = await addDoc(
      choresCollection(familyId),
      withAuthorship(
        {
          familyId,
          name: input.name.trim(),
          category: input.category,
          taskType: input.taskType,
          effort: input.effort,
          painLevel: input.painLevel,
          frequency: input.frequency,
          points: calcPoints(input), // auto-only; never client-overridable
          assigneeMemberId: input.assigneeMemberId ?? null,
          active: true,
        },
        byUid,
      ),
    );
    return ref.id;
  },

  updateChore: async (
    familyId: string,
    choreId: string,
    data: UpdatableChoreFields,
    byUid: string,
  ): Promise<void> => {
    const patch: Record<string, unknown> = { ...data };
    // Recompute points when the full scoring is provided (edit form sends all three).
    if (data.effort && data.painLevel && data.frequency) {
      patch.points = calcPoints({ effort: data.effort, painLevel: data.painLevel, frequency: data.frequency });
    }
    if (typeof data.name === 'string') patch.name = data.name.trim();
    await updateDoc(doc(choresCollection(familyId), choreId), withUpdate(patch, byUid));
  },

  archiveChore: async (familyId: string, choreId: string, byUid: string): Promise<void> => {
    await updateDoc(doc(choresCollection(familyId), choreId), withUpdate({ active: false }, byUid));
  },
};
