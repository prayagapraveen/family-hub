import { defaultFamilyName } from '../../src/utils/familyName';

describe('defaultFamilyName', () => {
  it('uses surname format when displayName has multiple alphabetic tokens', () => {
    expect(defaultFamilyName('Praveen Prayaga')).toBe('The Prayaga Family');
    expect(defaultFamilyName('Aria Smith Johnson')).toBe('The Johnson Family');
  });

  it('falls back to possessive form for single-word displayName', () => {
    expect(defaultFamilyName('Aria')).toBe("Aria's Family");
  });

  it('falls back to possessive when last token is non-alphabetic', () => {
    expect(defaultFamilyName('User 123')).toBe("User 123's Family");
    expect(defaultFamilyName('Jane 1st')).toBe("Jane 1st's Family");
  });

  it('handles surnames with apostrophes and hyphens', () => {
    expect(defaultFamilyName('Mary O’Brien')).toBe('The O’Brien Family');
    expect(defaultFamilyName('Ann Smith-Jones')).toBe('The Smith-Jones Family');
  });

  it('falls back to "My Family" for empty or null displayName', () => {
    expect(defaultFamilyName('')).toBe('My Family');
    expect(defaultFamilyName('   ')).toBe('My Family');
    expect(defaultFamilyName(null)).toBe('My Family');
    expect(defaultFamilyName(undefined)).toBe('My Family');
  });

  it('rejects single-letter surname tokens (uses possessive instead)', () => {
    expect(defaultFamilyName('Jane A')).toBe("Jane A's Family");
  });

  it('trims whitespace before deciding format', () => {
    expect(defaultFamilyName('  Praveen Prayaga  ')).toBe('The Prayaga Family');
  });
});
