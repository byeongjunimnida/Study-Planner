import { useMemo } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { MonthCalendar } from '../components/month/MonthCalendar';
import { BarList, Breakdown } from '../components/settlement/Charts';
import { ColorStrip, StripLegend } from '../components/settlement/ColorStrip';
import { GoalCheck } from '../components/settlement/GoalCheck';
import { Closing, CountUp, Delta, Letters, Section, Story } from '../components/settlement/Story';
import { addMonths, formatMonth, isMonthKey, monthOf } from '../domain/month';
import { monthId, monthReport, ranking } from '../domain/settlement';
import type { MonthKey } from '../domain/types';
import { useCategories, useCellsIn, useDistractions, useSettlement } from '../state/data';
import { useToday } from '../state/today';

export function MonthSettlementPage() {
  const { month } = useParams();
  const today = useToday();
  // 아직 끝나지 않은 달은 정산할 수 없다.
  if (!isMonthKey(month) || month >= monthOf(today)) return <Navigate to="/archive" replace />;
  return <MonthSettlement key={month} month={month} />;
}

function MonthSettlement({ month }: { month: MonthKey }) {
  const before = addMonths(month, -1);
  const rows = useCellsIn(`${before}-01`, `${month}-31`);
  const categories = useCategories();
  const distractions = useDistractions();
  const id = monthId(month);
  const saved = useSettlement(id);
  const report = useMemo(() => rows && monthReport(month, rows, categories), [rows, month, categories]);
  const last = useMemo(() => rows && monthReport(before, rows, categories), [rows, before, categories]);
  if (!report || !last || saved === undefined || !categories.length) return <Story title={`${formatMonth(month)} 정산`}>{null}</Story>;

  const { total, days, recordedDays } = report;
  const compare = last.recordedDays ? last.total : null;
  const study = new Map(days.map((d) => [d.date, d.summary.study]));
  const subjects = categories
    .filter((c) => c.kind === 'study' && (total.byCategory[c.id] || compare?.byCategory[c.id]))
    .map((c) => ({ ...c, minutes: total.byCategory[c.id] ?? 0 }))
    .sort((a, b) => b.minutes - a.minutes);

  return (
    <Story title={`${formatMonth(month)} 정산`}>
      <Section className="cover">
        <h1>{formatMonth(month)}</h1>
        {!recordedDays && <p>기록이 없어요 ㅠㅠ</p>}
      </Section>
      {recordedDays > 0 && (
        <>
          <Section title="한 달 총 공부 시간" className="headline">
            <CountUp minutes={total.study} />
            {compare ? <p>지난달보다 <Delta now={total.study} before={compare.study} /></p> : <p>첫 정산이에요</p>}
          </Section>
          <Section title="기록한 날">
            <div className="day-counts">
              <p><strong>{recordedDays}일</strong>기록한 날</p>
              <p><strong>{days.length - recordedDays}일</strong>기록 없는 날</p>
            </div>
            <MonthCalendar month={month} study={study} />
          </Section>
          <Section title="한 달의 색">
            <div className="strip-frame">
              <div className="strip-hours" aria-hidden="true"><span>0시</span><span>12시</span><span>24시</span></div>
              <ColorStrip days={days} categories={categories} label={`${formatMonth(month)} 하루하루의 시간표 색`} />
              <div className="strip-days" aria-hidden="true">
                {[1, 5, 10, 15, 20, 25, days.length].map((d) => <span key={d} style={{ left: `${((d - 0.6) / 31) * 100}%` }}>{d}</span>)}
              </div>
            </div>
            <StripLegend used={total.byCategory} hasRed={total.distraction > 0} categories={categories} />
          </Section>
          <Section title="과목별 공부 시간">
            <BarList
              empty="공부한 기록이 없어요"
              bars={subjects.map((c) => ({
                id: c.id, name: c.name, minutes: c.minutes, color: c.color,
                note: compare && <Delta now={c.minutes} before={compare.byCategory[c.id] ?? 0} />,
              }))}
            />
          </Section>
          <Section title="시간을 어떻게 보냈을까요">
            <Breakdown now={total} before={compare} categories={categories} />
          </Section>
          <Section title="딴짓 순위">
            <BarList
              empty="딴짓한 기록이 없어요"
              bars={ranking(total.byDistraction).map((r, i) => ({
                ...r, name: `${i + 1}. ${distractions.find((d) => d.id === r.id)?.name ?? '그냥'}`, color: 'var(--color-red)',
              }))}
            />
          </Section>
          <Section title="월간 목표 확인"><GoalCheck month={month} /></Section>
          <Section title="나에게 한마디"><Letters id={id} saved={saved} period={formatMonth(month)} /></Section>
          <Closing id={id} />
        </>
      )}
    </Story>
  );
}
