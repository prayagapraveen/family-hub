import { calcPoints } from '../../src/utils/chorePoints';
import { levelForPoints, progressToNext } from '../../src/utils/levels';
import {
  buildLeaderboard,
  filterByWindow,
  lifetimePoints,
  spendableBalance,
} from '../../src/utils/leaderboard';
import { categorySharePct, detectImbalance } from '../../src/utils/choreFairness';
import { badgesForMember } from '../../src/utils/badges';
import type { ChoreCompletion, RewardRedemption, ChoreCategory } from '../../src/types/chore';

const mk = (
  memberId: string,
  points: number,
  category: ChoreCategory,
  weekKey = '2026-06-08',
  monthKey = '2026-06',
): ChoreCompletion => ({
  id: Math.random().toString(36).slice(2),
  familyId: 'f',
  choreId: 'c',
  choreName: 'x',
  category,
  taskType: category === 'mental' ? 'mental' : 'physical',
  points,
  memberId,
  completedBy: 'u',
  completedAt: `${weekKey}T10:00:00.000Z`,
  weekKey,
  monthKey,
});

describe('calcPoints', () => {
  it('matches the spec example chores', () => {
    expect(calcPoints({ effort: 'low', painLevel: 'low', frequency: 'daily' })).toBe(5); // dishes
    expect(calcPoints({ effort: 'high', painLevel: 'high', frequency: 'weekly' })).toBe(15); // bathroom
    expect(calcPoints({ effort: 'high', painLevel: 'medium', frequency: 'weekly' })).toBe(12); // groceries
  });

  it('weights pain so mental load scores competitively despite low effort', () => {
    const mental = calcPoints({ effort: 'low', painLevel: 'high', frequency: 'weekly' });
    const lowAll = calcPoints({ effort: 'low', painLevel: 'low', frequency: 'weekly' });
    expect(mental).toBeGreaterThan(lowAll);
    expect(mental).toBeGreaterThanOrEqual(10);
  });
});

describe('levels', () => {
  it('maps points to levels by threshold', () => {
    expect(levelForPoints(0)).toBe(1);
    expect(levelForPoints(49)).toBe(1);
    expect(levelForPoints(50)).toBe(2);
    expect(levelForPoints(150)).toBe(3);
  });

  it('reports progress within a level', () => {
    const p = progressToNext(100); // level 2 band 50..150
    expect(p.level).toBe(2);
    expect(p.next).toBe(150);
    expect(p.fraction).toBeCloseTo(0.5, 5);
  });
});

describe('leaderboard', () => {
  const cs = [mk('a', 10, 'cleaning'), mk('a', 5, 'cooking'), mk('b', 15, 'errands')];

  it('ranks by points with shared ranks on ties', () => {
    const board = buildLeaderboard(cs);
    expect(board[0]).toMatchObject({ memberId: 'a', points: 15, rank: 1 }); // a=15 (2 done) > b=15 (1 done)
    expect(board[1]).toMatchObject({ memberId: 'b', points: 15 });
  });

  it('filters by window via snapshotted keys', () => {
    const all = [mk('a', 10, 'cleaning', '2026-06-08', '2026-06'), mk('a', 7, 'cleaning', '2026-05-25', '2026-05')];
    expect(filterByWindow(all, 'week', '2026-06-10')).toHaveLength(1);
    expect(filterByWindow(all, 'month', '2026-06-10')).toHaveLength(1);
    expect(filterByWindow(all, 'lifetime', '2026-06-10')).toHaveLength(2);
  });
});

describe('wallet vs lifetime', () => {
  const cs = [mk('a', 100, 'cleaning')];
  const redemptions: RewardRedemption[] = [
    { id: 'r', familyId: 'f', rewardId: 'rw', rewardName: 'Movie', memberId: 'a', cost: 40, redeemedBy: 'u', redeemedAt: '2026-06-09T00:00:00Z' },
  ];

  it('redeeming reduces spendable balance but not lifetime points', () => {
    expect(lifetimePoints(cs, 'a')).toBe(100);
    expect(spendableBalance(cs, redemptions, 'a')).toBe(60);
    // lifetime (used for level/leaderboard) is unchanged after redemption
    expect(lifetimePoints(cs, 'a')).toBe(100);
  });
});

describe('fairness & imbalance', () => {
  it('computes a member share of a category', () => {
    const cs = [mk('a', 30, 'cleaning'), mk('b', 10, 'cleaning')];
    expect(categorySharePct(cs, 'a', 'cleaning')).toBeCloseTo(0.75, 5);
  });

  it('flags a skewed week and clears a balanced one', () => {
    const skewed = [mk('a', 40, 'cleaning'), mk('b', 5, 'cooking')];
    expect(detectImbalance(skewed, 2).imbalanced).toBe(true);

    const balanced = [mk('a', 20, 'cleaning'), mk('b', 20, 'cooking')];
    expect(detectImbalance(balanced, 2).imbalanced).toBe(false);
  });

  it('does not flag below the minimum points or with one member', () => {
    expect(detectImbalance([mk('a', 5, 'cleaning')], 2).imbalanced).toBe(false);
    expect(detectImbalance([mk('a', 99, 'cleaning')], 1).imbalanced).toBe(false);
  });
});

describe('badges', () => {
  it('awards the invisible champion for mental-load history', () => {
    const cs = Array.from({ length: 10 }, () => mk('a', 12, 'mental'));
    expect(badgesForMember(cs, 'a')).toContain('invisibleChampion');
  });

  it('does not award unearned badges', () => {
    const cs = [mk('a', 12, 'mental')];
    expect(badgesForMember(cs, 'a')).not.toContain('invisibleChampion');
  });
});
