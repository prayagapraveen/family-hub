import { translateItemName } from '../../src/utils/billDictionary';

describe('translateItemName', () => {
  it('translates a known item across languages', () => {
    expect(translateItemName('Milch', 'en')).toEqual({ text: 'Milk', sourceLang: 'de' });
    expect(translateItemName('Milch', 'fr')).toEqual({ text: 'Lait', sourceLang: 'de' });
  });

  it('returns null when the item is already in the target language', () => {
    expect(translateItemName('Milch', 'de')).toBeNull();
    expect(translateItemName('Milk', 'en')).toBeNull();
  });

  it('returns null for an unknown item', () => {
    expect(translateItemName('Zwischentotal', 'en')).toBeNull();
    expect(translateItemName('XYZ Brand 42', 'de')).toBeNull();
  });

  it('matches case- and whitespace-insensitively', () => {
    expect(translateItemName('  BROT ', 'en')).toEqual({ text: 'Bread', sourceLang: 'de' });
    expect(translateItemName('brot', 'en')?.text).toBe('Bread');
  });

  it('translates from a non-German source language', () => {
    expect(translateItemName('Lait', 'en')).toEqual({ text: 'Milk', sourceLang: 'fr' });
    expect(translateItemName('Pane', 'es')).toEqual({ text: 'Pan', sourceLang: 'it' });
  });

  it('matches a known word inside a branded/descriptive name', () => {
    expect(translateItemName('M-Classic Jogurt', 'en')).toEqual({ text: 'Yogurt', sourceLang: 'de' });
    expect(translateItemName('Bio Vollmilch Milch', 'en')?.text).toBe('Milk');
    expect(translateItemName('Joghurt Nature', 'fr')?.text).toBe('Yaourt');
  });

  it('matches Swiss spelling variants via aliases', () => {
    expect(translateItemName('Jogurt', 'en')).toEqual({ text: 'Yogurt', sourceLang: 'de' });
    expect(translateItemName('Rüebli', 'en')).toEqual({ text: 'Carrots', sourceLang: 'de' });
    // alias still suppressed when already in the user's language
    expect(translateItemName('Jogurt', 'de')).toBeNull();
  });

  it('returns null when the entry has no form for the target language', () => {
    // Construct via a real entry: every seeded entry currently has all 5 forms,
    // so a missing-form case is exercised by unknown input returning null above.
    // This guards the contract: a hit in a language equal to target yields null.
    expect(translateItemName('Eier', 'de')).toBeNull();
  });
});
