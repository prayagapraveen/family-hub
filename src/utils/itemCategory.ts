import type { Bill } from '../types/bill';
import { normalizeTitle } from './defaultEmojis';

// Offline, keyword-based classification of scanned bill items into spend
// categories. No paid model — a curated multilingual keyword map (EN + DE/Swiss,
// since receipts are mostly German here). Coverage is best-effort: unrecognised
// items fall to 'unknown' and are reported as a separate "uncategorised" slice
// rather than silently dropped.

export type FoodGroup =
  | 'greens'
  | 'fruits'
  | 'vegetables'
  | 'pulses'
  | 'dairy'
  | 'oil'
  | 'junk'
  | 'otherFood';
export type ItemCategory = FoodGroup | 'nonFood' | 'unknown';

export const FOOD_GROUPS: FoodGroup[] = [
  'greens',
  'fruits',
  'vegetables',
  'pulses',
  'dairy',
  'oil',
  'junk',
  'otherFood',
];

// Substring keywords (matched against the normalized name). Order of CHECK below
// sets precedence when a name could match more than one group.
const KEYWORDS: Record<Exclude<ItemCategory, 'unknown'>, string[]> = {
  junk: [
    'chip', 'crisp', 'chocolate', 'schokolade', 'schoggi', 'candy', 'sweet', 'süss', 'suess', 'bonbon',
    'cookie', 'keks', 'biscuit', 'guetzli', 'soda', 'cola', 'softdrink', 'limonade', 'energy drink',
    'ice cream', 'glace', 'speiseeis', 'cake', 'kuchen', 'torte', 'donut', 'wafer', 'waffel', 'snack',
    'gummi', 'haribo', 'pringles', 'popcorn', 'nachos', 'schokoriegel', 'riegel',
  ],
  greens: [
    'salad', 'salat', 'lettuce', 'spinach', 'spinat', 'kale', 'rocket', 'rucola', 'rukola', 'herb',
    'kräuter', 'kraeuter', 'basil', 'basilikum', 'parsley', 'petersilie', 'chard', 'mangold',
    'cabbage', 'kohl', 'nüsslisalat', 'lattich',
  ],
  fruits: [
    'apple', 'apfel', 'äpfel', 'aepfel', 'banana', 'banane', 'orange', 'arancia', 'berry', 'beere',
    'strawberr', 'erdbeer', 'grape', 'traube', 'lemon', 'zitrone', 'pear', 'birne', 'melon', 'melone',
    'peach', 'pfirsich', 'plum', 'pflaume', 'kiwi', 'mango', 'pineapple', 'ananas', 'cherry', 'kirsche',
    'frucht', 'fruit', 'avocado', 'blueberr', 'heidelbeer', 'himbeer', 'raspberr',
  ],
  vegetables: [
    'carrot', 'karotte', 'rüebli', 'rueebli', 'potato', 'kartoffel', 'onion', 'zwiebel', 'tomato',
    'tomate', 'pepper', 'paprika', 'cucumber', 'gurke', 'broccoli', 'brokkoli', 'cauliflower',
    'blumenkohl', 'zucchini', 'pumpkin', 'kürbis', 'kuerbis', 'bean', 'bohne', 'pea', 'erbse', 'corn',
    'mais', 'mushroom', 'pilz', 'champignon', 'garlic', 'knoblauch', 'aubergine', 'eggplant', 'gemüse',
    'gemuese', 'vegetable', 'lauch', 'leek', 'sellerie', 'radish', 'rettich', 'fenchel',
  ],
  dairy: [
    'milk', 'milch', 'cheese', 'käse', 'kaese', 'butter', 'yogurt', 'yoghurt', 'joghurt', 'jogurt',
    'yaourt', 'cream', 'sahne', 'rahm', 'quark', 'mozzarella', 'parmesan', 'kefir', 'curd', 'ricotta',
    'feta', 'mascarpone',
  ],
  oil: [
    'oil', 'öl', 'oel', 'olivenöl', 'olivenoel', 'olive oil', 'sunflower oil', 'sonnenblumenöl',
    'rapeseed oil', 'rapsöl', 'rapsoel', 'coconut oil', 'kokosöl', 'ghee',
  ],
  pulses: [
    'lentil', 'linse', 'chickpea', 'kichererbse', 'kidney bean', 'kidneybohne', 'black bean',
    'legume', 'hülsenfrüchte', 'huelsenfruechte', 'dal', 'dhal', 'soy', 'soja', 'tofu', 'edamame',
    'kichererbsen',
  ],
  otherFood: [
    'bread', 'brot', 'brötli', 'broetli', 'egg', 'eier', 'meat', 'fleisch', 'chicken', 'poulet',
    'hähnchen', 'haehnchen', 'beef', 'rind', 'pork', 'schwein', 'fish', 'fisch', 'pasta', 'nudel',
    'spaghetti', 'rice', 'reis', 'flour', 'mehl', 'sugar', 'zucker', 'coffee',
    'kaffee', 'tea', 'tee', 'water', 'wasser', 'juice', 'saft', 'ham', 'schinken', 'sausage', 'wurst',
    'honey', 'honig', 'salt', 'salz', 'flakes', 'müesli', 'muesli', 'cereal',
  ],
  nonFood: [
    'soap', 'seife', 'shampoo', 'detergent', 'waschmittel', 'spülmittel', 'spuelmittel', 'paper',
    'papier', 'toilet', 'wc', 'cleaner', 'reiniger', 'putzmittel', 'toothpaste', 'zahnpasta',
    'battery', 'batterie', 'tissue', 'taschentuch', 'sponge', 'schwamm', 'bag', 'tüte', 'tuete', 'sack',
    'foil', 'folie', 'candle', 'kerze', 'diaper', 'windel', 'deo', 'lotion', 'creme', 'kosmetik',
    'shaver', 'rasier', 'müllbeutel', 'muellbeutel', 'küchenrolle', 'kuechenrolle', 'servietten',
  ],
};

