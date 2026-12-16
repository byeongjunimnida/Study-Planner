import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { DaySheet } from '../components/day/DaySheet';
import { DragGhost } from '../components/day/DragGhost';
import { Stage } from '../components/paper/Stage';
import { ExtendedPopup } from '../components/timeline/ExtendedPopup';
import { Toolbar } from '../components/toolbar/Toolbar';
import { repo } from '../db/repo';
import { addDays, isDateKey } from '../domain/date';
import type { DateKey } from '../domain/types';
import { useDay } from '../state/data';
import { clearHistory } from '../state/history';
import { getToday, useToday } from '../state/today';
import { paper } from '../styles/tokens';

export function DayPage() {
  const { date } = useParams();
  if (!isDateKey(date)) return <Navigate to={`/day/${getToday()}`} replace />;
  return <DayView key={date} date={date} />;
}

function DayView({ date }: { date: DateKey }) {
  const day = useDay(date);
  const today = useToday();
  const navigate = useNavigate();
  const [extended, setExtended] = useState<DateKey | null>(null);

  useEffect(() => {
    void repo.ensureDay(date);
    return clearHistory;
  }, [date]);

  const openExtended = (d: DateKey) => {
    // ▸로 다음날을 처음 열 때도 템플릿을 적용한 뒤 보여준다.
    void repo.ensureDay(d).then(() => setExtended(d));
  };
  const go = (d: DateKey) => navigate(`/day/${d}`, { replace: true });

  return (
    <div className="screen">
      <Toolbar
        left={
          <div className="tool-group">
            <button type="button" aria-label="이전 날" onClick={() => go(addDays(date, -1))}>‹</button>
            <button type="button" aria-pressed={date === today} onClick={() => go(getToday())}>오늘</button>
            <button type="button" aria-label="다음 날" onClick={() => go(addDays(date, 1))}>›</button>
          </div>
        }
        right={<Link className="button" to="/settings">설정</Link>}
      />
      <div className="workspace">
        <Stage width={paper.width} height={paper.height}>
          {(scale) => day && <DaySheet day={day} scale={scale} onOpenExtended={openExtended} />}
        </Stage>
        {extended && <ExtendedPopup date={extended} onClose={() => setExtended(null)} />}
      </div>
      <DragGhost />
    </div>
  );
}
