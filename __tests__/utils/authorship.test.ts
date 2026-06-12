import { withAuthorship, withUpdate } from '../../src/utils/authorship';

jest.mock('firebase/firestore', () => ({
  serverTimestamp: jest.fn(() => '<<server-ts>>'),
}));

describe('authorship', () => {
  describe('withAuthorship', () => {
    it('adds createdBy, updatedBy, createdAt, updatedAt', () => {
      const result = withAuthorship({ title: 'Hello' }, 'uid-1');
      expect(result).toEqual({
        title: 'Hello',
        createdBy: 'uid-1',
        updatedBy: 'uid-1',
        createdAt: '<<server-ts>>',
        updatedAt: '<<server-ts>>',
      });
    });

    it('does not mutate the input object', () => {
      const input = { x: 1 };
      withAuthorship(input, 'uid-x');
      expect(input).toEqual({ x: 1 });
    });
  });

  describe('withUpdate', () => {
    it('adds updatedBy and updatedAt only', () => {
      const result = withUpdate({ title: 'Edited' }, 'uid-2');
      expect(result).toEqual({
        title: 'Edited',
        updatedBy: 'uid-2',
        updatedAt: '<<server-ts>>',
      });
      expect(result).not.toHaveProperty('createdBy');
      expect(result).not.toHaveProperty('createdAt');
    });
  });
});
