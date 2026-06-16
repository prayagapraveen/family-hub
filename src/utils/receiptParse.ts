import type { ExtractedItem, ExtractedReceipt } from '../types/receipt';
import type { QuantityUnit } from '../types/shopping';

// Pure receipt-text → candidate-items heuristics. No OCR/Firebase imports, so this
// is fully unit-testable. It deliberately does NOT expand abbreviations — that is
// left to the review step (or a future cleanup model).

// Known store names → canonical display label (best-effort shop detection).
const KNOWN_SHOPS: Record<string, string> = {
  coop: 'COOP',
  migros: 'Migros',
  denner: 'Denner',
  aldi: 'Aldi',
  lidl: 'Lidl',
  ikea: 'IKEA',
  manor: 'Manor',
  spar: 'Spar',
  volg: 'Volg',
  landi: 'Landi',
};

// Single words that, when present as a whole token, mark a non-item line.
// Token (not substring) matching avoids false drops like "Mars Bar" or "Fondue".
const NON_ITEM_WORDS = new Set([
  'total', 'subtotal', 'zwischensumme', 'summe', 'saldo', 'betrag', 'tax', 'vat', 'mwst', 'tva',
  'iva', 'change', 'rückgeld', 'ruckgeld', 'cash', 'card', 'karte', 'visa', 'mastercard',
  'maestro', 'twint', 'balance', 'due', 'loyalty', 'points', 'punkte', 'punktestand', 'cumulus',
  'erhaltene', 'eft', 'buchung', 'rabatt', 'discount', 'rounding', 'rundung', 'thank', 'danke',
  'merci', 'receipt', 'quittung', 'beleg', 'tel', 'datum', 'uhr', 'cashier', 'kasse', 'filiale',
  'zwischentotal', 'bonuspunkte', 'bonus', 'pkt', 'umsatz', 'umsatzsteuer',
]);
// Substrings that mark a non-item line regardless of tokenization (URLs).
const NON_ITEM_SUBSTR = ['http', 'www'];
// A per-unit rate line (the weight × unit-price line under a weighed item),
// e.g. "0,540 kg x EUR/kg", "1,348 kg x 0,99 EUR/kg", "Fr. 2.50/kg". The slash
// immediately followed by a unit is the reliable signal; it never appears in a
// real product name (e.g. Aldi's "A-Zink/A-Zink" has no unit after the slash).
const RATE_LINE = /\/\s*(kg|g|gr|l|lt|ltr|ml|stk|stck|pcs|pc)\b/i;

// A line that is only a price (optionally with currency), e.g. "12.50", "CHF -2,00".
const PRICE_ONLY = /^\s*-?\s*(chf|fr\.?|eur|usd|\$|€)?\s*\d+[.,]\d{2}\s*(chf|fr\.?|eur|usd|\$|€)?\s*$/i;
// A trailing price to strip from an item line, e.g. "Bananas 2.30" → "Bananas".
const TRAILING_PRICE = /\s*-?\s*(chf|fr\.?|eur|usd|\$|€)?\s*\d+[.,]\d{2}\s*(chf|fr\.?|eur|usd|\$|€)?\s*$/i;
// A leading article/SKU code (a long run of digits), e.g. "760123 Milk" → "Milk".
const LEADING_CODE = /^\s*\d{4,}\s+/;
const HAS_LETTER = /[a-zA-ZÀ-ÿ]/;
// Masked card numbers ("XXXXXXXXXXXX1553") and long reference/barcode numbers.
const MASKED_CARD = /x{4,}/i;
const LONG_DIGITS = /\d{8,}/;
// A bare monetary amount, e.g. "12.50", "-2,00".
const AMOUNT = /-?\d+[.,]\d{2}/;
// All monetary amounts on a line (the last one is usually the line total).
const AMOUNT_ALL = /-?\d+[.,]\d{2}/g;
// A token that is purely a number (integer or decimal) — a numeric column.
const PURE_NUMBER = /^-?\d+([.,]\d+)?$/;
// A token shaped like a money amount (exactly 2 decimals), allowing a currency
// or punctuation prefix, e.g. "4.95", "·1.95", "-0,04". Marks where the price
// columns begin — unlike a plain number, which may be part of a product name
// ("Peperoni farbig 500") or the Menge column.
const MONEY_TOKEN = /^[^\d]*-?\d+[.,]\d{2}$/;
// A bare leading quantity printed before the name, e.g. "1 Lebensmittel" on a
// Bio Mago receipt. 1–3 digits then a non-digit word (longer runs are SKU codes
// handled by LEADING_CODE).
const LEADING_QTY = /^(\d{1,3})\s+(?=\D)/;
// Keywords that label the grand total (excluding sub-totals).
const TOTAL_WORDS = new Set(['total', 'summe', 'saldo', 'betrag', 'gesamt', 'gesamtbetrag', 'totale']);
// Dates: European "07.05.2026" / "07/05/26" (day first) and ISO "2026-05-07".
const DATE_DMY = /\b(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})\b/;
const DATE_ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/;
const pad2 = (n: number): string => String(n).padStart(2, '0');

