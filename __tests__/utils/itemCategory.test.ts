import { classifyItem, categorizeSpend, categorizeFoodItems, isFood } from '../../src/utils/itemCategory';
import type { Bill, BillItem } from '../../src/types/bill';

const item = (name: string, price: number | null): BillItem => ({
  name,
  normalizedName: name.toLowerCase(),
  quantity: 1,
  unit: null,
  price,
});

const bill = (items: BillItem[]): Bill => ({
  id: 'b',
  familyId: 'f',
  shopId: null,
  storeName: 'Migros',
  purchasedAt: '2026-06-10',
  total: items.reduce((s, i) => s + (i.price ?? 0), 0),
  currency: 'CHF',
  items,
  addedBy: null,
  createdAt: '',
  updatedAt: '',
});

describe('classifyItem', () => {
  it('classifies food groups including German/Swiss spellings', () => {
    expect(classifyItem('Apfel')).toBe('fruits');
    expect(classifyItem('Rüebli')).toBe('vegetables');
    expect(classifyItem('Kopfsalat')).toBe('greens');
    expect(classifyItem('Schokolade')).toBe('junk');
    expect(classifyItem('M-Classic Milch')).toBe('dairy');
    expect(classifyItem('Olivenöl')).toBe('oil');
    expect(classifyItem('Linsen')).toBe('pulses');
    expect(classifyItem('Brot')).toBe('otherFood');
  });

  it('classifies non-food and unknown', () => {
    expect(classifyItem('Waschmittel')).toBe('nonFood');
    expect(classifyItem('Zwischentotal')).toBe('unknown');
  });

  it('isFood reflects the grouping', () => {
    expect(isFood('fruits')).toBe(true);
    expect(isFood('nonFood')).toBe(false);
    expect(isFood('unknown')).toBe(false);
  });
});

describe('categorizeSpend', () => {
  it('sums item prices into food/non-food/unknown and food sub-groups', () => {
    const bills = [
      bill([item('Apfel', 3), item('Rüebli', 2), item('Schokolade', 5), item('Waschmittel', 8), item('Mystery', 4)]),
    ];
    const c = categorizeSpend(bills);
    expect(c.food).toBe(10); // 3 + 2 + 5
    expect(c.nonFood).toBe(8);
    expect(c.unknown).toBe(4);
    expect(c.total).toBe(22);
    expect(c.foodGroups.fruits).toBe(3);
    expect(c.foodGroups.vegetables).toBe(2);
    expect(c.foodGroups.junk).toBe(5);
  });

  it('skips items without a positive price', () => {
    const c = categorizeSpend([bill([item('Apfel', null), item('Banane', 2)])]);
    expect(c.total).toBe(2);
    expect(c.foodGroups.fruits).toBe(2);
  });
});

describe('categorizeFoodItems', () => {
  it('aggregates items per food group with quantity-aware counts', () => {
    const yog = (): BillItem => ({ name: 'Jogurt', normalizedName: 'jogurt', quantity: 4, unit: null, price: 8 });
    const apple = (): BillItem => ({ name: 'Apfel', normalizedName: 'apfel', quantity: 1, unit: null, price: 3 });
    const groups = categorizeFoodItems([bill([yog(), apple()]), bill([apple()])]);
    const fruits = groups.fruits;
    expect(fruits[0]).toMatchObject({ normalizedName: 'apfel', count: 2, total: 6 });
    // yogurt is "dairy" with quantity counted as 4
    expect(groups.dairy.find((i) => i.normalizedName === 'jogurt')).toMatchObject({ count: 4, total: 8 });
  });
});
