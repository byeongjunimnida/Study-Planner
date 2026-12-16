import { describe, expect, it } from 'vitest';
import { pageKey, pagePath, turnPage, visiblePages, type PlannerPage } from './pages';

const day = (date: string): PlannerPage => ({ kind: 'day', date });
const review = (monday: string): PlannerPage => ({ kind: 'review', monday });

describe('페이지 넘기기 (2026-12-14는 월요일)', () => {
  it('세로는 한 장씩, 일요일 다음은 총평, 그다음은 다음 주 월요일', () => {
    expect(turnPage(day('2026-12-14'), false, 1)).toEqual(day('2026-12-15'));
    expect(turnPage(day('2026-12-20'), false, 1)).toEqual(review('2026-12-14'));
    expect(turnPage(review('2026-12-14'), false, 1)).toEqual(day('2026-12-21'));
    expect(turnPage(day('2026-12-14'), false, -1)).toEqual(review('2026-12-07'));
    expect(turnPage(review('2026-12-14'), false, -1)).toEqual(day('2026-12-20'));
  });
  it('가로는 두 장씩 묶인다', () => {
    const tue = day('2026-12-15');
    expect(visiblePages(tue, true)).toEqual([day('2026-12-14'), tue]);
    expect(visiblePages(tue, false)).toEqual([tue]);
    expect(visiblePages(day('2026-12-20'), true)).toEqual([day('2026-12-20'), review('2026-12-14')]);
    expect(visiblePages(review('2026-12-14'), true)).toEqual([day('2026-12-20'), review('2026-12-14')]);
    expect(turnPage(tue, true, 1)).toEqual(day('2026-12-16'));
    expect(turnPage(tue, true, -1)).toEqual(day('2026-12-13'));
    expect(turnPage(review('2026-12-14'), true, 1)).toEqual(day('2026-12-21'));
  });
  it('해를 걸친 주', () => {
    expect(turnPage(day('2027-01-03'), false, 1)).toEqual(review('2026-12-28'));
    expect(visiblePages(day('2027-01-01'), true)).toEqual([day('2027-01-01'), day('2027-01-02')]);
  });
  it('주소와 이름', () => {
    expect([pagePath(day('2026-12-14')), pagePath(review('2026-12-14'))]).toEqual(['/day/2026-12-14', '/review/2026-12-14']);
    expect([pageKey(day('2026-12-14')), pageKey(review('2026-12-14'))]).toEqual(['2026-12-14', 'week:2026-12-14']);
  });
});
