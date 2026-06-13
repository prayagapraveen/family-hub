import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Chore, ChoreCompletion } from '../../types/chore';
import { weekKey, monthKey } from '../../utils/spendingInsights';

const completionsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'choreCompletions');

// Cap the live feed; a household won't approach this, and it bounds reads.
const FEED_LIMIT = 1000;

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toCompletion = (familyId: string, id: string, data: any): ChoreCompletion => ({
  id,
  familyId,
  choreId: data.choreId,
  choreName: data.choreName,
  category: data.category,
  taskType: data.taskType,
  points: typeof data.points === 'number' ? data.points : 0,
  memberId: data.memberId,
  completedBy: data.completedBy ?? null,
  completedAt: toIso(data.completedAt),
  weekKey: data.weekKey,
  monthKey: data.monthKey,
});

export const choreCompletionService = {
  /** Subscribe to the family's most recent completions (newest first). */
  subscribeCompletions: (familyId: string, cb: (rows: ChoreCompletion[]) => void): Unsubscribe =>
    onSnapshot(
      query(completionsCollection(familyId), orderBy('completedAt', 'desc'), limit(FEED_LIMIT)),
      (snap) => cb(snap.docs.map((d) => toCompletion(familyId, d.id, d.data()))),
    ),

  /** Log a completion. `memberId` is the doer (earns points); `byUid` is the logger. */
  logCompletion: async (
    familyId: string,
    chore: Pick<Chore, 'id' | 'name' | 'category' | 'taskType' | 'points'>,
    memberId: string,
    byUid: string,
    nowIso: string,
  ): Promise<string> => {
    const ref = await addDoc(completionsCollection(familyId), {
      familyId,
      choreId: chore.id,
      choreName: chore.name,
      category: chore.category,
      taskType: chore.taskType,
      points: chore.points,
      memberId,
      completedBy: byUid,
      completedAt: serverTimestamp(),
      weekKey: weekKey(nowIso),
      monthKey: monthKey(nowIso),
    });
    return ref.id;
  },
};
