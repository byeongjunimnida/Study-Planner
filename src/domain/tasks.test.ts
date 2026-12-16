import { expect, it } from 'vitest';
import { carryToNextDay, nextStatus } from './tasks';
import type { Task } from './types';

const task = (over: Partial<Task> = {}): Task => ({
  id: 't', date: '2026-12-31', order: 0, text: '독해(23p)', categoryId: 'eng',
  estMinutes: 60, status: 'partial', carried: false, ...over,
});

it('확인 칸은 ✓ → △ → ✗ → 빈칸 순서로 돈다', () => {
  expect(nextStatus('none')).toBe('done');
  expect(nextStatus('done')).toBe('partial');
  expect(nextStatus('partial')).toBe('failed');
  expect(nextStatus('failed')).toBe('none');
});

it('다음날 목록 끝에 확인 칸을 비워 복사한다(연말 포함)', () => {
  const out = carryToNextDay(task(), [task({ id: 'x', order: 4 }), task({ id: 'y', order: 2 })], () => 'new')!;
  expect(out.original).toEqual(task({ carried: true }));
  expect(out.copy).toEqual(task({ id: 'new', date: '2027-01-01', order: 5, status: 'none' }));
});

it('이미 넘긴 할 일은 다시 넘기지 않는다', () => {
  expect(carryToNextDay(task({ carried: true }), [], () => 'new')).toBeNull();
});
