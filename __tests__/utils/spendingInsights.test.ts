import {
  spendByMonth,
  spendByWeek,
  topCosts,
  topRepeated,
  priceHistory,
  flagHighBills,
} from '../../src/utils/spendingInsights';
import type { Bill, BillItem } from '../../src/types/bill';

const item = (name: string, price: number | null): BillItem => ({
  name,
  normalizedName: name.trim().toLowerCase(),
  quantity: null,
  unit: null,
  price,
});

const bill = (over: Partial<Bill> & { id: string; purchasedAt: string; total: number }): Bill => ({
  familyId: 'fam',
  shopId: over.shopId ?? null,
  storeName: over.storeName ?? 'COOP',
  currency: 'CHF',
  items: over.items ?? [],
  addedBy: 'u',
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('spendByMonth / spendByWeek', () => {
  it('sums totals per month, most-recent-first', () => {
    const bills = [
      bill({ id: 'a', purchasedAt: '2026-05-03', total: 20 }),
      bill({ id: 'b', purchasedAt: '2026-05-20', total: 30 }),
      bill({ id: 'c', purchasedAt: '2026-06-01', total: 10 }),
    ];
    expect(spendByMonth(bills)).toEqual([
      { key: '2026-06', total: 10 },
      { key: '2026-05', total: 50 },
    ]);
  });

  it('groups by the Monday of the week', () => {
    // 2026-06-10 is a Wednesday → week Monday is 2026-06-08
    const weeks = spendByWeek([bill({ id: 'a', purchasedAt: '2026-06-10', total: 12 })]);
    expect(weeks).toEqual([{ key: '2026-06-08', total: 12 }]);
  });

  it('returns empty array for no bills', () => {
    expect(spendByMonth([])).toEqual([]);
  });
});

describe('topCosts / topRepeated', () => {
  const bills = [
    bill({ id: 'a', purchasedAt: '2026-06-01', total: 0, items: [item('Meat', 20), item('Milk', 1.5)] }),
    bill({ id: 'b', purchasedAt: '2026-06-08', total: 0, items: [item('Meat', 18), item('Milk', 1.6)] }),
    bill({ id: 'c', purchasedAt: '2026-06-15', total: 0, items: [item('Milk', 1.4)] }),
  ];

  it('ranks items by cumulative spend', () => {
    const top = topCosts(bills, 5);
    expect(top[0].name).toBe('Meat');
    expect(top[0].total).toBe(38);
  });

  it('ranks items by occurrence count', () => {
    const top = topRepeated(bills, 5);
    expect(top[0].name).toBe('Milk');
    expect(top[0].count).toBe(3);
  });

  it('counts the quantity (Menge) toward units bought', () => {
    const qtyItem: BillItem = { name: 'Joghurt Nature', normalizedName: 'joghurt nature', quantity: 4, unit: null, price: 12.4 };
    const top = topRepeated([bill({ id: 'y', purchasedAt: '2026-06-12', total: 12.4, items: [qtyItem] })], 5);
    expect(top[0].count).toBe(4); // 4 yogurts, not 1 line
    expect(top[0].total).toBe(12.4);
  });
});

describe('priceHistory', () => {
  it('orders most-recent-first and marks change vs the previous purchase', () => {
    const bills = [
      bill({ id: 'a', purchasedAt: '2026-06-01', total: 0, storeName: 'COOP', items: [item('Milk', 1.4)] }),
      bill({ id: 'b', purchasedAt: '2026-06-15', total: 0, storeName: 'COOP', items: [item('Milk', 1.6)] }),
    ];
    const hist = priceHistory(bills, 'milk');
    expect(hist.map((h) => [h.price, h.change])).toEqual([
      [1.6, 'up'],
      [1.4, null], // oldest entry has no prior to compare
    ]);
  });
});

describe('flagHighBills', () => {
  it('flags a bill well above the store average with enough history', () => {
    const bills = [
      bill({ id: '1', purchasedAt: '2026-05-01', total: 50 }),
      bill({ id: '2', purchasedAt: '2026-05-08', total: 48 }),
      bill({ id: '3', purchasedAt: '2026-05-15', total: 52 }),
      bill({ id: '4', purchasedAt: '2026-05-22', total: 140 }), // unusually high
    ];
    const flagged = flagHighBills(bills, { factor: 1.5, minPrior: 3 });
    expect(flagged.map((f) => f.billId)).toEqual(['4']);
  });

  it('does not flag a store with too little history', () => {
    const bills = [
      bill({ id: '1', purchasedAt: '2026-05-01', total: 50 }),
      bill({ id: '2', purchasedAt: '2026-05-22', total: 140 }),
    ];
    expect(flagHighBills(bills, { factor: 1.5, minPrior: 3 })).toEqual([]);
  });
});
