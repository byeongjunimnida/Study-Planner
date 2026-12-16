import { useEffect, useRef } from 'react';
import { CELLS_PER_DAY } from '../../domain/cells';
import type { DayReport } from '../../domain/settlement';
import type { Category } from '../../domain/types';
import { color } from '../../styles/tokens';

const SLOTS = 31;
const DAY_W = 20;
const GAP = 3;
const CELL_H = 2;

/** 하루의 시간표 색을 세로 띠 하나로 줄여 날짜 순서로 나란히 놓는다. 위가 0시, 아래가 24시 */
export function ColorStrip({ days, categories, label }: { days: DayReport[]; categories: Category[]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const colors = new Map(categories.map((c) => [c.id, c.color]));
    el.width = SLOTS * DAY_W;
    el.height = CELLS_PER_DAY * CELL_H;
    const ctx = el.getContext('2d')!;
    days.forEach((day, i) => {
      const x = i * DAY_W;
      ctx.fillStyle = color.lineFaint;
      ctx.fillRect(x, 0, DAY_W - GAP, el.height);
      for (let c = 0; c < CELLS_PER_DAY; c++) {
        const cell = day.cells[c];
        const fill = cell?.red ? color.red : cell?.cat && colors.get(cell.cat);
        if (!fill) continue;
        ctx.fillStyle = fill;
        ctx.fillRect(x, c * CELL_H, DAY_W - GAP, CELL_H);
      }
    });
  }, [days, categories]);
  return <canvas ref={ref} className="color-strip" role="img" aria-label={label} />;
}

/** 색 띠에 나온 색의 이름 */
export function StripLegend({ used, hasRed, categories }: { used: Record<string, number>; hasRed: boolean; categories: Category[] }) {
  return (
    <ul className="legend">
      {categories.filter((c) => used[c.id]).map((c) => <li key={c.id}><span className="dot" style={{ background: c.color }} />{c.name}</li>)}
      {hasRed && <li><span className="dot" style={{ background: 'var(--color-red)' }} />딴짓</li>}
    </ul>
  );
}
