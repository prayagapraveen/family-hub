import type { ChoreScoring, ChoreLevel, ChoreFrequency } from '../types/chore';

// Auto-calculated chore points: points = effort + pain + cadence.
// Deterministic and explainable (spec constraint) and — crucially — there is NO
// manual override, so the number stays objective and can't itself become the
// argument. Weights are tuned so the spec's examples land in range:
//   Dishes (low effort, low pain, daily)      ≈ 5
//   Bathroom (high effort, high pain, weekly)  ≈ 15
//   Meal planning (med effort, high pain, wk)  ≈ 12   ← mental load via the pain axis

const EFFORT_PTS: Record<ChoreLevel, number> = { low: 2, medium: 4, high: 6 };
const PAIN_PTS: Record<ChoreLevel, number> = { low: 1, medium: 4, high: 7 };
const CADENCE_PTS: Record<ChoreFrequency, number> = { daily: 2, weekly: 2 };

/**
 * Calculate a chore's points from its scoring tags. Pure; the result is stored
 * on the chore and shown live before saving.
 */
export function calcPoints({ effort, painLevel, frequency }: ChoreScoring): number {
  return EFFORT_PTS[effort] + PAIN_PTS[painLevel] + CADENCE_PTS[frequency];
}
