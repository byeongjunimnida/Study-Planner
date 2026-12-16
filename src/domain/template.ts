import { weekdayIndex } from './date';
import type { DateKey, PlanBlock, TemplateBlock, WeekdayBlock } from './types';

/** 그 날짜의 요일에 맞는 기본 템플릿을 일반 계획 블록으로 복사한다. */
export function instantiateTemplate(
  template: WeekdayBlock[],
  date: DateKey,
  newId: () => string,
): PlanBlock[] {
  const day = weekdayIndex(date);
  return template.filter((b) => b.day === day).map(({ start, end, categoryId, label }) => ({
    id: newId(), date, start, end, categoryId, label, taskId: null,
  }));
}

/** 요일 구분이 없던 예전 템플릿을 모든 요일에 똑같이 넣는다. */
export function spreadTemplate(blocks: TemplateBlock[]): WeekdayBlock[] {
  return blocks.flatMap((b) => Array.from({ length: 7 }, (_, day) => ({ ...b, id: `${b.id}-${day}`, day })));
}
