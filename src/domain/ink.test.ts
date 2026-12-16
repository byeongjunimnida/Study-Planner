import { expect, it } from 'vitest';
import { strokeHit } from './ink';

it('획 중간을 지나가도 지우개가 닿는다', () => {
  const line = [0, 0, 0.5, 100, 0, 0.5];
  expect(strokeHit(line, 50, 5, 8)).toBe(true);
  expect(strokeHit(line, 50, 12, 8)).toBe(false);
  expect(strokeHit(line, 120, 0, 8)).toBe(false);
  expect(strokeHit([10, 10, 0.5], 12, 12, 8)).toBe(true);
});