// The first plausible date anywhere on the receipt, as ISO yyyy-MM-dd.
function detectDate(lines: string[]): string | null {
  for (const line of lines) {
    const iso = line.match(DATE_ISO);
    if (iso) {
      const y = +iso[1];
      const m = +iso[2];
      const d = +iso[3];
      if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    }
    const dmy = line.match(DATE_DMY);
    if (dmy) {
      const d = +dmy[1];
      const m = +dmy[2];
      let y = +dmy[3];
      if (y < 100) y += 2000;
      if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }
  return null;
}
// Quantity + unit anywhere in the line, e.g. "1.230 kg", "0,5 L", "500 ml".
// The number must start at a token boundary so pack sizes inside a product name
// (e.g. "Oreo 4x44g") are not mistaken for a quantity.
const QTY_UNIT = /(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|lt|ltr|l|stk|stck|pcs|pc|pkg|pk|pack)\b/i;
// Leading multiplier, e.g. "2 x Milk", "3x Eggs".
const LEADING_MULTIPLIER = /^(\d+)\s*[x×*]\s*(\S.*)$/i;

function mapUnit(raw: string): QuantityUnit | null {
  switch (raw.toLowerCase().replace(/[^a-z]/g, '')) {
    case 'kg':
      return 'kg';
    case 'g':
    case 'gr':
      return 'g';
    case 'l':
    case 'lt':
    case 'ltr':
      return 'L';
    case 'ml':
      return 'ml';
    case 'stk':
    case 'stck':
    case 'pc':
    case 'pcs':
      return 'pcs';
    case 'pack':
    case 'pk':
    case 'pkg':
      return 'pack';
    default:
      return null;
  }
}

const toNumber = (s: string): number => parseFloat(s.replace(',', '.'));

function isNonItem(line: string): boolean {
  if (PRICE_ONLY.test(line)) return true;
  if (!HAS_LETTER.test(line)) return true; // digits/punctuation only
  if (line.trim().startsWith('+')) return true; // bonus/points additions ("+3xPkt…")
  if (RATE_LINE.test(line)) return true; // per-unit rate line ("0,540 kg x EUR/kg")
  if (MASKED_CARD.test(line) || LONG_DIGITS.test(line)) return true; // card/reference/barcode
  const lower = line.toLowerCase();
  if (NON_ITEM_SUBSTR.some((s) => lower.includes(s))) return true;
  const tokens = lower.split(/[^a-zà-ÿ]+/).filter(Boolean);
  return tokens.some((t) => NON_ITEM_WORDS.has(t));
}

const HEADER_LINES = 6;

function shopTokenIn(line: string): string | null {
  const tokens = line.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
  for (const t of tokens) if (KNOWN_SHOPS[t]) return KNOWN_SHOPS[t];
  return null;
}

function detectShop(lines: string[]): string | null {
  for (const line of lines.slice(0, HEADER_LINES)) {
    const hit = shopTokenIn(line);
    if (hit) return hit;
  }
  return null;
}

function cleanName(s: string): string {
  return s
    .replace(TRAILING_PRICE, '')
    .replace(/[\s.,;:_·•*-]+$/g, '')
    .replace(/^[\s.,;:_·•*-]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Handles both layouts:
//   - simple:   "Bananas 2.30" / "2 x Milk 2.90" / "Apfelsaft 0,5 L 1.90"
//   - columnar: "Heidelbeeren 1 4.45 4.45 1"  (name, Menge, Preis, Total, #)
function parseItemLine(raw: string): ExtractedItem | null {
  let working = raw.replace(LEADING_CODE, '').trim();

  let quantity: number | null = null;
  let unit: QuantityUnit | null = null;

  // 1. Leading "N x" multiplier (e.g. "2 x Milk").
  const mult = working.match(LEADING_MULTIPLIER);
  if (mult) {
    quantity = toNumber(mult[1]);
    unit = 'pcs';
    working = mult[2];
  }

  // 1b. Bare leading quantity printed before the name (e.g. "1 Lebensmittel").
  if (quantity == null) {
    const lead = working.match(LEADING_QTY);
    if (lead) {
      quantity = toNumber(lead[1]);
      working = working.slice(lead[0].length);
    }
  }

  // 2. Explicit weight/volume unit anywhere (e.g. "1.2 kg", "0,5 L"). Ignore a
  //    zero quantity — that is a "# 0 L"-style tax/count column (the "L" is a
  //    Coop tax code, not litres), not a real measure.
  const um = working.match(QTY_UNIT);
  if (um && toNumber(um[1]) > 0) {
    if (quantity == null) {
      quantity = toNumber(um[1]);
      unit = mapUnit(um[2]);
    }
    working = (working.slice(0, um.index) + ' ' + working.slice((um.index ?? 0) + um[0].length)).trim();
  }

  // 3. Price = the LAST money amount on the line (the total column on columnar
  //    receipts; the only amount on simple ones).
  let price: number | null = null;
  const amounts = working.match(AMOUNT_ALL);
  if (amounts && amounts.length) price = toNumber(amounts[amounts.length - 1]);

  // 4. Split the name from the trailing numeric columns. The price columns start
  //    at the first money-shaped token ("4.95", "·1.95"); a product name may
  //    itself contain plain numbers ("Peperoni farbig 500", "Bio Branche Milch 5"),
  //    so we cut at the money column rather than at the first digit.
  const tokens = working.split(/\s+/).filter(Boolean);
  const priceIdx = tokens.findIndex((t) => MONEY_TOKEN.test(t));
  const moneyCount = tokens.filter((t) => MONEY_TOKEN.test(t)).length;
  let name: string;
  if (priceIdx > 0) {
    // A Menge column (a plain integer or a weight like "0.611") may sit between
    // the name and the first price — but only on a true columnar receipt, which
    // shows at least two money columns (Preis + Total). Stores like Aldi print
    // "NAME PRICE" with no Menge, so a trailing number there is part of the name.
    let nameEnd = priceIdx;
    const menge = tokens[priceIdx - 1];
    if (priceIdx >= 2 && moneyCount >= 2 && PURE_NUMBER.test(menge)) {
      if (quantity == null) quantity = toNumber(menge);
      nameEnd = priceIdx - 1;
    }
    name = tokens.slice(0, nameEnd).join(' ');
  } else if (priceIdx === 0) {
    name = '';
  } else {
    name = tokens.join(' '); // no price column (e.g. "Water" after the unit was stripped)
  }
  if (!name) name = working.replace(/[\d.,%]+/g, ' ');

  name = cleanName(name);
  if (!HAS_LETTER.test(name) || name.length < 2) return null;
  return {
    name,
    quantity: quantity != null && !Number.isNaN(quantity) ? quantity : null,
    unit,
    price: price != null && !Number.isNaN(price) ? price : null,
  };
}

// The grand total: the largest amount on a line labelled total/summe/…,
// excluding sub-total lines. Null when none is found.
function detectTotal(lines: string[]): number | null {
  let best: number | null = null;
  for (const line of lines) {
    const tokens = line.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
    if (tokens.includes('subtotal') || tokens.includes('zwischensumme')) continue;
    if (!tokens.some((t) => TOTAL_WORDS.has(t))) continue;
    const amt = line.match(AMOUNT);
    if (!amt) continue;
    const value = toNumber(amt[0]);
    if (!Number.isNaN(value) && (best == null || value > best)) best = value;
  }
  return best;
}

/**
 * Turn raw receipt text (from OCR or a PDF text layer) into a best-effort
 * `{ shopName, items[] }`. Pure and deterministic.
 */
export function parseReceiptText(text: string): ExtractedReceipt {
  const lines = (text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const shopName = detectShop(lines);

  // Items live above the grand-total line. Everything after it (payment, card
  // number, loyalty points, tax, reference numbers, footer) is ignored.
  let stopIndex = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const tokens = lines[i].toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
    if (tokens.includes('subtotal') || tokens.includes('zwischensumme') || tokens.includes('zwischentotal')) continue;
    if (tokens.some((t) => TOTAL_WORDS.has(t)) && AMOUNT.test(lines[i])) {
      stopIndex = i;
      break;
    }
  }

  const items: ExtractedItem[] = [];
  lines.forEach((line, idx) => {
    if (idx >= stopIndex) return; // stop reading after the total
    if (isNonItem(line)) return;
    // In the header region, drop store-name lines and pure-text lines (branch,
    // address, column headers) — real items there would carry a number.
    if (idx < HEADER_LINES && (shopTokenIn(line) || !/\d/.test(line))) return;
    const item = parseItemLine(line);
    // Drop zero/negative-amount lines (free-item markers, discounts) — keep
    // items with no detected price (still a valid name to review).
    if (item && (item.price == null || item.price > 0)) items.push(item);
  });

  const total = detectTotal(lines);
  // Validation: no single item can cost more than the whole bill — drops
  // mis-read lines like bonus points ("+3xPkt … 60.45" on a 20.15 bill).
  const validItems =
    total != null ? items.filter((it) => it.price == null || it.price <= total + 0.001) : items;

  return { shopName, items: validItems, total, date: detectDate(lines) };
}
