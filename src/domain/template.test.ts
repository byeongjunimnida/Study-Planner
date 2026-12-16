import { expect, it } from 'vitest';
import { instantiateTemplate } from './template';
import type { TemplateBlock } from './types';

it('템플릿을 새 id의 계획 블록으로 복사하고, 나중에 템플릿을 고쳐도 영향이 없다', () => {
  const tpl: TemplateBlock[] = [
    { id: 't1', start: 0, end: 36, categoryId: 'sleep', label: '' },
    { id: 't2', start: 42, end: 45, categoryId: 'misc', label: '식사' },
  ];
  let n = 0;
  const out = instantiateTemplate(tpl, '2026-12-16', () => `p${++n}`);
  expect(out).toEqual([
    { id: 'p1', date: '2026-12-16', start: 0, end: 36, categoryId: 'sleep', label: '', taskId: null },
    { id: 'p2', date: '2026-12-16', start: 42, end: 45, categoryId: 'misc', label: '식사', taskId: null },
  ]);
  tpl[1]!.end = 60;
  expect(out[1]!.end).toBe(45);
});

it('빈 템플릿', () => expect(instantiateTemplate([], '2026-12-16', () => 'x')).toEqual([]));
