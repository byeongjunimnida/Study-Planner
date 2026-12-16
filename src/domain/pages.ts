import { addDays, weekStart } from './date';
import type { DateKey } from './types';

/** 플래너 한 장. 한 주는 월~일 일곱 장과 한 주 총평, 모두 8장이다. */
export type PlannerPage = { kind: 'day'; date: DateKey } | { kind: 'review'; monday: DateKey };

const PAGES_PER_WEEK = 8;

function locate(page: PlannerPage): { monday: DateKey; index: number } {
  if (page.kind === 'review') return { monday: page.monday, index: PAGES_PER_WEEK - 1 };
  const monday = weekStart(page.date);
  let index = 0;
  while (addDays(monday, index) !== page.date) index++;
  return { monday, index };
}

/** index가 범위를 벗어나면 앞뒤 주로 이어진다. */
function pageAt(monday: DateKey, index: number): PlannerPage {
  const week = Math.floor(index / PAGES_PER_WEEK);
  const i = index - week * PAGES_PER_WEEK;
  const start = addDays(monday, week * 7);
  return i === PAGES_PER_WEEK - 1 ? { kind: 'review', monday: start } : { kind: 'day', date: addDays(start, i) };
}

/** 화면에 함께 보이는 장. 펼침면이면 [월|화] [수|목] [금|토] [일|총평] */
export function visiblePages(page: PlannerPage, spread: boolean): PlannerPage[] {
  if (!spread) return [page];
  const { monday, index } = locate(page);
  const left = index - (index % 2);
  return [pageAt(monday, left), pageAt(monday, left + 1)];
}

/** 한 번 넘겼을 때 처음 보이는 장 */
export function turnPage(page: PlannerPage, spread: boolean, direction: 1 | -1): PlannerPage {
  const { monday, index } = locate(page);
  return spread ? pageAt(monday, index - (index % 2) + direction * 2) : pageAt(monday, index + direction);
}

export function pagePath(page: PlannerPage): string {
  return page.kind === 'day' ? `/day/${page.date}` : `/review/${page.monday}`;
}

/** 잠금과 손글씨를 장마다 구분하는 이름 */
export function pageKey(page: PlannerPage): string {
  return page.kind === 'day' ? page.date : `week:${page.monday}`;
}
