import { generateCode, isValidCodeShape } from '../../src/utils/inviteCode';

describe('inviteCode', () => {
  describe('generateCode', () => {
    it('returns a 6-digit numeric string', () => {
      for (let i = 0; i < 200; i++) {
        const code = generateCode();
        expect(code).toMatch(/^\d{6}$/);
      }
    });

    it('avoids obvious repeated-digit patterns', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 500; i++) seen.add(generateCode());
      const repeated = ['000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888', '999999'];
      for (const r of repeated) {
        expect(seen.has(r)).toBe(false);
      }
    });

    it('avoids ascending/descending sequences', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 500; i++) seen.add(generateCode());
      for (const seq of ['012345', '123456', '987654', '654321']) {
        expect(seen.has(seq)).toBe(false);
      }
    });

    it('produces variety across many calls', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 50; i++) seen.add(generateCode());
      expect(seen.size).toBeGreaterThan(40);
    });
  });

  describe('isValidCodeShape', () => {
    it('accepts a 6-digit numeric string', () => {
      expect(isValidCodeShape('123456')).toBe(true);
      expect(isValidCodeShape('000000')).toBe(true);
    });

    it('rejects non-numeric strings', () => {
      expect(isValidCodeShape('12345a')).toBe(false);
      expect(isValidCodeShape('abcdef')).toBe(false);
    });

    it('rejects wrong-length strings', () => {
      expect(isValidCodeShape('12345')).toBe(false);
      expect(isValidCodeShape('1234567')).toBe(false);
      expect(isValidCodeShape('')).toBe(false);
    });

    it('rejects non-string inputs', () => {
      expect(isValidCodeShape(123456)).toBe(false);
      expect(isValidCodeShape(null)).toBe(false);
      expect(isValidCodeShape(undefined)).toBe(false);
    });
  });
});
