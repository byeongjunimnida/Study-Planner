import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { DaySheet } from '../components/day/DaySheet';
import { DragGhost } from '../components/day/DragGhost';
import { CalendarIcon, GearIcon, LockIcon, NextIcon, PrevIcon, UnlockIcon } from '../components/common/Icons';
import { Stage } from '../components/paper/Stage';
import { ExtendedPopup } from '../components/timeline/ExtendedPopup';
import { Toolbar } from '../components/toolbar/Toolbar';
import { ReviewSheet } from '../components/week/ReviewSheet';
import { repo } from '../db/repo';
import { isDateKey, weekStart } from '../domain/date';
import { monthOf } from '../domain/month';
import { pageKey, pagePath, turnPage, visiblePages, type PlannerPage as Page } from '../domain/pages';
import type { DateKey } from '../domain/types';
import { useSwipe } from '../input/useSwipe';
import { useZoom } from '../input/useZoom';
import { useDay, useWeek } from '../state/data';
import { clearHistory } from '../state/history';
import { rememberPlace, useLandscape } from '../state/place';
import { useToday } from '../state/today';
import { setTools } from '../state/tools';
import { toggleZoomLock, useZoomLock } from '../state/zoomLock';
import { paper, spreadWidth } from '../styles/tokens';

/** 하루 페이지와 한 주 총평. 세로는 한 장, 가로는 펼친 두 장 */
export function PlannerPage({ kind }: { kind: Page['kind'] }) {
  const { date } = useParams();
  if (!isDateKey(date)) return <Navigate to="/" replace />;
  if (kind === 'review' && weekStart(date) !== date) return <Navigate to={`/review/${weekStart(date)}`} replace />;
  return <PlannerView page={kind === 'day' ? { kind, date } : { kind, monday: date }} />;
}

function PlannerView({ page }: { page: Page }) {
  const navigate = useNavigate();
  const spread = useLandscape();
  const pages = visiblePages(page, spread);
  const keys = pages.map(pageKey);
  const view = keys.join();
  const workspace = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const zoomLocked = useZoomLock();
  const zoom = useZoom(workspace, sheet, zoomLocked, view);
  const [direction, setDirection] = useState<0 | 1 | -1>(0);
  const [extended, setExtended] = useState<{ date: DateKey; page: string } | null>(null);
  const path = pagePath(page);

  useEffect(() => rememberPlace(path), [path]);
  useEffect(() => {
    for (const p of visiblePages(page, spread)) void (p.kind === 'day' ? repo.ensureDay(p.date) : repo.ensureWeek(p.monday));
    return () => {
      setExtended(null);
      clearHistory();
      setTools({ taskId: null });
    };
  }, [view]);

  const turn = (d: 1 | -1) => {
    if (extended) return;
    setDirection(d);
    navigate(pagePath(turnPage(page, spread, d)), { replace: true });
  };
  // 종이가 커진 동안 한 손가락은 종이를 옮기는 데 쓴다.
  useSwipe(workspace, (d) => { if (zoom === 1) turn(d); });

  const today = useToday();
  const goToday = () => {
    setDirection((page.kind === 'day' ? page.date : page.monday) < today ? 1 : -1);
    navigate(`/day/${today}`, { replace: true });
  };

  const openExtended = (date: DateKey, from: string) => {
    // ▸로 다음날을 처음 열 때도 템플릿을 적용한 뒤 보여준다.
    void repo.ensureDay(date).then(() => setExtended({ date, page: from }));
  };
  const first = pages[0]!;
  const month = monthOf(page.kind === 'day' ? page.date : first.kind === 'day' ? first.date : page.monday);

  return (
    <div className="screen">
      <Toolbar
        pages={keys}
        left={<Link className="button icon-button" aria-label="캘린더로" to={`/month/${month}`}><CalendarIcon /></Link>}
        right={(
          <>
            <button type="button" className="today-button" disabled={keys.includes(today)} onClick={goToday}>오늘</button>
            <button type="button" className="zoom-lock" aria-label="확대 잠금" aria-pressed={zoomLocked} onClick={toggleZoomLock}>
              {zoomLocked ? <LockIcon /> : <UnlockIcon />}확대
            </button>
            <Link className="button icon-button" aria-label="설정" to="/settings"><GearIcon /></Link>
          </>
        )}
      />
      <div className="workspace" ref={workspace}>
        <div className="zoom-layer" ref={sheet}>
          <Stage key={view} className={direction ? (direction > 0 ? 'turn-next' : 'turn-prev') : ''} sheetClass={spread ? 'spread' : ''} width={spread ? spreadWidth : paper.width} height={paper.height}>
            {(scale) => pages.map((p) => (p.kind === 'day'
              ? <DayPane key={p.date} date={p.date} scale={scale * zoom} onOpenExtended={openExtended} />
              : <ReviewPane key={p.monday} monday={p.monday} scale={scale * zoom} />))}
          </Stage>
        </div>
        <button type="button" className="edge-button prev" aria-label="이전 장" onClick={() => turn(-1)}><PrevIcon /></button>
        <button type="button" className="edge-button next" aria-label="다음 장" onClick={() => turn(1)}><NextIcon /></button>
        {extended && <ExtendedPopup date={extended.date} page={extended.page} onClose={() => setExtended(null)} />}
      </div>
      <DragGhost />
    </div>
  );
}

function DayPane({ date, scale, onOpenExtended }: { date: DateKey; scale: number; onOpenExtended: (date: DateKey, page: string) => void }) {
  const day = useDay(date);
  return <div className="pane">{day && <DaySheet day={day} scale={scale} onOpenExtended={onOpenExtended} />}</div>;
}

function ReviewPane({ monday, scale }: { monday: DateKey; scale: number }) {
  const week = useWeek(monday);
  return <div className="pane">{week && <ReviewSheet week={week} scale={scale} />}</div>;
}
