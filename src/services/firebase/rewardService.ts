import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { Reward, RewardRedemption } from '../../types/chore';
import { withAuthorship } from '../../utils/authorship';

const rewardsCollection = (familyId: string) => collection(db, 'families', familyId, 'rewards');
const redemptionsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'rewardRedemptions');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toReward = (familyId: string, id: string, data: any): Reward => ({
  id,
  familyId,
  name: data.name,
  cost: typeof data.cost === 'number' ? data.cost : 0,
  active: data.active !== false,
  createdBy: data.createdBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

const toRedemption = (familyId: string, id: string, data: any): RewardRedemption => ({
  id,
  familyId,
  rewardId: data.rewardId,
  rewardName: data.rewardName,
  memberId: data.memberId,
  cost: typeof data.cost === 'number' ? data.cost : 0,
  redeemedBy: data.redeemedBy ?? null,
  redeemedAt: toIso(data.redeemedAt),
});

export const rewardService = {
  subscribeRewards: (familyId: string, cb: (rows: Reward[]) => void): Unsubscribe =>
    onSnapshot(query(rewardsCollection(familyId), where('active', '==', true)), (snap) =>
      cb(snap.docs.map((d) => toReward(familyId, d.id, d.data()))),
    ),

  subscribeRedemptions: (familyId: string, cb: (rows: RewardRedemption[]) => void): Unsubscribe =>
    onSnapshot(
      query(redemptionsCollection(familyId), orderBy('redeemedAt', 'desc'), limit(1000)),
      (snap) => cb(snap.docs.map((d) => toRedemption(familyId, d.id, d.data()))),
    ),

  addReward: async (familyId: string, name: string, cost: number, byUid: string): Promise<string> => {
    const ref = await addDoc(
      rewardsCollection(familyId),
      withAuthorship({ familyId, name: name.trim(), cost, active: true }, byUid),
    );
    return ref.id;
  },

  removeReward: async (familyId: string, rewardId: string, byUid: string): Promise<void> => {
    await updateDoc(doc(rewardsCollection(familyId), rewardId), {
      active: false,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  redeem: async (
    familyId: string,
    reward: Pick<Reward, 'id' | 'name' | 'cost'>,
    memberId: string,
    byUid: string,
  ): Promise<string> => {
    const ref = await addDoc(redemptionsCollection(familyId), {
      familyId,
      rewardId: reward.id,
      rewardName: reward.name,
      cost: reward.cost,
      memberId,
      redeemedBy: byUid,
      redeemedAt: serverTimestamp(),
    });
    return ref.id;
  },
};
