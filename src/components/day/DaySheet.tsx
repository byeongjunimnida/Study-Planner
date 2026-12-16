import { repo } from '../../db/repo';
import { addDays } from '../../domain/date';
import { hasExtendedRecord } from '../../domain/stats';
import type { Day } from '../../domain/types';
import { useCells, usePlanBlocks } from '../../state/data';
import { LocksContext, usePageLocks } from '../../state/locks';
import { paper } from '../../styles/tokens';
import { AutoField } from '../common/AutoField';
import { NextIcon, PrevIcon } from '../common/Icons';
import { InkSurface } from '../paper/InkSurface';
import { MAIN_LAYOUT } from '../timeline/layouts';
import { Timeline } from '../timeline/Timeline';
import { DayHeader } from './DayHeader';
import { ImportButton } from './ImportButton';
import { Stats } from './Stats';
import { TaskList } from './TaskList';

interface Props {
  day: Day;
  scale: number;
  /** date의 00~06시를 연다. page는 어느 장에서 열었는지(잠금 상태를 따른다). */
  onOpenExtended: (date: string, page: string) => void;
}

/** 하루 페이지 한 장 */
export function DaySheet({ day, scale, onOpenExtended }: Props) {
  const { date } = day;
  const locks = usePageLocks(date);
  const next = addDays(date, 1);
  const blocks = usePlanBlocks(date);
  const cells = useCells(date);
  const before = hasExtendedRecord(cells);
  const after = hasExtendedRecord(useCells(next));

  return (
    <LocksContext value={locks}>
    <InkSurface surface={`day:${date}`} width={paper.width} height={paper.height} scale={scale}>
      <div className="day-sheet">
        <DayHeader day={day} />
        <div className="day-middle">
          <TaskList date={date} />
          <div className="day-side">
            <section className="review">
              <div className="section-head">총평</div>
              <AutoField
                multiline label="총평" value={day.review}
                onSave={(review) => void repo.updateDay(date, { review })}
              />
            </section>
            <Stats cells={cells} />
          </div>
        </div>
        <section className="day-timeline">
          <div className="section-head timeline-head">
            <button type="button" aria-label="그날 0시부터 6시" onClick={() => onOpenExtended(date, date)}>
              <PrevIcon />{before && <i className="record-dot" />}
            </button>
            <span>Time Line</span>
            <button type="button" aria-label="다음날 0시부터 6시" onClick={() => onOpenExtended(next, date)}>
              {after && <i className="record-dot" />}<NextIcon />
            </button>
          </div>
          <Timeline layout={MAIN_LAYOUT} target={{ date }} blocks={blocks} cells={cells} droppable />
          <ImportButton date={date} />
        </section>
      </div>
    </InkSurface>
    </LocksContext>
  );
}
