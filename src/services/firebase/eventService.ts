import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './app';
import { withAuthorship, withUpdate } from '../../utils/authorship';

interface EventData {
  id: string;
  familyId: string;
  familyMemberId: string;
  attendeeNameSnapshot?: string;
  title: string;
  location?: string;
  startTime: string;
  endTime: string;
  notes?: string;
  recurrence: { type: string; interval: number; endDate?: string };
  labelId?: string;
  status: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: any;
  updatedAt: any;
}

const eventsCollection = (familyId: string) =>
  collection(db, 'families', familyId, 'events');

export const eventService = {
  createEvent: async (
    familyId: string,
    event: Omit<EventData, 'id' | 'familyId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>,
    byUid: string,
  ): Promise<string> => {
    const docRef = await addDoc(eventsCollection(familyId), withAuthorship({ ...event, familyId }, byUid));
    return docRef.id;
  },

  getEvent: async (familyId: string, eventId: string): Promise<EventData | null> => {
    const snap = await getDoc(doc(eventsCollection(familyId), eventId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as EventData;
  },

  updateEvent: async (
    familyId: string,
    eventId: string,
    data: Partial<EventData>,
    byUid: string,
  ): Promise<void> => {
    await updateDoc(doc(eventsCollection(familyId), eventId), withUpdate(data, byUid));
  },

  deleteEvent: async (familyId: string, eventId: string, byUid: string): Promise<void> => {
    await updateDoc(
      doc(eventsCollection(familyId), eventId),
      withUpdate({ status: 'cancelled' }, byUid),
    );
  },

  getEventsForDateRange: async (
    familyId: string,
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    const q = query(
      eventsCollection(familyId),
      where('startTime', '>=', startDate),
      where('startTime', '<=', endDate),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as EventData))
      .filter((e) => e.status !== 'cancelled');
  },

  getFamilyEventsForDateRange: async (
    familyId: string,
    memberIds: string[],
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const q = query(
      eventsCollection(familyId),
      where('familyMemberId', 'in', memberIds),
      where('startTime', '>=', startDate),
      where('startTime', '<=', endDate),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as EventData))
      .filter((e) => e.status !== 'cancelled');
  },

  getConflictWindowEvents: async (
    familyId: string,
    memberIds: string[],
    windowStart: string,
    windowEnd: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const q = query(
      eventsCollection(familyId),
      where('familyMemberId', 'in', memberIds),
      where('startTime', '<=', windowEnd),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as EventData))
      .filter((e) => e.status !== 'cancelled' && e.endTime >= windowStart);
  },

  onEventsChanged: (
    familyId: string,
    startDate: string,
    endDate: string,
    callback: (events: EventData[]) => void,
  ): Unsubscribe => {
    const q = query(
      eventsCollection(familyId),
      where('startTime', '>=', startDate),
      where('startTime', '<=', endDate),
    );
    return onSnapshot(q, (snapshot) => {
      const events = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() } as EventData))
        .filter((e) => e.status !== 'cancelled');
      callback(events);
    });
  },
};
