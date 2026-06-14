import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import type { PickupTask, PickupLocation, PickupDirection, PickupStatus } from '../../types/pickup';
import { withAuthorship, withUpdate } from '../../utils/authorship';

const pickupsCollection = (familyId: string) => collection(db, 'families', familyId, 'pickups');

const toIso = (v: any): string =>
  typeof v?.toDate === 'function' ? v.toDate().toISOString() : (v ?? '');

const toLocation = (v: any): PickupLocation | null => {
  if (!v || typeof v !== 'object') return null;
  const loc: PickupLocation = {};
  if (v.name) loc.name = v.name;
  if (v.address) loc.address = v.address;
  if (typeof v.lat === 'number') loc.lat = v.lat;
  if (typeof v.lng === 'number') loc.lng = v.lng;
  if (v.mapLink) loc.mapLink = v.mapLink;
  return Object.keys(loc).length ? loc : null;
};

const toPickup = (familyId: string, id: string, data: any): PickupTask => ({
  id,
  familyId,
  name: data.name,
  date: data.date,
  time: data.time ?? null,
  direction: (data.direction as PickupDirection) ?? 'pickup',
  assigneeMemberId: data.assigneeMemberId,
  subjectMemberId: data.subjectMemberId ?? null,
  subjectText: data.subjectText ?? null,
  labelId: data.labelId ?? null,
  location: toLocation(data.location),
  reminderMinutes: typeof data.reminderMinutes === 'number' ? data.reminderMinutes : null,
  notes: data.notes ?? null,
  status: (data.status as PickupStatus) ?? 'pending',
  createdBy: data.createdBy ?? null,
  updatedBy: data.updatedBy ?? null,
  createdAt: toIso(data.createdAt),
  updatedAt: toIso(data.updatedAt),
});

export interface AddPickupInput {
  name: string;
  date: string;
  time?: string | null;
  direction: PickupDirection;
  assigneeMemberId: string;
  subjectMemberId?: string | null;
  subjectText?: string | null;
  labelId?: string | null;
  location?: PickupLocation | null;
  reminderMinutes?: number | null;
  notes?: string | null;
}

export type UpdatablePickupFields = Partial<AddPickupInput>;

export const pickupService = {
  subscribePickups: (familyId: string, cb: (rows: PickupTask[]) => void): Unsubscribe =>
    onSnapshot(query(pickupsCollection(familyId)), (snap) =>
      cb(snap.docs.map((d) => toPickup(familyId, d.id, d.data()))),
    ),

  addPickup: async (familyId: string, input: AddPickupInput, byUid: string): Promise<string> => {
    const ref = await addDoc(
      pickupsCollection(familyId),
      withAuthorship(
        {
          familyId,
          name: input.name.trim(),
          date: input.date,
          time: input.time ?? null,
          direction: input.direction,
          assigneeMemberId: input.assigneeMemberId,
          subjectMemberId: input.subjectMemberId ?? null,
          subjectText: input.subjectText?.trim() ? input.subjectText.trim() : null,
          labelId: input.labelId ?? null,
          location: input.location ?? null,
          reminderMinutes: input.reminderMinutes ?? null,
          notes: input.notes?.trim() ? input.notes.trim() : null,
          status: 'pending' as PickupStatus,
        },
        byUid,
      ),
    );
    return ref.id;
  },

  updatePickup: async (
    familyId: string,
    pickupId: string,
    data: UpdatablePickupFields,
    byUid: string,
  ): Promise<void> => {
    const patch: Record<string, unknown> = { ...data };
    if (typeof data.name === 'string') patch.name = data.name.trim();
    await updateDoc(doc(pickupsCollection(familyId), pickupId), withUpdate(patch, byUid));
  },

  setStatus: async (familyId: string, pickupId: string, status: PickupStatus, byUid: string): Promise<void> => {
    await updateDoc(doc(pickupsCollection(familyId), pickupId), {
      status,
      updatedBy: byUid,
      updatedAt: serverTimestamp(),
    });
  },

  deletePickup: async (familyId: string, pickupId: string): Promise<void> => {
    await deleteDoc(doc(pickupsCollection(familyId), pickupId));
  },
};
