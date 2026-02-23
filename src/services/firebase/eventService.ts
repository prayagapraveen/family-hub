import firestore from '@react-native-firebase/firestore';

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

const eventsCollection = firestore().collection('events');

export const eventService = {
  createEvent: async (event: Omit<EventData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
    const docRef = await eventsCollection.add({
      ...event,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    return docRef.id;
  },

  getEvent: async (eventId: string): Promise<EventData | null> => {
    const doc = await eventsCollection.doc(eventId).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as EventData;
  },

  updateEvent: async (eventId: string, data: Partial<EventData>): Promise<void> => {
    await eventsCollection.doc(eventId).update({
      ...data,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  deleteEvent: async (eventId: string): Promise<void> => {
    await eventsCollection.doc(eventId).update({
      status: 'cancelled',
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  getEventsForDateRange: async (
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    const snapshot = await eventsCollection
      .where('userId', '==', userId)
      .where('startTime', '>=', startDate)
      .where('startTime', '<=', endDate)
      .where('status', '!=', 'cancelled')
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as EventData));
  },

  getFamilyEventsForDateRange: async (
    userId: string,
    memberIds: string[],
    startDate: string,
    endDate: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const snapshot = await eventsCollection
      .where('familyMemberId', 'in', memberIds)
      .where('startTime', '>=', startDate)
      .where('startTime', '<=', endDate)
      .get();
    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as EventData))
      .filter((e) => e.status !== 'cancelled');
  },

  getConflictWindowEvents: async (
    memberIds: string[],
    windowStart: string,
    windowEnd: string,
  ): Promise<EventData[]> => {
    if (memberIds.length === 0) return [];
    const snapshot = await eventsCollection
      .where('familyMemberId', 'in', memberIds)
      .where('startTime', '<=', windowEnd)
      .where('status', '!=', 'cancelled')
      .get();
    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as EventData))
      .filter((e) => e.endTime >= windowStart);
  },

  onEventsChanged: (
    userId: string,
    startDate: string,
    endDate: string,
    callback: (events: EventData[]) => void,
  ) => {
    return eventsCollection
      .where('userId', '==', userId)
      .where('startTime', '>=', startDate)
      .where('startTime', '<=', endDate)
      .onSnapshot((snapshot) => {
        const events = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as EventData))
          .filter((e) => e.status !== 'cancelled');
        callback(events);
      });
  },
};
