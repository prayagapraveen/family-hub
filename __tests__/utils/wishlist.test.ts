import { toggleVoteMap, voteCount, hasVoted, filterAndSortWishes } from '../../src/utils/wishlist';
import type { Wish } from '../../src/types/wish';

const w = (over: Partial<Wish>): Wish => ({
  id: Math.random().toString(36).slice(2),
  familyId: 'f',
  memberId: 'm1',
  category: 'general',
  mealType: null,
  wish: 'x',
  priority: null,
  dateNeeded: null,
  status: 'new',
  notes: null,
  link: null,
  votes: {},
  createdBy: null,
  updatedBy: null,
  createdAt: '2026-06-01T00:00:00Z',
  updatedAt: '2026-06-01T00:00:00Z',
  ...over,
});

describe('voting', () => {
  it('toggles a uid vote on and off (one per uid)', () => {
    let votes: Record<string, true> = {};
    votes = toggleVoteMap(votes, 'u1');
    expect(votes).toEqual({ u1: true });
    expect(voteCount({ votes })).toBe(1);
    expect(hasVoted({ votes }, 'u1')).toBe(true);
    votes = toggleVoteMap(votes, 'u1'); // toggle off
    expect(votes).toEqual({});
    expect(voteCount({ votes })).toBe(0);
  });

  it('counts distinct voters', () => {
    const votes = toggleVoteMap(toggleVoteMap({}, 'u1'), 'u2');
    expect(voteCount({ votes })).toBe(2);
  });
});

describe('filterAndSortWishes', () => {
  const wishes = [
    w({ id: 'a', memberId: 'm1', category: 'vacation', priority: 'low', status: 'new', createdAt: '2026-06-01T00:00:00Z' }),
    w({ id: 'b', memberId: 'm2', category: 'vacation', priority: 'high', status: 'new', createdAt: '2026-06-03T00:00:00Z' }),
    w({ id: 'c', memberId: 'm1', category: 'gift', priority: 'medium', status: 'done', createdAt: '2026-06-02T00:00:00Z' }),
    w({ id: 'd', memberId: 'm1', category: 'meals', status: 'dropped', createdAt: '2026-06-04T00:00:00Z' }),
  ];

  it('hides done/dropped by default', () => {
    const r = filterAndSortWishes(wishes, { hideClosed: true }, 'added');
    expect(r.map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('filters by person and category', () => {
    expect(filterAndSortWishes(wishes, { memberId: 'm1', hideClosed: false }, 'added').map((x) => x.id)).toEqual(['d', 'c', 'a']);
    expect(filterAndSortWishes(wishes, { category: 'vacation' }, 'added').map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('sorts by priority (high first)', () => {
    const r = filterAndSortWishes(wishes, { hideClosed: false }, 'priority');
    expect(r[0].id).toBe('b'); // high
  });

  it('explicit status filter overrides hideClosed', () => {
    expect(filterAndSortWishes(wishes, { status: 'done' }, 'added').map((x) => x.id)).toEqual(['c']);
  });
});
