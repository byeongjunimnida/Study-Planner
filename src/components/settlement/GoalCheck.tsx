import { repo } from '../../db/repo';
import type { MonthKey, MonthlyGoal } from '../../domain/types';
import { useGoals } from '../../state/data';

const RESULTS: { key: NonNullable<MonthlyGoal['result']>; mark: string; name: string }[] = [
  { key: 'done', mark: '✓', name: '완료' }, { key: 'partial', mark: '△', name: '일부' }, { key: 'failed', mark: '✗', name: '못 함' },
];

/** 월간 목표마다 ✓ / △ / ✗. 고른 것을 다시 누르면 지워진다. */
export function GoalCheck({ month }: { month: MonthKey }) {
  const goals = useGoals(month)?.filter((g) => g.text.trim());
  if (!goals) return null;
  if (!goals.length) return <p className="story-empty">적어 둔 월간 목표가 없어요</p>;
  return (
    <ul className="goal-check">
      {goals.map((g) => (
        <li key={g.id}>
          <span className="grow">{g.text}</span>
          {RESULTS.map((r) => (
            <button
              key={r.key} type="button" className="icon-button" aria-label={`${g.text} ${r.name}`} aria-pressed={g.result === r.key}
              onClick={() => void repo.setGoalResult(g.id, g.result === r.key ? null : r.key)}
            >
              {r.mark}
            </button>
          ))}
        </li>
      ))}
    </ul>
  );
}
