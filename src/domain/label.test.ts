import { describe, expect, it } from 'vitest';
import { cleanLabel, labelSegment, splitIntoRows } from './label';

describe('라벨 괄호 제거', () => {
  it.each([
    ['독해(23p)', '독해'],
    ['독해 (23p) 풀이(2회)', '독해 풀이'],
    ['단어（전각）', '단어'],
    ['수학((1)번)', '수학'],
    ['문법(2강', '문법(2강'],
    ['문법2강)', '문법2강)'],
    ['(메모)', ''],
    ['', ''],
    ['그냥 글', '그냥 글'],
  ])('%s → %s', (raw, expected) => expect(cleanLabel(raw)).toBe(expected));
});

describe('라벨 위치', () => {
  const atLeast = (cells: number) => (p: { start: number; end: number }) => p.end - p.start >= cells;
  // 09:40~10:30
  const parts = splitIntoRows({ start: 58, end: 63 });
  it('시간 줄마다 나눈다', () => {
    expect(parts).toEqual([{ start: 58, end: 60 }, { start: 60, end: 63 }]);
    expect(splitIntoRows({ start: 58, end: 74 })).toHaveLength(4);
  });
  it('첫 줄에 들어가면 뒤가 더 길어도 첫 줄에 둔다', () => expect(labelSegment(parts, atLeast(2))).toEqual({ start: 58, end: 60 }));
  it('첫 줄에 안 들어가면 들어가는 다음 줄로', () => expect(labelSegment(parts, atLeast(3))).toEqual({ start: 60, end: 63 }));
  it('들어가는 줄이 없으면 숨긴다', () => {
    expect(labelSegment(parts, atLeast(4))).toBeNull();
    expect(labelSegment([], atLeast(1))).toBeNull();
  });
});
