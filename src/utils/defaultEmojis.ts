import { Relationship } from '../types/family';

export const RELATIONSHIP_DEFAULT_EMOJI: Record<Relationship, string> = {
  [Relationship.SELF]: '🙋',
  [Relationship.SPOUSE]: '💑',
  [Relationship.CHILD]: '🧒',
  [Relationship.PARENT]: '👵',
  [Relationship.OTHER]: '🧑',
};

// Curated set for the picker. Ordered roughly: kids → teens → adults → elders → fun.
export const CURATED_EMOJIS: readonly string[] = [
  '👶', '🧒', '👦', '👧',
  '🧑', '👨', '👩', '🧔',
  '👨‍🦱', '👩‍🦱', '👨‍🦰', '👩‍🦰',
  '👴', '👵', '🧓', '👼',
  '👨‍🎓', '👩‍🎓', '👨‍⚕️', '👩‍⚕️',
  '🐶', '🐱', '🐰', '🦊',
];

export const normalizeTitle = (title: string): string =>
  title.trim().toLowerCase().replace(/\s+/g, ' ');

// Firestore doc ids must not contain `/` and have a 1500-byte limit; normalized
// titles are short and safe, but encode just in case the user enters a slash.
export const titleIdFor = (title: string): string =>
  encodeURIComponent(normalizeTitle(title));
