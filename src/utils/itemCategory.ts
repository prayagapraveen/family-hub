import type { Bill } from '../types/bill';
import { normalizeTitle } from './defaultEmojis';

// Offline, keyword-based classification of scanned bill items into spend
// categories. No paid model — a curated multilingual keyword map (EN + DE/Swiss,
// since receipts are mostly German here). Coverage is best-effort: unrecognised
// items fall to 'unknown' and are reported as a separate "uncategorised" slice
// rather than silently dropped.

export type FoodGroup = 'greens' | 'fruits' | 'vegetables' | 'junk' | 'otherFood';
export type ItemCategory = FoodGroup | 'nonFood' | 'unknown';

export const FOOD_GROUPS: FoodGroup[] = ['greens', 'fruits', 'vegetables', 'junk', 'otherFood'];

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
  otherFood: [
    'milk', 'milch', 'bread', 'brot', 'brötli', 'broetli', 'egg', 'eier', 'cheese', 'käse', 'kaese',
    'butter', 'yogurt', 'joghurt', 'jogurt', 'yaourt', 'meat', 'fleisch', 'chicken', 'poulet',
    'hähnchen', 'haehnchen', 'beef', 'rind', 'pork', 'schwein', 'fish', 'fisch', 'pasta', 'nudel',
    'spaghetti', 'rice', 'reis', 'flour', 'mehl', 'sugar', 'zucker', 'oil', 'öl', 'oel', 'coffee',
    'kaffee', 'tea', 'tee', 'water', 'wasser', 'juice', 'saft', 'ham', 'schinken', 'sausage', 'wurst',
    'cream', 'sahne', 'rahm', 'honey', 'honig', 'salt', 'salz', 'flakes', 'müesli', 'muesli', 'cereal',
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
const CHECK: Exclude<ItemCategory, 'unknown'>[] = ['junk', 'greens', 'fruits', 'vegetables', 'nonFood', 'otherFood'];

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

/** Sum item prices into food / non-food / unknown and the food sub-groups. */
export function categorizeSpend(bills: Bill[]): CategorySpend {
  const out: CategorySpend = {
    food: 0,
    nonFood: 0,
    unknown: 0,
    total: 0,
    foodGroups: { greens: 0, fruits: 0, vegetables: 0, junk: 0, otherFood: 0 },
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
