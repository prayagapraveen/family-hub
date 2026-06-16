import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { HealthEntry, HealthProfile, ShareHealth, MetricType, MetricSource } from '../../types/health';
import { DEFAULT_SHARE_HEALTH } from '../../types/health';
import { withAuthorship, withUpdate } from '../../utils/authorship';

// Private, owner-scoped: users/{uid}/health/{id} and users/{uid}/healthMeta/main.
const healthCollection = (uid: string) => collection(db, 'users', uid, 'health');
const healthMetaDoc = (uid: string) => doc(db, 'users', uid, 'healthMeta', 'main');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toEntry = (id: string, data: any): HealthEntry => ({
  id,
  metricType: data.metricType as MetricType,
  value: typeof data.value === 'number' ? data.value : 0,
  valueSecondary: typeof data.valueSecondary === 'number' ? data.valueSecondary : null,
  unit: data.unit ?? '',
  at: toIso(data.at),
  source: (data.source as MetricSource) ?? 'manual',
  createdBy: data.createdBy ?? null,
  updatedBy: data.updatedBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface HealthMeta {
  profile: HealthProfile;
  share: ShareHealth;
}

const EMPTY_PROFILE: HealthProfile = { height: null, heightUnit: 'cm', age: null, gender: null };

export interface AddHealthEntryInput {
  metricType: MetricType;
  value: number;
  valueSecondary?: number | null;
  unit: string;
  at?: string; // defaults to now
}

export const healthService = {
  subscribeEntries: (uid: string, cb: (rows: HealthEntry[]) => void): Unsubscribe =>
    onSnapshot(healthCollection(uid), (snap) => cb(snap.docs.map((d) => toEntry(d.id, d.data())))),

  subscribeMeta: (uid: string, cb: (meta: HealthMeta) => void): Unsubscribe =>
    onSnapshot(healthMetaDoc(uid), (snap) => {
      const data = snap.data() as any;
      cb({
        profile: { ...EMPTY_PROFILE, ...(data?.profile ?? {}) },
        share: { ...DEFAULT_SHARE_HEALTH, ...(data?.share ?? {}) },
      });
    }),

  addEntry: async (uid: string, input: AddHealthEntryInput): Promise<string> => {
    const ref = await addDoc(
      healthCollection(uid),
      withAuthorship(
        {
          metricType: input.metricType,
          value: input.value,
          valueSecondary: input.valueSecondary ?? null,
          unit: input.unit,
          at: input.at ?? new Date().toISOString(),
          source: 'manual' as MetricSource,
        },
        uid,
      ),
    );
    return ref.id;
  },

  updateEntry: async (uid: string, entryId: string, data: Partial<AddHealthEntryInput>): Promise<void> => {
    await updateDoc(doc(healthCollection(uid), entryId), withUpdate({ ...data }, uid));
  },

  deleteEntry: async (uid: string, entryId: string): Promise<void> => {
    await deleteDoc(doc(healthCollection(uid), entryId));
  },

  setProfile: async (uid: string, profile: Partial<HealthProfile>): Promise<void> => {
    await setDoc(healthMetaDoc(uid), { profile }, { merge: true });
  },

  setShare: async (uid: string, share: Partial<ShareHealth>): Promise<void> => {
    await setDoc(healthMetaDoc(uid), { share }, { merge: true });
  },
};
