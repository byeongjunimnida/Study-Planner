import { describe, expect, it } from 'vitest';
import { FIT, gripOf, MAX_ZOOM, moveView, settleView } from './zoom';

const size = { width: 800, height: 1000 };
const grip = (x: number, y: number, spread: number) => ({ x, y, spread });

describe('종이 확대', () => {
  it('두 손가락의 가운데와 거리를 구한다', () => {
    expect(gripOf([{ x: 0, y: 0 }, { x: 30, y: 40 }])).toEqual(grip(15, 20, 50));
    expect(gripOf([{ x: 5, y: 6 }])).toEqual(grip(5, 6, 0));
  });
  it('벌리면 손가락 사이의 자리를 그대로 둔 채 커진다', () => {
    const v = moveView(FIT, grip(400, 500, 100), grip(400, 500, 200), size);
    expect(v).toEqual({ scale: 2, x: -400, y: -500 });
  });
  it('원래보다 작아지거나 최대보다 커지지 않는다', () => {
    expect(moveView(FIT, grip(400, 500, 200), grip(400, 500, 50), size)).toMatchObject({ scale: 1 });
    expect(moveView(FIT, grip(400, 500, 10), grip(400, 500, 900), size).scale).toBe(MAX_ZOOM);
  });
  it('한 손가락은 크기를 바꾸지 않고 옮기기만 하며, 종이 밖이 보이지 않는다', () => {
    const v = { scale: 2, x: -400, y: -500 };
    expect(moveView(v, grip(100, 100, 0), grip(150, 80, 0), size)).toEqual({ scale: 2, x: -350, y: -520 });
    expect(moveView(v, grip(0, 0, 0), grip(9999, -9999, 0), size)).toEqual({ scale: 2, x: 0, y: -1000 });
  });
  it('거의 원래 크기면 딱 맞춘다', () => {
    expect(settleView({ scale: 1.03, x: -5, y: -5 })).toEqual(FIT);
    expect(settleView({ scale: 1.5, x: -5, y: -5 }).scale).toBe(1.5);
  });
});
