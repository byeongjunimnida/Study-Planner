import { repo } from '../../db/repo';
import { addDays } from '../../domain/date';
import { extendedRecorded, formatDuration } from '../../domain/stats';
import type { Day } from '../../domain/types';
import { useCells, usePlanBlocks } from '../../state/data';
import { paper } from '../../styles/tokens';
import { AutoField } from '../common/AutoField';
import { InkSurface } from '../paper/InkSurface';
import { MAIN_LAYOUT } from '../timeline/layouts';
import { Timeline } from '../timeline/Timeline';
import { DayHeader } from './DayHeader';
import { Stats } from './Stats';
import { TaskList } from './TaskList';

interface Props {
  day: Day;
  scale: number;
  onOpenExtended: (date: string) => void;
}

/** 하루 페이지 한 장 */
export function DaySheet({ day, scale, onOpenExtended }: Props) {
  const { date } = day;
  const next = addDays(date, 1);
  const blocks = usePlanBlocks(date);
  const cells = useCells(date);
  const before = extendedRecorded(cells);
  const after = extendedRecorded(useCells(next));

  return (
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
            <button type="button" aria-label="그날 0시부터 6시" onClick={() => onOpenExtended(date)}>
              ◂ <small>00~06</small>{before > 0 && <b>+{formatDuration(before)}</b>}
            </button>
            <span>Time Line</span>
            <button type="button" aria-label="다음날 0시부터 6시" onClick={() => onOpenExtended(next)}>
              {after > 0 && <b>+{formatDuration(after)}</b>}<small>다음날 00~06</small> ▸
            </button>
          </div>
          <Timeline layout={MAIN_LAYOUT} target={{ date }} blocks={blocks} cells={cells} droppable />
        </section>
      </div>
    </InkSurface>
  );
}
