import { normalizeTitle, titleIdFor } from '../../src/utils/defaultEmojis';

describe('normalizeTitle', () => {
  it('lowercases', () => {
    expect(normalizeTitle('School')).toBe('school');
  });

  it('trims leading/trailing whitespace', () => {
    expect(normalizeTitle('  school  ')).toBe('school');
  });

  it('collapses internal whitespace', () => {
    expect(normalizeTitle('soccer  practice')).toBe('soccer practice');
    expect(normalizeTitle('soccer\tpractice')).toBe('soccer practice');
  });

  it('treats case + whitespace variants as equal', () => {
    expect(normalizeTitle('Soccer practice')).toBe(normalizeTitle(' SOCCER PRACTICE '));
    expect(normalizeTitle('Soccer practice')).toBe(normalizeTitle('soccer  practice'));
  });
});

describe('titleIdFor', () => {
  it('produces a Firestore-safe id for normal titles', () => {
    expect(titleIdFor('School')).toBe('school');
  });

  it('encodes special characters', () => {
    expect(titleIdFor('A/B test')).not.toContain('/');
  });
});
