import en from '../../src/i18n/locales/en.json';

// The price-comparison feature must stay descriptive ("lowest/highest recorded
// price"), never prescriptive. Guard the English copy against recommendation
// wording so the neutral-wording requirement can't silently regress.
describe('priceComparison wording is neutral', () => {
  const block = (en as Record<string, any>).priceComparison as Record<string, string>;
  const values = Object.values(block).map((v) => v.toLowerCase());

  const FORBIDDEN = ['best store', 'best price', 'you should', 'should buy', 'recommend', 'cheapest store'];

  it('has the priceComparison block', () => {
    expect(block).toBeTruthy();
    expect(values.length).toBeGreaterThan(0);
  });

  it('contains no prescriptive / recommendation phrasing', () => {
    for (const phrase of FORBIDDEN) {
      const hit = values.find((v) => v.includes(phrase));
      expect(hit).toBeUndefined();
    }
  });

  it('uses the required "recorded price" phrasing', () => {
    expect(block.lowestRecorded.toLowerCase()).toContain('lowest recorded price');
    expect(block.highestRecorded.toLowerCase()).toContain('highest recorded price');
  });
});
