import { parseReceiptText } from '../../src/utils/receiptParse';

describe('parseReceiptText', () => {
  it('returns empty result for empty input', () => {
    expect(parseReceiptText('')).toEqual({ shopName: null, items: [] });
    expect(parseReceiptText('   \n  \n')).toEqual({ shopName: null, items: [] });
  });

  it('detects a known shop from the header', () => {
    const text = 'COOP Supermarkt\nBananas 2.30\nTOTAL 2.30';
    expect(parseReceiptText(text).shopName).toBe('COOP');
  });

  it('keeps item lines and drops totals/tax/payment lines', () => {
    const text = [
      'Migros',
      'Milk 1.45',
      'Bread 2.10',
      'Subtotal 3.55',
      'MwSt 0.27',
      'TOTAL 3.55',
      'TWINT 3.55',
    ].join('\n');
    const { shopName, items } = parseReceiptText(text);
    expect(shopName).toBe('Migros');
    expect(items.map((i) => i.name)).toEqual(['Milk', 'Bread']);
  });

  it('strips a trailing price from the item name', () => {
    const { items } = parseReceiptText('Bananas 2.30');
    expect(items[0].name).toBe('Bananas');
    expect(items[0].quantity).toBeNull();
    expect(items[0].unit).toBeNull();
  });

  it('extracts a leading multiplier as pcs', () => {
    const { items } = parseReceiptText('2 x Milk 2.90');
    expect(items[0]).toEqual({ name: 'Milk', quantity: 2, unit: 'pcs' });
  });

  it('extracts weight and volume units', () => {
    expect(parseReceiptText('Bananas 1.2 kg 3.10').items[0]).toEqual({
      name: 'Bananas',
      quantity: 1.2,
      unit: 'kg',
    });
    expect(parseReceiptText('Apfelsaft 0,5 L 1.90').items[0]).toEqual({
      name: 'Apfelsaft',
      quantity: 0.5,
      unit: 'L',
    });
    expect(parseReceiptText('Water 500 ml').items[0]).toEqual({
      name: 'Water',
      quantity: 500,
      unit: 'ml',
    });
  });

  it('does not drop items that merely contain payment-ish substrings', () => {
    const names = parseReceiptText('Mars Bar 1.50\nFondue 8.90\nTeller 12.00').items.map((i) => i.name);
    expect(names).toEqual(['Mars Bar', 'Fondue', 'Teller']);
  });

  it('drops price-only and non-letter lines, and a leading SKU code', () => {
    const { items } = parseReceiptText('12.50\n------\n760123 Eggs 4.20');
    expect(items).toEqual([{ name: 'Eggs', quantity: null, unit: null }]);
  });

  it('returns null shop when no known store is present', () => {
    expect(parseReceiptText('Cornershop\nApples 1.00').shopName).toBeNull();
  });
});
