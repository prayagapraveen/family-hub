import { inferTier, effectiveTier, PRODUCT_TIERS } from '../../src/utils/productTier';

describe('inferTier', () => {
  it('detects premium organic/top-line markers (high confidence)', () => {
    expect(inferTier('Coop Naturaplan Bio Milch')).toEqual({ tier: 'premium', confidence: 'high' });
    expect(inferTier('Organic Whole Milk')).toEqual({ tier: 'premium', confidence: 'high' });
    expect(inferTier('Demeter Joghurt')).toMatchObject({ tier: 'premium' });
    expect(inferTier('M-Bio Rüebli')).toMatchObject({ tier: 'premium' });
  });

  it('detects budget private labels (high confidence)', () => {
    expect(inferTier('M-Budget Milch')).toEqual({ tier: 'budget', confidence: 'high' });
    expect(inferTier('Prix Garantie Vollmilch')).toEqual({ tier: 'budget', confidence: 'high' });
    expect(inferTier('Budget Toast')).toMatchObject({ tier: 'budget' });
  });

  it('defaults to standard with low confidence when no marker is present', () => {
    expect(inferTier('Vollmilch 1L')).toEqual({ tier: 'standard', confidence: 'low' });
    expect(inferTier('Milk')).toEqual({ tier: 'standard', confidence: 'low' });
  });

  it('is case- and whitespace-insensitive', () => {
    expect(inferTier('  BIO   MILCH ')).toMatchObject({ tier: 'premium' });
    expect(inferTier('m-budget   brot')).toMatchObject({ tier: 'budget' });
  });

  it('prefers premium when both signals could appear (bio is the stronger one)', () => {
    expect(inferTier('Bio Budget Milk')).toMatchObject({ tier: 'premium' });
  });

  it('is empty-safe', () => {
    expect(inferTier('')).toEqual({ tier: 'standard', confidence: 'low' });
  });
});

describe('effectiveTier', () => {
  it('uses the user override when present', () => {
    expect(effectiveTier({ name: 'Bio Milch', tier: 'budget' })).toBe('budget');
    expect(effectiveTier({ name: 'M-Budget Milch', tier: 'premium' })).toBe('premium');
  });

  it('falls back to the inferred tier when no override', () => {
    expect(effectiveTier({ name: 'Bio Milch', tier: null })).toBe('premium');
    expect(effectiveTier({ name: 'Vollmilch' })).toBe('standard');
  });
});

describe('PRODUCT_TIERS', () => {
  it('lists the three tiers', () => {
    expect(PRODUCT_TIERS).toEqual(['budget', 'standard', 'premium']);
  });
});
