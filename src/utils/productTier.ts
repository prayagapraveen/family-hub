import type { BillItem, ProductTier } from '../types/bill';
import { normalizeTitle } from './defaultEmojis';

// Offline, keyword-based product-tier inference for fair price comparison.
// No paid model — a curated EN + DE/Swiss keyword set keyed off the store's
// budget / premium private labels. Anything without a marker defaults to
// `standard` (with low confidence, so the UI can invite a user correction).

export type TierConfidence = 'high' | 'low';

// Swiss + generic premium markers (organic / top lines).
const PREMIUM_KEYWORDS = [
  'bio',
  'organic',
  'naturaplan', // Coop organic
  'demeter',
  'm-bio',
  'migros bio',
  'oecoplan', // Coop eco
  'terrasuisse', // Migros higher-welfare line — treated as premium for MVP
  'premium',
  'feinste',
  'selection',
  'fine food',
];

// Swiss + generic budget markers (entry-price private labels).
const BUDGET_KEYWORDS = [
  'm-budget', // Migros budget
  'prix garantie', // Coop budget
  'prix garan',
  'prix g.',
  'budget',
  'clever', // Aldi
  'daily',
  'first price',
  'ja!',
  'ja ',
];

const includesAny = (haystack: string, needles: string[]): boolean =>
  needles.some((n) => haystack.includes(n));

/**
 * Infer a product tier from an item name. Premium / budget markers win (high
 * confidence); otherwise `standard` with low confidence.
 */
export function inferTier(name: string): { tier: ProductTier; confidence: TierConfidence } {
  const n = normalizeTitle(name);
  if (!n) return { tier: 'standard', confidence: 'low' };
  // Premium takes precedence: an organic budget line is rare; "bio" is the
  // stronger signal.
  if (includesAny(n, PREMIUM_KEYWORDS)) return { tier: 'premium', confidence: 'high' };
  if (includesAny(n, BUDGET_KEYWORDS)) return { tier: 'budget', confidence: 'high' };
  return { tier: 'standard', confidence: 'low' };
}

/** The tier actually used everywhere: a user override wins over inference. */
export function effectiveTier(item: Pick<BillItem, 'name' | 'tier'>): ProductTier {
  return item.tier ?? inferTier(item.name).tier;
}

export const PRODUCT_TIERS: ProductTier[] = ['budget', 'standard', 'premium'];
