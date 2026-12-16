import { describe, expect, it } from 'vitest';
import { addDays, formatDate, isDateKey, toDateKey, weekdayLabel, weekStart } from './date';

describe('날짜', () => {
  it('하루의 경계는 00:00', () => {
    expect(toDateKey(new Date(2026, 11, 16, 23, 59, 59))).toBe('2026-12-16');
    expect(toDateKey(new Date(2026, 11, 17, 0, 0, 0))).toBe('2026-12-17');
  });
  it('월말·연말·윤년을 넘어간다', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
  it('한 주는 월요일에 시작한다', () => {
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
    expect(weekStart('2026-12-20')).toBe('2026-12-14');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });
  it('요일과 표시 문구', () => {
    expect(weekdayLabel('2026-12-16')).toBe('수');
    expect(formatDate('2026-12-16')).toBe('12월 16일 (수)');
  });
  it('잘못된 날짜 문자열을 거른다', () => {
    expect(isDateKey('2026-12-16')).toBe(true);
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('2026-13-01')).toBe(false);
    expect(isDateKey('abc')).toBe(false);
    expect(isDateKey(undefined)).toBe(false);
  });
});
