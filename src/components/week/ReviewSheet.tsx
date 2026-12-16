import { useMemo } from 'react';
import { repo } from '../../db/repo';
import { addDays, formatDate } from '../../domain/date';
import { daySummary, formatDuration, sumSummaries } from '../../domain/stats';
import type { DateKey, Week } from '../../domain/types';
import { useCategories, useCellsBetween, useQuote } from '../../state/data';
import { LocksContext, usePageLocks } from '../../state/locks';
import { paper } from '../../styles/tokens';
import { AutoField } from '../common/AutoField';
import { InkSurface } from '../paper/InkSurface';

/** 한 주 총평 한 장 */
export function ReviewSheet({ week, scale }: { week: Week; scale: number }) {
  const { monday } = week;
  const surface = `week:${monday}`;
  const locks = usePageLocks(surface);
  return (
    <LocksContext value={locks}>
      <InkSurface surface={surface} width={paper.width} height={paper.height} scale={scale}>
        <div className="day-sheet review-sheet">
          <header className="review-header">
            <div className="cell-box">
              <span className="caption">한 주 총평</span>
              <span className="date-text">{formatDate(monday)} ~ {formatDate(addDays(monday, 6))}</span>
            </div>
            <div className="cell-box">
              <span className="caption">주 총 공부 시간</span>
              <WeekTotal monday={monday} />
            </div>
          </header>
          <div className="review-pair">
            <Section title="칭찬할 점" value={week.praise} onSave={(praise) => void repo.updateWeek(monday, { praise })} />
            <Section title="반성할 점" value={week.reflect} onSave={(reflect) => void repo.updateWeek(monday, { reflect })} />
          </div>
          <Section title="memo" className="lined" value={week.memo} onSave={(memo) => void repo.updateWeek(monday, { memo })} />
          <QuoteBox id={week.quoteId} />
        </div>
      </InkSurface>
    </LocksContext>
  );
}

function WeekTotal({ monday }: { monday: DateKey }) {
  const days = useCellsBetween(monday, addDays(monday, 6));
  const categories = useCategories();
  const study = useMemo(() => sumSummaries(days.map((d) => daySummary(d.cells, categories))).study, [days, categories]);
  return <strong className="week-total">{formatDuration(study)}</strong>;
}

function Section({ title, value, className, onSave }: { title: string; value: string; className?: string; onSave: (v: string) => void }) {
  return (
    <section className={`review ${className ?? ''}`}>
      <div className="section-head">{title}</div>
      <AutoField multiline label={title} value={value} onSave={onSave} />
    </section>
  );
}

function QuoteBox({ id }: { id: string | null }) {
  const quote = useQuote(id);
  const [text, source] = quote?.text.split(' — ') ?? [];
  return (
    <blockquote className="quote">
      <p>{id ? text : '설정에서 명언을 추가하면 여기에 나와요'}</p>
      {source && <cite>{source}</cite>}
    </blockquote>
  );
}
