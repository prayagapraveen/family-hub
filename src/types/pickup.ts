// Pickup scheduling types. Framework-free so the map-link helpers stay pure and
// unit-testable. A pickup is a single-instance, location-aware task with one
// explicit owner (no recurring series — assign whoever's convenient each time).

export type PickupDirection = 'pickup' | 'drop';
export type PickupStatus = 'pending' | 'done' | 'missed';

export const PICKUP_DIRECTIONS: PickupDirection[] = ['pickup', 'drop'];

// Structured, navigable location. All fields optional; a pickup may have just a
// typed name, or a pasted maps link, or coordinates extracted from that link.
export interface PickupLocation {
  name?: string;
  address?: string;
  lat?: number;
  lng?: number;
  mapLink?: string; // raw pasted Google/Apple Maps URL
}

export interface PickupTask {
  id: string;
  familyId: string;
  name: string;
  date: string; // ISO date yyyy-MM-dd
  time: string | null; // HH:mm, optional
  direction: PickupDirection;
  assigneeMemberId: string; // the one person responsible
  subjectMemberId: string | null; // who is picked up (a member)…
  subjectText: string | null; // …or free text (a package, etc.)
  labelId: string | null;
  location: PickupLocation | null;
  reminderMinutes: number | null; // stored only; firing deferred (see roadmap)
  notes: string | null;
  status: PickupStatus;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}