// Precedence: junk and greens before the broader fruit/veg/food buckets.
const CHECK: Exclude<ItemCategory, 'unknown'>[] = [
  'junk',
  'greens',
  'fruits',
  'pulses',
  'vegetables',
  'oil',
  'dairy',
  'nonFood',
  'otherFood',
];

// Commodities: brand-fragmented staples that should merge across brands inside
// the food-group breakdown (so "2 brands of oil" show as one "Oil" subtotal).
// Produce is intentionally absent — different fruits/veg stay as separate items.
interface Commodity {
  key: string;
  labelKey: string; // i18n key (commodity.*)
  keywords: string[];
}

const COMMODITIES: Commodity[] = [
  { key: 'yogurt', labelKey: 'commodity.yogurt', keywords: ['yogurt', 'yoghurt', 'joghurt', 'jogurt', 'yaourt'] },
  { key: 'cheese', labelKey: 'commodity.cheese', keywords: ['cheese', 'käse', 'kaese', 'mozzarella', 'parmesan', 'feta', 'ricotta', 'mascarpone'] },
  { key: 'butter', labelKey: 'commodity.butter', keywords: ['butter'] },
  { key: 'cream', labelKey: 'commodity.cream', keywords: ['cream', 'sahne', 'rahm', 'quark', 'kefir'] },
  { key: 'milk', labelKey: 'commodity.milk', keywords: ['milk', 'milch'] },
  { key: 'oil', labelKey: 'commodity.oil', keywords: ['oil', 'öl', 'oel'] },
  { key: 'bread', labelKey: 'commodity.bread', keywords: ['bread', 'brot', 'brötli', 'broetli'] },
  { key: 'rice', labelKey: 'commodity.rice', keywords: ['rice', 'reis'] },
  { key: 'pasta', labelKey: 'commodity.pasta', keywords: ['pasta', 'nudel', 'spaghetti'] },
  { key: 'eggs', labelKey: 'commodity.eggs', keywords: ['egg', 'eier'] },
  { key: 'coffee', labelKey: 'commodity.coffee', keywords: ['coffee', 'kaffee'] },
  { key: 'tea', labelKey: 'commodity.tea', keywords: ['tea', 'tee'] },
  { key: 'sugar', labelKey: 'commodity.sugar', keywords: ['sugar', 'zucker'] },
  { key: 'flour', labelKey: 'commodity.flour', keywords: ['flour', 'mehl'] },
  { key: 'juice', labelKey: 'commodity.juice', keywords: ['juice', 'saft'] },
  { key: 'water', labelKey: 'commodity.water', keywords: ['water', 'wasser'] },
  { key: 'ham', labelKey: 'commodity.ham', keywords: ['ham', 'schinken'] },
  { key: 'sausage', labelKey: 'commodity.sausage', keywords: ['sausage', 'wurst'] },
];

