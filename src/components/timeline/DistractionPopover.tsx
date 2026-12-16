import { DEFAULT_DISTRACTION } from '../../db/seed';
import { useDistractions } from '../../state/data';
import { Popover } from '../common/Popover';

interface Props {
  x: number;
  y: number;
  onChoose: (id: string) => void;
}

/** 빨간 펜으로 칠한 직후 무엇을 했는지 고른다. 그냥 닫으면 '그냥'으로 남긴다. */
export function DistractionPopover({ x, y, onChoose }: Props) {
  const items = useDistractions();
  return (
    <Popover x={x} y={y} onClose={() => onChoose(DEFAULT_DISTRACTION)}>
      <div className="popover-head">무엇을 했나요?</div>
      <div className="chips">
        {items.map((d) => (
          <button key={d.id} type="button" className="chip" onClick={() => onChoose(d.id)}>{d.name}</button>
        ))}
      </div>
    </Popover>
  );
}
