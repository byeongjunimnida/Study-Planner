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
  it('09:40~10:30은 두 조각이고 긴 10시 쪽에 표시', () => {
    const parts = splitIntoRows({ start: 58, end: 63 });
    expect(parts).toEqual([{ start: 58, end: 60 }, { start: 60, end: 63 }]);
    expect(labelSegment(parts)).toEqual({ start: 60, end: 63 });
  });
  it('길이가 같으면 앞 조각', () => {
    expect(labelSegment(splitIntoRows({ start: 57, end: 63 }))).toEqual({ start: 57, end: 60 });
  });
  it('여러 줄에 걸친 블록', () => {
    const parts = splitIntoRows({ start: 58, end: 74 });
    expect(parts.length).toBe(4);
    expect(labelSegment(parts)).toEqual({ start: 60, end: 66 });
  });
  it('조각이 없으면 null', () => expect(labelSegment([])).toBeNull());
});
