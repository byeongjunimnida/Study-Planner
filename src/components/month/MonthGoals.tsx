import { useEffect, useState, type FocusEvent } from 'react';
import { newId } from '../../db/id';
import { repo } from '../../db/repo';
import type { MonthKey } from '../../domain/types';
import { useGoals } from '../../state/data';
import { AutoField } from '../common/AutoField';

/** 월간 목표. 빈 줄을 탭해 적으면 목표가 되고, 글을 지우면 사라진다. */
export function MonthGoals({ month }: { month: MonthKey }) {
  const goals = useGoals(month);
  const [draft, setDraft] = useState(newId);
  useEffect(() => void repo.pruneGoals(month), [month]);
  // 적던 빈 줄이 저장되면 같은 입력칸을 유지한 채 아래에 새 빈 줄을 만든다.
  if (goals?.some((g) => g.id === draft)) setDraft(newId());
  const rows = [...(goals ?? []).map((g) => ({ id: g.id, text: g.text })), { id: draft, text: '' }];

  const leave = (e: FocusEvent<HTMLElement>, id: string) => {
    if (id !== draft && !(e.target as HTMLInputElement).value.trim()) void repo.deleteGoal(id);
  };
  if (!goals) return null;
  return (
    <ul className="goal-list">
      {rows.map((g) => (
        <li key={g.id} className={g.id === draft ? 'draft' : ''} onBlur={(e) => leave(e, g.id)}>
          <span className="bullet" />
          <AutoField
            label={g.id === draft ? '새 월간 목표' : '월간 목표'} placeholder={g.id === draft ? '목표 추가' : undefined}
            value={g.text} onSave={(text) => void repo.saveGoal(month, g.id, text)}
          />
        </li>
      ))}
    </ul>
  );
}
