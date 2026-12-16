import { useState, type PointerEvent, type ReactNode } from 'react';
import type { MonthReport } from '../../domain/settlement';
import { formatDuration, type Summary } from '../../domain/stats';
import type { Category, MonthKey } from '../../domain/types';
import { Delta } from './Story';
import { KINDS, kindColor, type Kind } from './kinds';

interface Bar { id: string; name: string; minutes: number; color: string; note?: ReactNode }

/** 이름과 시간을 바로 적은 가로 막대 */
export function BarList({ bars, empty }: { bars: Bar[]; empty: string }) {
  if (!bars.length) return <p className="story-empty">{empty}</p>;
  const max = Math.max(1, ...bars.map((b) => b.minutes));
  return (
    <ul className="bar-list">
      {bars.map((b) => (
        <li key={b.id}>
          <span className="bar-name">{b.name}</span>
          <span className="bar-value">{formatDuration(b.minutes)}{b.note}</span>
          <span className="bar-track"><span style={{ width: `${(b.minutes / max) * 100}%`, background: b.color }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** 공부·수면·여가·딴짓·생활·기록 없음의 비율과 시간 */
export function Breakdown({ now, before, categories }: { now: Summary; before: Summary | null; categories: Category[] }) {
  return (
    <>
      <div className="ratio-bar story-ratio" aria-hidden="true">
        {KINDS.filter((k) => now[k.key]).map((k) => <span key={k.key} style={{ flexGrow: now[k.key], background: kindColor(k.key, categories) }} />)}
      </div>
      <ul className="kind-list">
        {/* 생활은 예전에 칠한 기록이 있는 달에만 보여준다. */}
        {KINDS.filter((k) => k.key !== 'misc' || now.misc || before?.misc).map((k) => (
          <li key={k.key}>
            <span className="dot" style={{ background: kindColor(k.key, categories) }} />
            <span className="grow">{k.name}</span>
            <strong>{formatDuration(now[k.key])}</strong>
            {before && <Delta now={now[k.key]} before={before[k.key]} />}
          </li>
        ))}
      </ul>
    </>
  );
}

const monthName = (m: MonthKey) => `${Number(m.slice(5))}월`;

/** 12개월 공부 시간. 막대를 누르면 그 달의 시간이 보인다. */
export function YearBars({ months, best }: { months: MonthReport[]; best: MonthKey | null }) {
  const [picked, setPicked] = useState(best ?? months[0]!.month);
  const max = Math.max(1, ...months.map((m) => m.total.study));
  const shown = months.find((m) => m.month === picked)!;
  return (
    <>
      <p className="chart-readout"><strong>{monthName(picked)} {formatDuration(shown.total.study)}</strong>{picked === best && ' · 가장 많이 공부한 달'}</p>
      <div className="year-bars">
        {months.map(({ month, total }) => (
          <button
            key={month} type="button" aria-pressed={month === picked} className={month === best ? 'best' : ''}
            aria-label={`${monthName(month)} ${formatDuration(total.study)}`} onClick={() => setPicked(month)}
          >
            <span className="column"><span style={{ height: `${(total.study / max) * 100}%` }} /></span>
            {Number(month.slice(5))}
          </button>
        ))}
      </div>
    </>
  );
}

const W = 320;
const H = 110;
const PAD = 8;
const TRENDS: Kind[] = ['study', 'sleep', 'leisure', 'distraction'];

/** 공부·수면·여가·딴짓의 월별 변화. 크기가 서로 달라 하나씩 나눠 그린다. 누른 달의 시간이 네 곳에 함께 보인다. */
export function Trends({ months, start, categories }: { months: MonthReport[]; start: MonthKey | null; categories: Category[] }) {
  const [picked, setPicked] = useState(() => Math.max(0, months.findIndex((m) => m.month === start)));
  const x = (i: number) => PAD + (i * (W - PAD * 2)) / 11;
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((((e.clientX - r.left) / r.width) * W - PAD) / (W - PAD * 2)) * 11);
    setPicked(Math.min(11, Math.max(0, i)));
  };
  return (
    <div className="trends">
      {TRENDS.map((key) => {
        const values = months.map((m) => m.total[key]);
        const max = Math.max(1, ...values);
        const y = (v: number) => H - PAD - (v / max) * (H - PAD * 2);
        // 연한 색도 흰 종이에서 보이도록 조금 진하게 그린다.
        const stroke = `color-mix(in srgb, ${kindColor(key, categories)} 82%, black)`;
        const name = KINDS.find((k) => k.key === key)!.name;
        return (
          <figure key={key}>
            <figcaption>
              <strong>{name}</strong>
              <span>{picked + 1}월 {formatDuration(values[picked]!)}</span>
            </figcaption>
            <svg
              viewBox={`0 0 ${W} ${H}`} role="img" onPointerDown={pick} onPointerMove={pick}
              aria-label={`${name}: ${values.map((v, i) => `${i + 1}월 ${formatDuration(v)}`).join(', ')}`}
            >
              <line className="base" x1={0} x2={W} y1={H - PAD} y2={H - PAD} />
              <line className="cross" x1={x(picked)} x2={x(picked)} y1={0} y2={H - PAD} />
              <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} style={{ stroke }} />
              <circle cx={x(picked)} cy={y(values[picked]!)} r={5} style={{ fill: stroke }} />
            </svg>
            <div className="months" aria-hidden="true"><span>1월</span><span>12월</span></div>
          </figure>
        );
      })}
    </div>
  );
}
