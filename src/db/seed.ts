import type { Category, Distraction } from '../domain/types';
import { palette, seedColor } from '../styles/tokens';

/** 항목을 고르지 않고 닫았을 때 쓰는 딴짓 항목 */
export const DEFAULT_DISTRACTION = 'just';

export function seedCategories(): Category[] {
  return [
    { id: 'sleep', kind: 'sleep', name: '수면', color: seedColor.sleep, order: 0 },
    { id: 'leisure', kind: 'leisure', name: '여가', color: seedColor.leisure, order: 1 },
    { id: 'misc', kind: 'misc', name: '생활', color: seedColor.misc, order: 2 },
    { id: 'study-english', kind: 'study', name: '영어', color: palette[1], order: 3 },
  ];
}

/** 첫 버전에만 들어 있던 예시 과목. 쓴 적이 없으면 지운다. */
export const RETIRED_CATEGORIES = ['study-algorithm', 'study-major'];

export function seedDistractions(): Distraction[] {
  return [
    { id: 'webtoon', name: '웹툰', order: 0 },
    { id: 'game', name: '게임', order: 1 },
    { id: 'youtube', name: '유튜브', order: 2 },
    { id: 'webnovel', name: '웹소설', order: 3 },
    { id: DEFAULT_DISTRACTION, name: '그냥', order: 4 },
  ];
}
