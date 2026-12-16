import { expect, it } from 'vitest';
import { emptyHistory, HISTORY_LIMIT, push, redo, undo } from './history';

it('실행 취소 후 다시 실행', () => {
  const h = push(push(emptyHistory<string>(), 'a'), 'b');
  const u = undo(h);
  expect(u.entry).toBe('b');
  const u2 = undo(u.history);
  expect(u2.entry).toBe('a');
  const d = redo(u2.history);
  expect(d.entry).toBe('a');
  expect(redo(d.history).entry).toBe('b');
});
it('새 작업을 하면 다시 실행 목록을 비운다', () => {
  const h = push(undo(push(emptyHistory<string>(), 'a')).history, 'c');
  expect(h).toEqual({ past: ['c'], future: [] });
});
it('빈 이력에서도 안전하고, 길이에 한도가 있다', () => {
  expect(undo(emptyHistory()).entry).toBeNull();
  expect(redo(emptyHistory()).entry).toBeNull();
  let h = emptyHistory<number>();
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) h = push(h, i);
  expect(h.past.length).toBe(HISTORY_LIMIT);
  expect(h.past[0]).toBe(5);
});
