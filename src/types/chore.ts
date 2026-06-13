// Chore Board & gamification types. Kept framework-free so the scoring,
// leaderboard, fairness, and badge utils stay pure and unit-testable.

export type ChoreCategory = 'cleaning' | 'cooking' | 'errands' | 'mental';
export type ChoreTaskType = 'physical' | 'mental';
export type ChoreFrequency = 'daily' | 'weekly';
export type ChoreLevel = 'low' | 'medium' | 'high'; // used for effort & pain

export const CHORE_CATEGORIES: ChoreCategory[] = ['cleaning', 'cooking', 'errands', 'mental'];
export const CHORE_FREQUENCIES: ChoreFrequency[] = ['daily', 'weekly'];
export const EFFORT_PAIN_LEVELS: ChoreLevel[] = ['low', 'medium', 'high'];

// Inputs that determine a chore's auto-calculated points.
export interface ChoreScoring {
  effort: ChoreLevel;
  painLevel: ChoreLevel;
  frequency: ChoreFrequency;
}

// A recurring chore definition, family-scoped.
export interface Chore extends ChoreScoring {
  id: string;
  familyId: string;
  name: string;
  category: ChoreCategory;
  taskType: ChoreTaskType;
  points: number; // auto-calculated from scoring; never hand-edited
  assigneeMemberId: string | null; // default owner (may be a login-less member)
  active: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// An immutable completion log entry. Snapshots keep history stable if the
// chore's points later change or the chore is deleted.
export interface ChoreCompletion {
  id: string;
  familyId: string;
  choreId: string;
  choreName: string; // snapshot
  category: ChoreCategory; // snapshot
  taskType: ChoreTaskType; // snapshot
  points: number; // snapshot
  memberId: string; // who did it / earns the points
  completedBy: string | null; // uid who logged it
  completedAt: string; // ISO datetime
  weekKey: string; // Monday of the week (reuses spendingInsights.weekKey)
  monthKey: string; // 'YYYY-MM'
}

// A family-defined reward redeemable with points.
export interface Reward {
  id: string;
  familyId: string;
  name: string;
  cost: number; // points
  active: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// A redemption record; spends from a member's wallet without touching rank/level.
export interface RewardRedemption {
  id: string;
  familyId: string;
  rewardId: string;
  rewardName: string; // snapshot
  memberId: string;
  cost: number; // snapshot
  redeemedBy: string | null;
  redeemedAt: string; // ISO datetime
}
