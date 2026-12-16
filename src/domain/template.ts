import type { DateKey, PlanBlock, TemplateBlock } from './types';

/** 기본 템플릿을 그 날짜의 일반 계획 블록으로 복사한다. */
export function instantiateTemplate(
  template: TemplateBlock[],
  date: DateKey,
  newId: () => string,
): PlanBlock[] {
  return template.map(({ start, end, categoryId, label }) => ({
    id: newId(), date, start, end, categoryId, label, taskId: null,
  }));
}
