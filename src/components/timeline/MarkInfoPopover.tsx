import { CELL_MINUTES, cellToTime } from '../../domain/cells';
import { formatDuration } from '../../domain/stats';
import type { CellRange } from '../../domain/types';
import { Popover } from '../common/Popover';

interface Props {
  x: number;
  /** 구간의 위아래. 칠한 자리를 가리지 않게 그 밖에 띄운다. */
  top: number;
  bottom: number;
  name: string;
  color: string;
  run: CellRange;
  /** 같은 자리에 계획 블록이 있으면 그쪽을 열 수 있다. */
  onOpenBlock?: () => void;
  onClose: () => void;
}

/** 빨간 펜이나 붓으로 칠한 자리를 탭하면 무엇을 했는지 보여준다. */
export function MarkInfoPopover({ x, top, bottom, name, color, run, onOpenBlock, onClose }: Props) {
  return (
    <Popover x={x} y={bottom} above={top} onClose={onClose}>
      <div className="mark-info">
        <span className="mark-chip" style={{ background: color }} />
        <div>
          <strong>{name}</strong>
          <small>{cellToTime(run.start)}~{cellToTime(run.end)} · {formatDuration((run.end - run.start) * CELL_MINUTES)}</small>
        </div>
        {onOpenBlock && <button type="button" onClick={onOpenBlock}>계획 보기</button>}
      </div>
    </Popover>
  );
}
