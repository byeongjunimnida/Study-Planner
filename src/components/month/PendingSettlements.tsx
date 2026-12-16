import { Link } from 'react-router-dom';
import { addMonths, formatMonth, monthOf } from '../../domain/month';
import { pendingMonths, pendingYears } from '../../domain/settlement';
import { useProgress } from '../../state/data';

/** 끝났는데 정산하지 않은 달과 해. 정산할 때까지 남아 있다. */
export function PendingSettlements() {
  const progress = useProgress();
  if (!progress) return null;
  const months = pendingMonths(progress);
  const years = pendingYears(progress);
  if (!months.length && !years.length) return null;
  const yearAgo = addMonths(monthOf(progress.today), -12);
  return (
    <section className="month-card pending-settlements">
      {years.map((y) => <Link key={y} className="button" to={`/settlement/year/${y}`}>{y}년 정산하기</Link>)}
      {months.map((m) => (
        <Link key={m} className="button" to={`/settlement/month/${m}`}>{m <= yearAgo ? formatMonth(m) : `${Number(m.slice(5))}월`} 정산하기</Link>
      ))}
    </section>
  );
}
