import { expect, it } from 'vitest';
import { resetScope } from './reset';

it('이번 주: 월요일부터 일요일까지, 달이 바뀌어도 이어진다', () => {
  expect(resetScope('week', '2026-12-31')).toEqual({ from: '2026-12-28', to: '2027-01-03', mondays: ['2026-12-28'], month: null });
  expect(resetScope('week', '2026-12-20').from).toBe('2026-12-14');
});

it('이번 달: 1일부터 말일까지, 다른 달과 걸친 주의 총평은 남긴다', () => {
  expect(resetScope('month', '2026-12-16')).toEqual({
    from: '2026-12-01', to: '2026-12-31', mondays: ['2026-12-07', '2026-12-14', '2026-12-21'], month: '2026-12',
  });
  expect(resetScope('month', '2028-02-10').to).toBe('2028-02-29');
});
