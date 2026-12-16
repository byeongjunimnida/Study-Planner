import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { NextIcon, PrevIcon } from '../components/common/Icons';
import { archive } from '../domain/settlement';
import { useProgress } from '../state/data';
import { rememberPlace } from '../state/place';

const STATUS = { settled: '', pending: '아직 정산 전이에요', empty: '기록이 없어요' } as const;

/** 정산 보관함: 연도 → 월 */
export function ArchivePage() {
  const progress = useProgress();
  const years = progress && archive(progress);
  useEffect(() => rememberPlace('/archive'), []);
  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="캘린더로" to="/"><PrevIcon /></Link>
        <h1>정산 보관함</h1>
      </header>
      {years && !years.length && <p className="settings-text">아직 정산할 달이 없어요. 한 달이 끝나면 여기에 모여요.</p>}
      {years?.map((y) => (
        <section key={y.year}>
          <h2 className="group">{y.year}년</h2>
          <nav className="settings-list">
            {y.yearly && (
              <Link to={`/settlement/year/${y.year}`}>
                <span className="grow"><strong>{y.year}년 연간 정산</strong><small>{STATUS[y.yearly]}</small></span><NextIcon />
              </Link>
            )}
            {y.months.map((m) => (
              <Link key={m.month} to={`/settlement/month/${m.month}`} className={m.status === 'empty' ? 'muted' : ''}>
                <span className="grow">{Number(m.month.slice(5))}월<small>{STATUS[m.status]}</small></span><NextIcon />
              </Link>
            ))}
          </nav>
        </section>
      ))}
    </div>
  );
}
