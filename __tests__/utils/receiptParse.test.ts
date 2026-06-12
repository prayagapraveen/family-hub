import { parseReceiptText } from '../../src/utils/receiptParse';

describe('parseReceiptText', () => {
  it('returns empty result for empty input', () => {
    expect(parseReceiptText('')).toEqual({ shopName: null, items: [], total: null });
    expect(parseReceiptText('   \n  \n')).toEqual({ shopName: null, items: [], total: null });
  });

  it('detects a known shop from the header', () => {
    const text = 'COOP Supermarkt\nBananas 2.30\nTOTAL 2.30';
    expect(parseReceiptText(text).shopName).toBe('COOP');
  });

  it('keeps item lines and drops totals/tax/payment lines', () => {
    const text = ['Migros', 'Milk 1.45', 'Bread 2.10', 'Subtotal 3.55', 'MwSt 0.27', 'TOTAL 3.55', 'TWINT 3.55'].join('\n');
    const { shopName, items } = parseReceiptText(text);
    expect(shopName).toBe('Migros');
    expect(items.map((i) => i.name)).toEqual(['Milk', 'Bread']);
  });

  it('strips a trailing price from the item name and captures it', () => {
    const { items } = parseReceiptText('Bananas 2.30');
    expect(items[0]).toEqual({ name: 'Bananas', quantity: null, unit: null, price: 2.3 });
  });

  it('extracts a leading multiplier as pcs with its price', () => {
    const { items } = parseReceiptText('2 x Milk 2.90');
    expect(items[0]).toEqual({ name: 'Milk', quantity: 2, unit: 'pcs', price: 2.9 });
  });

  it('extracts weight and volume units with price', () => {
    expect(parseReceiptText('Bananas 1.2 kg 3.10').items[0]).toEqual({
      name: 'Bananas',
      quantity: 1.2,
      unit: 'kg',
      price: 3.1,
    });
    expect(parseReceiptText('Apfelsaft 0,5 L 1.90').items[0]).toEqual({
      name: 'Apfelsaft',
      quantity: 0.5,
      unit: 'L',
      price: 1.9,
    });
    expect(parseReceiptText('Water 500 ml').items[0]).toEqual({
      name: 'Water',
      quantity: 500,
      unit: 'ml',
      price: null,
    });
  });

  it('detects the bill total (largest total-labelled amount, not subtotal)', () => {
    const text = ['Milk 1.45', 'Bread 2.10', 'Subtotal 3.55', 'TOTAL 3.55'].join('\n');
    expect(parseReceiptText(text).total).toBe(3.55);
  });

  it('does not drop items that merely contain payment-ish substrings', () => {
    const names = parseReceiptText('Mars Bar 1.50\nFondue 8.90\nTeller 12.00').items.map((i) => i.name);
    expect(names).toEqual(['Mars Bar', 'Fondue', 'Teller']);
  });

  it('drops price-only and non-letter lines, and a leading SKU code', () => {
    const { items } = parseReceiptText('12.50\n------\n760123 Eggs 4.20');
    expect(items).toEqual([{ name: 'Eggs', quantity: null, unit: null, price: 4.2 }]);
  });

  it('returns null shop when no known store is present', () => {
    expect(parseReceiptText('Cornershop\nApples 1.00').shopName).toBeNull();
  });
});
