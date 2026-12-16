import { useMemo } from 'react';
import { daySummary, formatDuration, ratioBar, type RatioKey } from '../../domain/stats';
import type { CellMap } from '../../domain/types';
import { useCategories } from '../../state/data';

const NAME: Record<RatioKey, string> = {
  study: '공부', sleep: '수면', leisure: '여가', distraction: '딴짓', misc: '잡다한 것', unrecorded: '기록 없음',
};

/** 공부 시간, 24시간 비율 막대, 수면·여가·딴짓 시간. 기록에서 매번 다시 계산한다. */
export function Stats({ cells }: { cells: CellMap }) {
  const categories = useCategories();
  const s = useMemo(() => daySummary(cells, categories), [cells, categories]);
  const kindColor = (key: RatioKey) => {
    if (key === 'study') return 'var(--color-accent)';
    if (key === 'distraction') return 'var(--color-red)';
    if (key === 'unrecorded') return 'transparent';
    return categories.find((c) => c.kind === key)?.color;
  };
  return (
    <div className="stats">
      <div className="study-time">
        <span className="caption">공부 시간</span>
        <strong>{formatDuration(s.study)}</strong>
      </div>
      <div className="ratio-bar" role="img" aria-label={ratioBar(s).map((p) => `${NAME[p.key]} ${formatDuration(p.minutes)}`).join(', ')}>
        {ratioBar(s).map((p) => (
          <span key={p.key} style={{ flexGrow: p.minutes, background: kindColor(p.key) }} />
        ))}
      </div>
      <div className="small-stats">
        {(['sleep', 'leisure', 'distraction'] as const).map((key) => (
          <div key={key}>
            <span className="caption"><span className="dot" style={{ background: kindColor(key) }} />{NAME[key]}</span>
            <strong>{formatDuration(s[key])}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
