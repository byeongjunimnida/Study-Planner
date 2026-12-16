import type { Category } from '../../domain/types';
import { Popover } from '../common/Popover';

/** 계획 펜이나 붓으로 그은 직후 무엇인지 묻는 카테고리와 선택지 */
const CHOICES: Partial<Record<Category['kind'], string[]>> = {
  misc: ['식사', '준비', '이동'],
  leisure: ['친구', '가족', '게임', '유튜브', '웹툰', '웹소설'],
};

export const choicesOf = (category: Category) => CHOICES[category.kind] ?? [];
export const hasChoices = (category: Category | undefined): category is Category => !!category && !!CHOICES[category.kind];

interface Props {
  x: number;
  y: number;
  title: string;
  category: Category;
  onChoose: (label: string) => void;
}

/** 고른 것이 블록의 라벨이 된다. 고르지 않고 닫으면 카테고리 이름이 들어간다. */
export function PlanChoicePopover({ x, y, title, category, onChoose }: Props) {
  return (
    <Popover x={x} y={y} onClose={() => onChoose(category.name)}>
      <div className="popover-head">{title}</div>
      <div className="chips plan-choices">
        {choicesOf(category).map((name) => (
          <button key={name} type="button" className="chip" onClick={() => onChoose(name)}>{name}</button>
        ))}
      </div>
    </Popover>
  );
}
