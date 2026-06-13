import { normalizeTitle } from './defaultEmojis';
import type { Language } from '../i18n';

// Phase B: a small, bundled, offline dictionary that translates common scanned
// grocery item names between the five supported languages. There is no API or
// ML here — just a static lookup. Coverage is intentionally limited to common
// staples; unknown items simply get no translation (see translateItemName).
//
// Each entry holds the word in every language we have a form for. A reverse
// index (built once at module load) maps every normalized form back to its
// entry and the language it belongs to, so a scanned token in any language can
// be matched and rendered in the user's chosen language.

interface DictEntry {
  en?: string;
  de?: string;
  fr?: string;
  it?: string;
  es?: string;
  // Extra spelling variants that map to this entry (e.g. Swiss "Jogurt" for
  // German "Joghurt"). Each carries the language it should count as, so the
  // same-language suppression still works.
  aliases?: { form: string; lang: Language }[];
}

// Display forms (properly cased). ~40 common grocery staples — grow as needed.
const ENTRIES: DictEntry[] = [
  { en: 'Milk', de: 'Milch', fr: 'Lait', it: 'Latte', es: 'Leche' },
  { en: 'Bread', de: 'Brot', fr: 'Pain', it: 'Pane', es: 'Pan' },
  { en: 'Eggs', de: 'Eier', fr: 'Œufs', it: 'Uova', es: 'Huevos' },
  { en: 'Butter', de: 'Butter', fr: 'Beurre', it: 'Burro', es: 'Mantequilla' },
  { en: 'Cheese', de: 'Käse', fr: 'Fromage', it: 'Formaggio', es: 'Queso' },
  { en: 'Water', de: 'Wasser', fr: 'Eau', it: 'Acqua', es: 'Agua' },
  { en: 'Coffee', de: 'Kaffee', fr: 'Café', it: 'Caffè', es: 'Café' },
  { en: 'Tea', de: 'Tee', fr: 'Thé', it: 'Tè', es: 'Té' },
  { en: 'Sugar', de: 'Zucker', fr: 'Sucre', it: 'Zucchero', es: 'Azúcar' },
  { en: 'Salt', de: 'Salz', fr: 'Sel', it: 'Sale', es: 'Sal' },
  { en: 'Flour', de: 'Mehl', fr: 'Farine', it: 'Farina', es: 'Harina' },
  { en: 'Rice', de: 'Reis', fr: 'Riz', it: 'Riso', es: 'Arroz' },
  { en: 'Pasta', de: 'Nudeln', fr: 'Pâtes', it: 'Pasta', es: 'Pasta' },
  { en: 'Oil', de: 'Öl', fr: 'Huile', it: 'Olio', es: 'Aceite' },
  { en: 'Chicken', de: 'Hähnchen', fr: 'Poulet', it: 'Pollo', es: 'Pollo' },
  { en: 'Beef', de: 'Rindfleisch', fr: 'Bœuf', it: 'Manzo', es: 'Carne de res' },
  { en: 'Pork', de: 'Schweinefleisch', fr: 'Porc', it: 'Maiale', es: 'Cerdo' },
  { en: 'Fish', de: 'Fisch', fr: 'Poisson', it: 'Pesce', es: 'Pescado' },
  { en: 'Apple', de: 'Apfel', fr: 'Pomme', it: 'Mela', es: 'Manzana' },
  { en: 'Apples', de: 'Äpfel', fr: 'Pommes', it: 'Mele', es: 'Manzanas' },
  { en: 'Banana', de: 'Banane', fr: 'Banane', it: 'Banana', es: 'Plátano' },
  { en: 'Bananas', de: 'Bananen', fr: 'Bananes', it: 'Banane', es: 'Plátanos' },
  { en: 'Orange', de: 'Orange', fr: 'Orange', it: 'Arancia', es: 'Naranja' },
  { en: 'Tomato', de: 'Tomate', fr: 'Tomate', it: 'Pomodoro', es: 'Tomate' },
  { en: 'Tomatoes', de: 'Tomaten', fr: 'Tomates', it: 'Pomodori', es: 'Tomates' },
  { en: 'Potato', de: 'Kartoffel', fr: 'Pomme de terre', it: 'Patata', es: 'Patata' },
  { en: 'Potatoes', de: 'Kartoffeln', fr: 'Pommes de terre', it: 'Patate', es: 'Patatas' },
  { en: 'Onion', de: 'Zwiebel', fr: 'Oignon', it: 'Cipolla', es: 'Cebolla' },
  { en: 'Carrot', de: 'Karotte', fr: 'Carotte', it: 'Carota', es: 'Zanahoria' },
  { en: 'Carrots', de: 'Karotten', fr: 'Carottes', it: 'Carote', es: 'Zanahorias', aliases: [{ form: 'Rüebli', lang: 'de' }] },
  { en: 'Salad', de: 'Salat', fr: 'Salade', it: 'Insalata', es: 'Ensalada' },
  { en: 'Yogurt', de: 'Joghurt', fr: 'Yaourt', it: 'Yogurt', es: 'Yogur', aliases: [{ form: 'Jogurt', lang: 'de' }] },
  { en: 'Cream', de: 'Sahne', fr: 'Crème', it: 'Panna', es: 'Nata' },
  { en: 'Chocolate', de: 'Schokolade', fr: 'Chocolat', it: 'Cioccolato', es: 'Chocolate' },
  { en: 'Juice', de: 'Saft', fr: 'Jus', it: 'Succo', es: 'Zumo' },
  { en: 'Beer', de: 'Bier', fr: 'Bière', it: 'Birra', es: 'Cerveza' },
  { en: 'Wine', de: 'Wein', fr: 'Vin', it: 'Vino', es: 'Vino' },
  { en: 'Honey', de: 'Honig', fr: 'Miel', it: 'Miele', es: 'Miel' },
  { en: 'Ham', de: 'Schinken', fr: 'Jambon', it: 'Prosciutto', es: 'Jamón' },
  { en: 'Soap', de: 'Seife', fr: 'Savon', it: 'Sapone', es: 'Jabón' },
];

