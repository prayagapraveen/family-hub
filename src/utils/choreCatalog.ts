import type { ChoreCategory, ChoreTaskType, ChoreFrequency, ChoreLevel } from '../types/chore';
import { calcPoints } from './chorePoints';

// Curated seed chores offered on an empty board. Spans all four categories and
// — per the core ask — explicitly includes invisible "mental load" work, priced
// fairly via the pain axis (see chorePoints). `nameKey` resolves through i18n;
// `name` is the English fallback.

export interface CatalogChore {
  nameKey: string;
  name: string;
  category: ChoreCategory;
  taskType: ChoreTaskType;
  frequency: ChoreFrequency;
  effort: ChoreLevel;
  painLevel: ChoreLevel;
}

export const CHORE_CATALOG: CatalogChore[] = [
  // Cleaning
  { nameKey: 'choreCatalog.dishes', name: 'Dishes', category: 'cleaning', taskType: 'physical', frequency: 'daily', effort: 'low', painLevel: 'low' },
  { nameKey: 'choreCatalog.bathroom', name: 'Clean bathroom', category: 'cleaning', taskType: 'physical', frequency: 'weekly', effort: 'high', painLevel: 'high' },
  { nameKey: 'choreCatalog.vacuum', name: 'Vacuum / floors', category: 'cleaning', taskType: 'physical', frequency: 'weekly', effort: 'medium', painLevel: 'medium' },
  { nameKey: 'choreCatalog.laundry', name: 'Laundry (full cycle)', category: 'cleaning', taskType: 'physical', frequency: 'daily', effort: 'medium', painLevel: 'medium' },
  { nameKey: 'choreCatalog.trash', name: 'Take out trash / recycling', category: 'cleaning', taskType: 'physical', frequency: 'daily', effort: 'low', painLevel: 'medium' },
  { nameKey: 'choreCatalog.tidy', name: 'Tidy common areas', category: 'cleaning', taskType: 'physical', frequency: 'daily', effort: 'low', painLevel: 'low' },
  // Cooking
  { nameKey: 'choreCatalog.cookDinner', name: 'Cook dinner', category: 'cooking', taskType: 'physical', frequency: 'daily', effort: 'medium', painLevel: 'medium' },
  { nameKey: 'choreCatalog.packLunch', name: 'Pack lunches', category: 'cooking', taskType: 'physical', frequency: 'daily', effort: 'low', painLevel: 'medium' },
  // Errands
  { nameKey: 'choreCatalog.groceries', name: 'Grocery shopping', category: 'errands', taskType: 'physical', frequency: 'weekly', effort: 'high', painLevel: 'medium' },
  { nameKey: 'choreCatalog.schoolRun', name: 'School run / drop-off', category: 'errands', taskType: 'physical', frequency: 'daily', effort: 'medium', painLevel: 'medium' },
  // Mental load (invisible work — priced via high pain)
  { nameKey: 'choreCatalog.mealPlan', name: 'Plan the week’s meals', category: 'mental', taskType: 'mental', frequency: 'weekly', effort: 'medium', painLevel: 'high' },
  { nameKey: 'choreCatalog.bills', name: 'Pay the bills', category: 'mental', taskType: 'mental', frequency: 'weekly', effort: 'low', painLevel: 'high' },
  { nameKey: 'choreCatalog.appointments', name: 'Book / remember appointments', category: 'mental', taskType: 'mental', frequency: 'weekly', effort: 'low', painLevel: 'high' },
  { nameKey: 'choreCatalog.schedule', name: 'Manage the family schedule', category: 'mental', taskType: 'mental', frequency: 'weekly', effort: 'medium', painLevel: 'high' },
];

// Convenience: a catalog entry with its computed points (for previews).
export const catalogWithPoints = () =>
  CHORE_CATALOG.map((c) => ({ ...c, points: calcPoints(c) }));
