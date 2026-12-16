import { CELL_MINUTES, cellToTime } from '../../domain/cells';
import type { CellRun } from '../../domain/paint';
import { formatDuration } from '../../domain/stats';
import { useDistractions } from '../../state/data';
import { Popover } from '../common/Popover';

interface Props {
  x: number;
  /** 구간의 위아래. 강조된 빗금을 가리지 않게 그 밖에 띄운다. */
  top: number;
  bottom: number;
  run: CellRun;
  /** 같은 자리에 계획 블록이 있으면 그쪽을 열 수 있다. */
  onOpenBlock?: () => void;
  onClose: () => void;
}

/** 빨간 펜 자리를 탭하면 무엇을 했는지 보여준다. */
export function RedInfoPopover({ x, top, bottom, run, onOpenBlock, onClose }: Props) {
  const name = useDistractions().find((d) => d.id === run.value)?.name ?? '그냥';
  return (
    <Popover x={x} y={bottom} above={top} onClose={onClose}>
      <div className="red-info">
        <span className="red-chip" />
        <div>
          <strong>{name}</strong>
          <small>{cellToTime(run.start)}~{cellToTime(run.end)} · {formatDuration((run.end - run.start) * CELL_MINUTES)}</small>
        </div>
        {onOpenBlock && <button type="button" onClick={onOpenBlock}>계획 보기</button>}
      </div>
    </Popover>
  );
}
