import { Link } from 'react-router-dom';
import { monthGrid, studyLevel } from '../../domain/month';
import { formatDuration } from '../../domain/stats';
import type { DateKey, MonthKey } from '../../domain/types';
import { useToday } from '../../state/today';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 날짜마다 공부 시간과 농도를 보여준다. 탭하면 그날로 간다. */
export function MonthCalendar({ month, study }: { month: MonthKey; study: Map<DateKey, number> }) {
  const today = useToday();
  return (
    <div className="calendar">
      <div className="weekdays">{WEEKDAYS.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="calendar-grid">
        {monthGrid(month).flat().map((date, i) => {
          if (!date) return <span key={i} />;
          const minutes = study.get(date) ?? 0;
          return (
            <Link
              key={date} to={`/day/${date}`} className={`calendar-day ${date === today ? 'today' : ''}`}
              style={{ background: `var(--level-${studyLevel(minutes)})` }}
              aria-label={`${Number(date.slice(8))}일${minutes ? `, 공부 ${formatDuration(minutes)}` : ''}`}
            >
              <span className="day-number">{Number(date.slice(8))}</span>
              {minutes > 0 && <small>{formatDuration(minutes)}</small>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
