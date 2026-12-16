import { expect, it } from 'vitest';
import { instantiateTemplate, spreadTemplate } from './template';
import type { WeekdayBlock } from './types';

// 2026-12-16은 수요일(2)
it('그 요일의 템플릿만 새 id의 계획 블록으로 복사하고, 나중에 템플릿을 고쳐도 영향이 없다', () => {
  const tpl: WeekdayBlock[] = [
    { id: 't1', day: 2, start: 36, end: 40, categoryId: 'sleep', label: '' },
    { id: 't2', day: 2, start: 42, end: 45, categoryId: 'misc', label: '식사' },
    { id: 't3', day: 3, start: 50, end: 55, categoryId: 'misc', label: '목요일' },
  ];
  let n = 0;
  const out = instantiateTemplate(tpl, '2026-12-16', () => `p${++n}`);
  expect(out).toEqual([
    { id: 'p1', date: '2026-12-16', start: 36, end: 40, categoryId: 'sleep', label: '', taskId: null },
    { id: 'p2', date: '2026-12-16', start: 42, end: 45, categoryId: 'misc', label: '식사', taskId: null },
  ]);
  tpl[1]!.end = 60;
  expect(out[1]!.end).toBe(45);
  expect(instantiateTemplate(tpl, '2026-12-17', () => 'x').map((b) => b.label)).toEqual(['목요일']);
  expect(instantiateTemplate(tpl, '2026-12-20', () => 'x')).toEqual([]);
});

it('예전 템플릿은 일곱 요일에 똑같이 들어간다', () => {
  const out = spreadTemplate([{ id: 'a', start: 36, end: 42, categoryId: 'sleep', label: '잠' }]);
  expect(out.map((b) => b.day)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(new Set(out.map((b) => b.id)).size).toBe(7);
  expect(out[6]).toMatchObject({ start: 36, end: 42, categoryId: 'sleep', label: '잠' });
});
