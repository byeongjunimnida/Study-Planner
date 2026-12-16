import { expect, it } from 'vitest';
import { addMonths, formatMonth, isMonthKey, monthGrid, studyLevel } from './month';

it('달 이동은 해를 넘어간다', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2026-01', -1)).toBe('2025-12');
  expect(addMonths('2026-03', -15)).toBe('2024-12');
  expect(formatMonth('2026-02')).toBe('2026년 2월');
  expect(['2026-12', '2026-13', '2026-1', undefined].map(isMonthKey)).toEqual([true, false, false, false]);
});

it('달력은 월요일부터, 다른 달 자리는 비운다', () => {
  const dec = monthGrid('2026-12');
  expect(dec).toHaveLength(5);
  expect(dec[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  expect(dec[4]!.slice(3)).toEqual(['2026-12-31', null, null, null]);
  // 2027년 2월은 월요일에 시작해 딱 4주, 2026년 8월은 6주
  expect(monthGrid('2027-02')).toHaveLength(4);
  expect(monthGrid('2026-08')).toHaveLength(6);
  expect(monthGrid('2028-02').flat().filter(Boolean)).toHaveLength(29);
});

it('공부량 5단계 경계', () => {
  expect([0, 10, 119, 120, 239, 240, 359, 360, 900].map(studyLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
});
