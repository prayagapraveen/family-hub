// Health tracker types. Framework-free so the stats helpers stay pure and
// unit-testable. Private metrics live under the owner; steps + opted-in
// snapshots live at family scope (see design D1).

export type MetricType = 'weight' | 'bp' | 'sugar';
export const METRIC_TYPES: MetricType[] = ['weight', 'bp', 'sugar'];

export type MetricSource = 'manual' | 'device';

// A single private reading (weight/BP/sugar), owner-scoped.
export interface HealthEntry {
  id: string;
  metricType: MetricType;
  value: number; // weight kg, BP systolic, sugar mg/dL
  valueSecondary: number | null; // BP diastolic; null otherwise
  unit: string; // 'kg' | 'mmHg' | 'mg/dL'
  at: string; // ISO datetime
  source: MetricSource;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// Per-user private profile.
export interface HealthProfile {
  height: number | null; // latest
  heightUnit: string; // 'cm'
  age: number | null;
  gender: string | null;
  heightHistory?: { value: number; at: string }[];
}

// Per-user, per-metric sharing preference (default all false).
export interface ShareHealth {
  weight: boolean;
  bp: boolean;
  sugar: boolean;
}

export const DEFAULT_SHARE_HEALTH: ShareHealth = { weight: false, bp: false, sugar: false };

// What gets published to sharedHealth/{familyId}/{ownerUid} when sharing is on —
// only the latest value(s) per shared type (+ a small weight series).
export interface SharedHealthSnapshot {
  ownerUid: string;
  weight?: { value: number; at: string; series?: { value: number; at: string }[] };
  bp?: { systolic: number; diastolic: number; at: string };
  sugar?: { value: number; at: string };
  updatedAt: string;
}

// A daily step count, family-scoped (one per member per day).
export interface StepEntry {
  id: string; // `${memberId}_${date}`
  memberId: string;
  date: string; // yyyy-MM-dd
  count: number;
  source: MetricSource;
}

export const UNIT_FOR: Record<MetricType, string> = { weight: 'kg', bp: 'mmHg', sugar: 'mg/dL' };
