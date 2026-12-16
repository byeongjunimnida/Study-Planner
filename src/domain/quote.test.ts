import { expect, it } from 'vitest';
import { addDays } from './date';
import { pickQuote } from './quote';
import type { Week } from './types';

const quotes = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, text: String(i), order: i }));
const week = (monday: string, quoteId: string | null): Week => ({ monday, praise: '', reflect: '', memo: '', quoteId });

it('모두 나올 때까지 겹치지 않고, 그다음부터 다시 돈다', () => {
  const weeks: Week[] = [];
  for (let i = 0; i < 40; i++) {
    const monday = addDays('2026-12-14', i * 7);
    weeks.push(week(monday, pickQuote(quotes, weeks, monday)));
  }
  expect(new Set(weeks.slice(0, 20).map((w) => w.quoteId)).size).toBe(20);
  expect(new Set(weeks.slice(20).map((w) => w.quoteId)).size).toBe(20);
});

it('목록이 비었으면 null, 지워진 명언 기록은 무시한다', () => {
  expect(pickQuote([], [], '2026-12-14')).toBeNull();
  expect(pickQuote(quotes.slice(0, 1), [week('2026-12-07', 'gone')], '2026-12-14')).toBe('q0');
});
