// Family wishlist types. Framework-free so the filter/sort/vote helpers stay
// pure and unit-testable.

export type WishCategory = 'vacation' | 'gift' | 'meals' | 'weekend' | 'general';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type WishPriority = 'low' | 'medium' | 'high';
export type WishStatus = 'new' | 'planned' | 'done' | 'dropped';

export const WISH_CATEGORIES: WishCategory[] = ['vacation', 'gift', 'meals', 'weekend', 'general'];
export const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
export const WISH_PRIORITIES: WishPriority[] = ['low', 'medium', 'high'];
export const WISH_STATUSES: WishStatus[] = ['new', 'planned', 'done', 'dropped'];

export const CATEGORY_EMOJI: Record<WishCategory, string> = {
  vacation: '🌍',
  gift: '🎁',
  meals: '🍳',
  weekend: '🎉',
  general: '🧩',
};

export const STATUS_EMOJI: Record<WishStatus, string> = {
  new: '🟡',
  planned: '🔵',
  done: '✅',
  dropped: '❌',
};

export interface Wish {
  id: string;
  familyId: string;
  memberId: string; // a member id, or ATTENDEE_ALL for "Everyone / Family"
  category: WishCategory;
  mealType: MealType | null; // only meaningful when category === 'meals'
  wish: string;
  priority: WishPriority | null;
  dateNeeded: string | null; // yyyy-MM-dd
  status: WishStatus;
  notes: string | null;
  link: string | null;
  votes: Record<string, true>; // keyed by voter auth uid
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}
