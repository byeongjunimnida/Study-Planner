import { Popover } from '../common/Popover';

const ITEMS = ['식사', '준비', '이동'];

interface Props {
  x: number;
  y: number;
  /** 고르지 않고 닫았을 때 들어갈 카테고리 이름 */
  fallback: string;
  onChoose: (label: string) => void;
}

/** 계획 펜으로 생활을 그린 직후 무엇인지 고른다. 고른 것이 블록의 라벨이 된다. */
export function LifePopover({ x, y, fallback, onChoose }: Props) {
  return (
    <Popover x={x} y={y} onClose={() => onChoose(fallback)}>
      <div className="popover-head">어떤 일인가요?</div>
      <div className="chips">
        {ITEMS.map((name) => (
          <button key={name} type="button" className="chip" onClick={() => onChoose(name)}>{name}</button>
        ))}
      </div>
    </Popover>
  );
}
