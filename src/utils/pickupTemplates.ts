import type { PickupTask, PickupDirection } from '../types/pickup';
import { locationLabel } from './mapLink';

// Quick-start templates so the common pickup is a few taps. `nameKey` resolves
// through i18n; `name` is the English fallback.
export interface PickupTemplate {
  key: string;
  nameKey: string;
  name: string;
  direction: PickupDirection;
}

export const PICKUP_TEMPLATES: PickupTemplate[] = [
  { key: 'school', nameKey: 'pickups.tmpl_school', name: 'School pickup', direction: 'pickup' },
  { key: 'airport', nameKey: 'pickups.tmpl_airport', name: 'Airport pickup', direction: 'pickup' },
  { key: 'grocery', nameKey: 'pickups.tmpl_grocery', name: 'Grocery pickup', direction: 'pickup' },
  { key: 'activity', nameKey: 'pickups.tmpl_activity', name: 'Activity pickup', direction: 'pickup' },
  { key: 'package', nameKey: 'pickups.tmpl_package', name: 'Collect package', direction: 'pickup' },
  { key: 'dropClass', nameKey: 'pickups.tmpl_dropClass', name: 'Drop to class', direction: 'drop' },
];

/**
 * Distinct recently-used locations from existing pickups, most-recent first.
 * Pure — no new storage; derived from the live pickup list.
 */
export function recentLocations(pickups: PickupTask[], limit = 6) {
  const seen = new Set<string>();
  const out: NonNullable<PickupTask['location']>[] = [];
  const sorted = [...pickups].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  for (const p of sorted) {
    if (!p.location) continue;
    const key = locationLabel(p.location).toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(p.location);
    if (out.length >= limit) break;
  }
  return out;
}
