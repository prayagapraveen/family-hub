import { collection, doc, setDoc, onSnapshot, serverTimestamp, Unsubscribe } from 'firebase/firestore';
import { db } from './app';
import type { StepEntry, MetricSource } from '../../types/health';
import { stepDocId } from '../../utils/healthStats';

// Family-shared steps: families/{familyId}/steps/{memberId}_{date}. One per
// member per day (upsert), readable by all family members for comparison.
const stepsCollection = (familyId: string) => collection(db, 'families', familyId, 'steps');

const toStep = (id: string, data: any): StepEntry => ({
  id,
  memberId: data.memberId,
  date: data.date,
  count: typeof data.count === 'number' ? data.count : 0,
  source: (data.source as MetricSource) ?? 'manual',
});

export const stepsService = {
  subscribeSteps: (familyId: string, cb: (rows: StepEntry[]) => void): Unsubscribe =>
    onSnapshot(stepsCollection(familyId), (snap) => cb(snap.docs.map((d) => toStep(d.id, d.data())))),

  /** Set/replace a member's step count for a day. */
  upsert: async (familyId: string, memberId: string, date: string, count: number, byUid: string): Promise<void> => {
    const id = stepDocId(memberId, date);
    await setDoc(
      doc(stepsCollection(familyId), id),
      { memberId, date, count, source: 'manual' as MetricSource, updatedBy: byUid, updatedAt: serverTimestamp() },
      { merge: true },
    );
  },
};
