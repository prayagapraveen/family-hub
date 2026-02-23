jest.mock('../../src/services/firebase/eventService', () => ({
  eventService: {},
}));

import eventReducer, {
  setSelectedEvent,
  setEvents,
  selectEventsForDate,
  selectEventById,
} from '../../src/store/slices/eventSlice';

const makeEvent = (id: string, date: string, status = 'active') => ({
  id,
  userId: 'u1',
  familyMemberId: 'm1',
  title: `Event ${id}`,
  startTime: `${date}T10:00:00Z`,
  endTime: `${date}T11:00:00Z`,
  status,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const emptyState = {
  events: {},
  eventsByDate: {},
  isLoading: false,
  error: null,
  selectedEventId: null,
};

describe('eventSlice', () => {
  it('sets selected event', () => {
    const state = eventReducer(emptyState, setSelectedEvent('e1'));
    expect(state.selectedEventId).toBe('e1');
  });

  it('sets and indexes events by date', () => {
    const events = [
      makeEvent('e1', '2026-03-01'),
      makeEvent('e2', '2026-03-01'),
      makeEvent('e3', '2026-03-02'),
    ];
    const state = eventReducer(emptyState, setEvents(events));
    expect(Object.keys(state.events)).toHaveLength(3);
    expect(state.eventsByDate['2026-03-01']).toHaveLength(2);
    expect(state.eventsByDate['2026-03-02']).toHaveLength(1);
  });

  it('excludes cancelled events from eventsByDate', () => {
    const events = [
      makeEvent('e1', '2026-03-01'),
      makeEvent('e2', '2026-03-01', 'cancelled'),
    ];
    const state = eventReducer(emptyState, setEvents(events));
    expect(state.eventsByDate['2026-03-01']).toHaveLength(1);
    expect(state.eventsByDate['2026-03-01'][0]).toBe('e1');
  });

  describe('selectors', () => {
    const events = [makeEvent('e1', '2026-03-01'), makeEvent('e2', '2026-03-02')];
    const state = eventReducer(emptyState, setEvents(events));
    const rootState = { events: state };

    it('selectEventsForDate returns events for a date', () => {
      const result = selectEventsForDate(rootState, '2026-03-01');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('e1');
    });

    it('selectEventsForDate returns empty for date with no events', () => {
      expect(selectEventsForDate(rootState, '2026-03-05')).toHaveLength(0);
    });

    it('selectEventById returns the event', () => {
      expect(selectEventById(rootState, 'e1')?.title).toBe('Event e1');
    });

    it('selectEventById returns undefined for missing id', () => {
      expect(selectEventById(rootState, 'missing')).toBeUndefined();
    });
  });
});
