import { repo } from '../../db/repo';
import { formatDate } from '../../domain/date';
import type { Day } from '../../domain/types';
import { useToday } from '../../state/today';
import { AutoField } from '../common/AutoField';

const toInt = (s: string, max: number) => Math.min(max, Number.parseInt(s.replace(/\D/g, ''), 10) || 0);

export function DayHeader({ day }: { day: Day }) {
  const isToday = useToday() === day.date;
  const total = day.goalMinutes;
  const hours = Math.floor((total ?? 0) / 60);
  const minutes = (total ?? 0) % 60;
  const saveGoal = (h: number, m: number) => void repo.updateDay(day.date, { goalMinutes: h * 60 + m || null });

  return (
    <header className="day-header">
      <div className="cell-box">
        <span className="caption">DATE</span>
        <span className="date-text">{formatDate(day.date)}</span>
        {isToday && <span className="today-badge">오늘</span>}
      </div>
      <div className="cell-box goal">
        <span className="caption">오늘의 목표</span>
        <AutoField
          className="num" label="목표 시간" inputMode="numeric" placeholder="0"
          value={hours ? String(hours) : ''} onSave={(v) => saveGoal(toInt(v, 24), minutes)}
        />
        <span>H</span>
        <AutoField
          className="num" label="목표 분" inputMode="numeric" placeholder="0"
          value={minutes ? String(minutes) : ''} onSave={(v) => saveGoal(hours, toInt(v, 59))}
        />
        <span>M</span>
        <AutoField
          className="goal-text" label="목표 한 줄" placeholder="목표 한 줄"
          value={day.goalText} onSave={(goalText) => void repo.updateDay(day.date, { goalText })}
        />
      </div>
    </header>
  );
}