const SUPPORTED: Language[] = ['en', 'de', 'fr', 'it', 'es'];

// normalized form -> { entryIndex, lang }. Built once. If the same normalized
// form appears in two languages (e.g. "café" in fr & es), the first wins; the
// same-language guard in translateItemName collapses most such no-ops anyway.
const REVERSE_INDEX: Map<string, { entryIndex: number; lang: Language }> = (() => {
  const map = new Map<string, { entryIndex: number; lang: Language }>();
  const add = (form: string | undefined, entryIndex: number, lang: Language) => {
    if (!form) return;
    const key = normalizeTitle(form);
    if (!map.has(key)) map.set(key, { entryIndex, lang });
  };
  ENTRIES.forEach((entry, entryIndex) => {
    for (const lang of SUPPORTED) add(entry[lang], entryIndex, lang);
    for (const alias of entry.aliases ?? []) add(alias.form, entryIndex, alias.lang);
  });
  return map;
})();

export interface ItemTranslation {
  text: string; // the item name in the target language (display-cased)
  sourceLang: Language; // the language the scanned name was matched in
}

// Receipts wrap the dictionary word in brand prefixes / descriptors
// ("M-Classic Jogurt", "Bio Vollmilch", "Pommes-Frites"). Split on spaces and
// common separators so a known word inside the line can still be matched.
const tokenize = (s: string): string[] => s.split(/[\s\-./,]+/).filter(Boolean);

/**
 * Translate a scanned bill item name into `targetLang` using only the bundled
 * dictionary. Returns `null` (no translation shown) when:
 *  - no word in the item is in the dictionary,
 *  - the match is already in the user's language (matched source === target), or
 *  - the matched entry has no form for the target language.
 * Matching is case/whitespace-insensitive (same normalization as normalizedName)
 * and tries the whole name first, then each word (so brand prefixes don't block).
 */
export function translateItemName(name: string, targetLang: Language): ItemTranslation | null {
  const normalized = normalizeTitle(name);
  let hit = REVERSE_INDEX.get(normalized);
  if (!hit) {
    for (const token of tokenize(normalized)) {
      const tokenHit = REVERSE_INDEX.get(token);
      if (tokenHit) {
        hit = tokenHit;
        break;
      }
    }
  }
  if (!hit) return null;
  if (hit.lang === targetLang) return null;
  const text = ENTRIES[hit.entryIndex][targetLang];
  if (!text) return null;
  return { text, sourceLang: hit.lang };
}
