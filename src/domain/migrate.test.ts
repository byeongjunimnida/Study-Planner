import { describe, expect, it } from 'vitest';
import { raiseTimelineInk } from './migrate';
import type { Stroke } from './types';

const stroke = (surface: string, points: number[]): Stroke => ({ id: 's', surface, width: 'thin', color: '#000', points, createdAt: 0 });

describe('시간표가 올라간 만큼 손글씨 옮기기', () => {
  it('시간표 위의 획만 세로로 옮긴다', () => {
    expect(raiseTimelineInk(stroke('day:2026-12-16', [100, 700, 0.5, 110, 720, 0.6])).points).toEqual([100, 642, 0.5, 110, 662, 0.6]);
  });
  it('위쪽에 쓴 것, 00~06시 창, 한 주 총평, 빈 획은 그대로', () => {
    for (const s of [stroke('day:2026-12-16', [700, 300, 0.5]), stroke('ext:2026-12-16', [100, 700, 0.5]), stroke('week:2026-12-14', [100, 700, 0.5]), stroke('day:2026-12-16', [])]) {
      expect(raiseTimelineInk(s)).toEqual(s);
    }
  });
});
