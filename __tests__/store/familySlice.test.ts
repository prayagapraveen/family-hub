jest.mock('../../src/services/firebase/familyService', () => ({
  familyService: {},
}));

import familyReducer, {
  setMembers,
  selectMemberById,
  selectMemberNameMap,
} from '../../src/store/slices/familySlice';

const makeMember = (id: string, name: string) => ({
  id,
  userId: 'u1',
  name,
  relationship: 'spouse',
  avatarColor: '#4CAF50',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
});

const emptyState = { members: [], isLoading: false, error: null };

describe('familySlice', () => {
  it('sets members', () => {
    const members = [makeMember('m1', 'Alice'), makeMember('m2', 'Bob')];
    const state = familyReducer(emptyState, setMembers(members));
    expect(state.members).toHaveLength(2);
  });

  describe('selectors', () => {
    const members = [makeMember('m1', 'Alice'), makeMember('m2', 'Bob')];
    const state = familyReducer(emptyState, setMembers(members));
    const rootState = { family: state };

    it('selectMemberById finds member', () => {
      expect(selectMemberById(rootState, 'm1')?.name).toBe('Alice');
    });

    it('selectMemberById returns undefined for missing', () => {
      expect(selectMemberById(rootState, 'missing')).toBeUndefined();
    });

    it('selectMemberNameMap returns id-to-name map', () => {
      const map = selectMemberNameMap(rootState);
      expect(map).toEqual({ m1: 'Alice', m2: 'Bob' });
    });
  });
});
