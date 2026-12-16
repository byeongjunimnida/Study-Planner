import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BackupMenu } from '../components/month/BackupMenu';
import { MonthCalendar } from '../components/month/MonthCalendar';
import { MonthGoals } from '../components/month/MonthGoals';
import { PendingSettlements } from '../components/month/PendingSettlements';
import { BookIcon, MoreIcon, NextIcon, PrevIcon } from '../components/common/Icons';
import { addMonths, formatMonth, isMonthKey, monthOf } from '../domain/month';
import { daySummary, formatDuration } from '../domain/stats';
import { useCategories, useCellsBetween } from '../state/data';
import { rememberPlace } from '../state/place';
import { useToday } from '../state/today';

/** 앱을 열면 처음 보이는 화면: 월간 캘린더 */
export function MonthPage() {
  const params = useParams();
  const today = useToday();
  const navigate = useNavigate();
  const month = isMonthKey(params.month) ? params.month : monthOf(today);
  const days = useCellsBetween(`${month}-01`, `${month}-31`);
  const categories = useCategories();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const study = useMemo(
    () => new Map(days.map((d) => [d.date, daySummary(d.cells, categories).study])),
    [days, categories],
  );
  const total = [...study.values()].reduce((a, b) => a + b, 0);
  useEffect(() => rememberPlace(`/month/${month}`), [month]);
  const go = (n: number) => navigate(`/month/${addMonths(month, n)}`, { replace: true });

  return (
    <div className="screen">
      <div className="month-page">
        <section className="month-card">
          <header>
            <button type="button" className="icon-button" aria-label="이전 달" onClick={() => go(-1)}><PrevIcon /></button>
            <h1>{formatMonth(month)}</h1>
            <button type="button" className="icon-button" aria-label="다음 달" onClick={() => go(1)}><NextIcon /></button>
            <button
              type="button" className="icon-button more" aria-label="메뉴"
              onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom }); }}
            >
              <MoreIcon />
            </button>
          </header>
          <MonthCalendar month={month} study={study} />
        </section>
        <aside className="month-side">
          <nav className="month-links">
            <Link className="button today-link" to={`/day/${today}`}><BookIcon />오늘 플래너</Link>
            <Link className="button" to="/archive">정산 보관함</Link>
          </nav>
          <PendingSettlements />
          <section className="month-card month-total">
            <h2>이번 달 공부 시간</h2>
            <strong>{formatDuration(total)}</strong>
          </section>
          <section className="month-card">
            <h2>월간 목표</h2>
            <MonthGoals key={month} month={month} />
          </section>
        </aside>
      </div>
      {menu && <BackupMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  );
}