/**
 * The commodity an item rolls up to for the food-group breakdown. Brand-merged
 * staples return a stable key + i18n label; everything else falls back to its
 * own normalized name (label null → display the original item name), so distinct
 * produce stays distinct.
 */
export function commodityOf(name: string): { key: string; labelKey: string | null } {
  const n = normalizeTitle(name);
  for (const c of COMMODITIES) {
    if (c.keywords.some((kw) => n.includes(kw))) return { key: c.key, labelKey: c.labelKey };
  }
  return { key: n, labelKey: null };
}

/** Classify a scanned item name into a spend category (substring, case-insensitive). */
export function classifyItem(name: string): ItemCategory {
  const n = normalizeTitle(name);
  if (!n) return 'unknown';
  for (const cat of CHECK) {
    if (KEYWORDS[cat].some((kw) => n.includes(kw))) return cat;
  }
  return 'unknown';
}

export const isFood = (cat: ItemCategory): boolean => cat !== 'nonFood' && cat !== 'unknown';

export interface CategorySpend {
  food: number;
  nonFood: number;
  unknown: number;
  total: number; // food + nonFood + unknown (sum of item prices we could read)
  foodGroups: Record<FoodGroup, number>;
}

export interface CategoryItem {
  name: string; // display name (first-seen original item name)
  normalizedName: string; // commodity key, or the item's normalized name
  labelKey: string | null; // i18n key when merged into a commodity, else null
  count: number; // times purchased (quantity-aware, like "most bought")
  total: number; // cumulative spend
}

/**
 * Items within each food group, aggregated by normalized name. `count` is
 * quantity-aware (a line of qty 4 counts as 4) to match the "most bought" view.
 * Sorted by count, then spend, descending.
 */
export function categorizeFoodItems(bills: Bill[]): Record<FoodGroup, CategoryItem[]> {
  const maps: Record<FoodGroup, Map<string, CategoryItem>> = {
    greens: new Map(),
    fruits: new Map(),
    vegetables: new Map(),
    pulses: new Map(),
    dairy: new Map(),
    oil: new Map(),
    junk: new Map(),
    otherFood: new Map(),
  };
  for (const bill of bills) {
    for (const it of bill.items) {
      const cat = classifyItem(it.name);
      if (cat === 'nonFood' || cat === 'unknown') continue;
      // Roll brand variants of a staple up to a commodity; produce stays per-item.
      const { key, labelKey } = commodityOf(it.name);
      const units = Number.isInteger(it.quantity) && (it.quantity as number) > 0 ? (it.quantity as number) : 1;
      const m = maps[cat];
      const cur = m.get(key) ?? { name: it.name, normalizedName: key, labelKey, count: 0, total: 0 };
      cur.count += units;
      cur.total += typeof it.price === 'number' && it.price > 0 ? it.price : 0;
      m.set(key, cur);
    }
  }
  const out = {} as Record<FoodGroup, CategoryItem[]>;
  for (const g of FOOD_GROUPS) {
    out[g] = [...maps[g].values()].sort((a, b) => b.count - a.count || b.total - a.total);
  }
  return out;
}

/** Sum item prices into food / non-food / unknown and the food sub-groups. */
export function categorizeSpend(bills: Bill[]): CategorySpend {
  const out: CategorySpend = {
    food: 0,
    nonFood: 0,
    unknown: 0,
    total: 0,
    foodGroups: { greens: 0, fruits: 0, vegetables: 0, pulses: 0, dairy: 0, oil: 0, junk: 0, otherFood: 0 },
  };
  for (const bill of bills) {
    for (const it of bill.items) {
      if (typeof it.price !== 'number' || it.price <= 0) continue;
      const cat = classifyItem(it.name);
      out.total += it.price;
      if (cat === 'nonFood') out.nonFood += it.price;
      else if (cat === 'unknown') out.unknown += it.price;
      else {
        out.food += it.price;
        out.foodGroups[cat] += it.price;
      }
    }
  }
  return out;
}
