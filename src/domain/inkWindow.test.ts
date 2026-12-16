import { describe, expect, it } from 'vitest';
import { inkWindow, needsRedraw } from './inkWindow';

const paper = { width: 1000, height: 1300 };
const all = { x: 0, y: 0, ...paper };

describe('손글씨 그림판 범위', () => {
  it('원래 크기에서는 종이 전체를 화면만큼 선명하게', () => {
    expect(inkWindow(paper, all, 1.6)).toEqual({ ...all, ratio: 1.6 });
  });
  it('크게 키우면 보이는 부분과 둘레만, 선명도는 그대로', () => {
    const w = inkWindow(paper, { x: 300, y: 400, width: 300, height: 400 }, 4.7);
    expect(w).toEqual({ x: 240, y: 320, width: 420, height: 560, ratio: 4.7 });
  });
  it('종이 밖은 그리지 않고, 점의 수는 한도를 넘지 않는다', () => {
    const w = inkWindow(paper, { x: 600, y: 900, width: 400, height: 400 }, 20);
    expect(w.x + w.width).toBe(1000);
    expect(w.y + w.height).toBe(1300);
    expect(w.width * w.height * w.ratio ** 2).toBeLessThanOrEqual(8_000_001);
  });
  it('안 그린 부분이 보이거나 많이 흐려지면 다시 그린다', () => {
    const visible = { x: 300, y: 400, width: 300, height: 400 };
    const w = inkWindow(paper, visible, 4.7);
    expect(needsRedraw(w, visible, 4.7)).toBe(false);
    expect(needsRedraw(w, { ...visible, x: 250 }, 4.7)).toBe(false);
    expect(needsRedraw(w, { ...visible, x: 100 }, 4.7)).toBe(true);
    expect(needsRedraw({ ...all, ratio: 1.6 }, visible, 4.7)).toBe(true);
  });
});
