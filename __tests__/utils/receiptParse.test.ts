import { parseReceiptText } from '../../src/utils/receiptParse';

describe('parseReceiptText', () => {
  it('returns empty result for empty input', () => {
    expect(parseReceiptText('')).toEqual({ shopName: null, items: [], total: null, date: null });
    expect(parseReceiptText('   \n  \n')).toEqual({ shopName: null, items: [], total: null, date: null });
  });

  it('detects the purchase date (European day-first and ISO)', () => {
    expect(parseReceiptText('Milk 1.45\n07.05.2026 18:31:51').date).toBe('2026-05-07');
    expect(parseReceiptText('Milk 1.45\n07/05/26').date).toBe('2026-05-07');
    expect(parseReceiptText('Milk 1.45\n2026-05-07').date).toBe('2026-05-07');
    expect(parseReceiptText('Milk 1.45').date).toBeNull();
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

  it('parses a Migros-style columnar receipt (name + Menge/Preis/Total/#)', () => {
    const text = [
      'GENOSSENSCHAFT MIGROS ZÜRICH',
      'MM Seebach',
      'Artikelbezeichnung Menge Preis Gespart Total #',
      'Heidelbeeren 1 4.45 4.45 1',
      'Fairtrade Limetten 1 2.30 2.30 1',
      'Nakd Berry Delight 4 1.95 7.80 1',
      'Blévita Hot&Smoky Pap. 1 4.10 4.10 1',
      'Total CHF 18.65',
      'Visa 18.65',
    ].join('\n');
    const { shopName, items, total } = parseReceiptText(text);
    expect(shopName).toBe('Migros');
    expect(total).toBe(18.65);
    expect(items.map((i) => i.name)).toEqual([
      'Heidelbeeren',
      'Fairtrade Limetten',
      'Nakd Berry Delight',
      'Blévita Hot&Smoky Pap',
    ]);
    expect(items[0]).toEqual({ name: 'Heidelbeeren', quantity: 1, unit: null, price: 4.45 });
    expect(items[2]).toEqual({ name: 'Nakd Berry Delight', quantity: 4, unit: null, price: 7.8 });
  });

  it('stops after the total and ignores card/reference/points/zero-amount lines', () => {
    const text = [
      'MIGROS',
      'Heidelbeeren 1 4.45 4.45 1',
      'Gratisartikel 1 0.00 0.00 1', // zero amount → not a valid item
      'Total CHF 4.45',
      'Visa 4.45',
      'XXXXXXXXXXXX1553',
      '#32910318*44114457363/033974/NA#',
      'Punktestand per 05.05.2026 1356.81',
      '010101500202550705260282000001865',
    ].join('\n');
    const { items, total } = parseReceiptText(text);
    expect(items.map((i) => i.name)).toEqual(['Heidelbeeren']);
    expect(total).toBe(4.45);
  });

  it('drops Zwischentotal and Cumulus bonus points (over-total validation)', () => {
    const text = [
      'GENOSSENSCHAFT MIGROS ZÜRICH',
      'MM Seebach',
      'Artikelbezeichnung Menge Preis Gespart Total #',
      'Bio Fairtrade Ingwer 0.140 7.50 1.05 1',
      'Bio Vollmilch 3.9%Fett 1 2.00 2.00 1',
      'Joghurt Nature 3 3.10 9.30 1',
      'Oreo Original 4x44g 1 3.95 3.95 1',
      'Nakd Berry Delight 1 1.95 1.95 1',
      'Zwischentotal 20.15',
      'Cumulus Bonuspunkte',
      ' +3xPkt.Ges.Sort. 60.45',
      'Total CHF 20.15',
      'Visa 20.15',
      '12.05.2026 18:45',
    ].join('\n');
    const { items, total, date } = parseReceiptText(text);
    expect(total).toBe(20.15);
    expect(date).toBe('2026-05-12');
    expect(items.map((i) => i.name)).toEqual([
      'Bio Fairtrade Ingwer',
      'Bio Vollmilch 3.9%Fett',
      'Joghurt Nature',
      'Oreo Original 4x44g',
      'Nakd Berry Delight',
    ]);
    // No bonus-points line leaked in and nothing exceeds the total.
    expect(items.every((i) => i.price == null || i.price <= total!)).toBe(true);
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

  // Real Swiss/EU bill formats (transcribed from sample receipts).

  it('parses a Coop columnar receipt (name + Menge/Preis/Aktion/Total)', () => {
    const text = [
      'coop',
      'Zürich Manessehof',
      'Artikel Menge Preis Aktion Total',
      'Milchreis mit Beere 1 4.95 4.95 0',
      'St.Galler Kalbsbrat 1 16.80 9.95 9.95 0 A', // discounted: paid 9.95, not 16.80
      'Auberginen 0.611 2.20 2.20 0',
      'Peperoni farbig 500 1 2.25 2.25 0', // name ends in a number — keep it, Menge=1
      'Bio Branche Milch 5 1 3.80 1.90 1.90 0 L', // trailing "0 L" is a tax column, not litres
      'TOTAL CHF 55.15',
    ].join('\n');
    const { shopName, items, total } = parseReceiptText(text);
    expect(shopName).toBe('COOP');
    expect(total).toBe(55.15);
    expect(items.map((i) => i.name)).toEqual([
      'Milchreis mit Beere',
      'St.Galler Kalbsbrat',
      'Auberginen',
      'Peperoni farbig 500',
      'Bio Branche Milch 5',
    ]);
    expect(items[0]).toEqual({ name: 'Milchreis mit Beere', quantity: 1, unit: null, price: 4.95 });
    // Discounted line: the paid Total column wins over the sticker price.
    expect(items[1]).toMatchObject({ name: 'St.Galler Kalbsbrat', price: 9.95 });
    // Weighed item: the weight lands in quantity, not the trailing "#" column.
    expect(items[2]).toMatchObject({ name: 'Auberginen', quantity: 0.611, price: 2.2 });
    // Name keeps its number; Menge column is the quantity.
    expect(items[3]).toMatchObject({ name: 'Peperoni farbig 500', quantity: 1, price: 2.25 });
    // No phantom "0 L" quantity from the tax column.
    expect(items[4]).toEqual({ name: 'Bio Branche Milch 5', quantity: 1, unit: null, price: 1.9 });
  });

  it('parses an Aldi Suisse receipt (leading SKU + trailing tax code)', () => {
    const text = [
      'ALDI SUISSE AG',
      'CHF',
      '501461 Hugo alkoholfrei 3.15 A',
      '307561 Papier.tasche 110g 0.59 B',
      '309165 Bio Feta 200g 2.95 A',
      '280098 A-Zink/A-Zink 50 4.49 A', // no Menge column → "50" stays in the name
      'Zwischensumme 54.19',
      'Total-EFT CHF 54.19',
    ].join('\n');
    const { shopName, items } = parseReceiptText(text);
    expect(shopName).toBe('Aldi');
    expect(items.map((i) => i.name)).toEqual(['Hugo alkoholfrei', 'Papier.tasche', 'Bio Feta', 'A-Zink/A-Zink 50']);
    expect(items[0]).toEqual({ name: 'Hugo alkoholfrei', quantity: null, unit: null, price: 3.15 });
    expect(items[1]).toMatchObject({ name: 'Papier.tasche', quantity: 110, unit: 'g', price: 0.59 });
    // Single price column (no Total) → the trailing number is part of the name, not a quantity.
    expect(items[3]).toEqual({ name: 'A-Zink/A-Zink 50', quantity: null, unit: null, price: 4.49 });
  });

  it('drops the UMSATZ turnover line on a Bio Mago receipt', () => {
    const text = [
      'Bio Mago GmbH',
      '1 Lebensmittel ·1.95',
      '1 Lebensmittel ·3.50',
      'UMSATZ 2.6% ·5.31',
      'MWST 2.6% ·0.14',
      'TOTAL ·5.45',
    ].join('\n');
    const { items, total } = parseReceiptText(text);
    expect(total).toBe(5.45);
    expect(items.map((i) => i.name)).toEqual(['Lebensmittel', 'Lebensmittel']);
    expect(items.every((i) => i.name !== 'UMSATZ')).toBe(true);
  });

  it('drops per-unit rate lines on a comma-decimal (Lidl) receipt', () => {
    const text = [
      'LIDL',
      'TOMATE DE CACHO 0,80 B',
      '0,540 kg x EUR/kg',
      'ABACAXI 1,33 B',
      '1,348 kg x 0,99 EUR/kg',
      'Total 19,96',
    ].join('\n');
    const { shopName, items, total } = parseReceiptText(text);
    expect(shopName).toBe('Lidl');
    expect(total).toBe(19.96);
    expect(items.map((i) => i.name)).toEqual(['TOMATE DE CACHO', 'ABACAXI']);
    expect(items[0]).toEqual({ name: 'TOMATE DE CACHO', quantity: null, unit: null, price: 0.8 });
  });
});
