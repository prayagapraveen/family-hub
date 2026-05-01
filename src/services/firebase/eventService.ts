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
} from 'firebase/firestore';
import { db } from './app';

interface EventData {
  id: string;
  userId: string;
  familyMemberId: string;
  title: string;
  location?: string;
  startTime: string;
  endTime: string;
  notes?: string;
  recurrence: { type: string; interval: number; endDate?: string };
  labelId?: string;
  status: string;
  createdAt: any;
  updatedAt: any;
}

const eventsCollection = () => collection(db, 'events');

export const eventService = {
  createEvent: async (
    event: Omit<EventData, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> => {
    const docRef = await addDoc(eventsCollection(), {
      ...event,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  },

  getEvent: async (eventId: string): Promise<EventData | null> => {
    const snap = await getDoc(doc(eventsCollection(), eventId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as EventData;
  },

  updateEvent: async (eventId: string, data: Partial<EventData>): Promise<void> => {
    await updateDoc(doc(eventsCollection(), eventId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  deleteEvent: async (eventId: string): Promise<void> => {
    await updateDoc(doc(eventsCollection(), eventId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  },

  getEventsForDateRange: async (
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    const q = query(
      eventsCollection(),
      where('userId', '==', userId),
      where('startTime', '>=', startDate),
      where('startTime', '<=', endDate),
      where('status', '!=', 'cancelled'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as EventData));
  },

  getFamilyEventsForDateRange: async (
    userId: string,
    memberIds: string[],
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const q = query(
      eventsCollection(),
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
    memberIds: string[],
    windowStart: string,
    windowEnd: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const q = query(
      eventsCollection(),
      where('familyMemberId', 'in', memberIds),
      where('startTime', '<=', windowEnd),
      where('status', '!=', 'cancelled'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as EventData))
      .filter((e) => e.endTime >= windowStart);
  },

  onEventsChanged: (
    userId: string,
    startDate: string,
    endDate: string,
    callback: (events: EventData[]) => void,
  ) => {
    const q = query(
      eventsCollection(),
      where('userId', '==', userId),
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
