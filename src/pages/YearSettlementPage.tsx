import { useMemo } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { BarList, Trends, YearBars } from '../components/settlement/Charts';
import { ColorStrip, StripLegend } from '../components/settlement/ColorStrip';
import { Closing, CountUp, Letters, Section, Story } from '../components/settlement/Story';
import { isYearKey, monthId, ranking, yearId, yearReport } from '../domain/settlement';
import { useCategories, useCellsIn, useDistractions, useSettlements, useSettlement } from '../state/data';
import { useToday } from '../state/today';

export function YearSettlementPage() {
  const { year } = useParams();
  const today = useToday();
  if (!isYearKey(year) || year >= today.slice(0, 4)) return <Navigate to="/archive" replace />;
  return <YearSettlement key={year} year={year} />;
}

function YearSettlement({ year }: { year: string }) {
  const rows = useCellsIn(`${year}-01-01`, `${year}-12-31`);
  const categories = useCategories();
  const distractions = useDistractions();
  const settlements = useSettlements();
  const id = yearId(year);
  const saved = useSettlement(id);
  const report = useMemo(() => rows && yearReport(year, rows, categories), [rows, year, categories]);
  if (!report || saved === undefined || !categories.length) return <Story title={`${year}년 정산`}>{null}</Story>;

  const { months, total, bestMonth, recordedDays } = report;
  const letters = months.flatMap(({ month }) => {
    const s = settlements.find((x) => x.id === monthId(month));
    return s && (s.praise.trim() || s.scold.trim()) ? [{ month, ...s }] : [];
  });

  return (
    <Story title={`${year}년 정산`}>
      <Section className="cover">
        <h1>{year}년</h1>
        {!recordedDays && <p>기록이 없어요 ㅠㅠ</p>}
      </Section>
      {recordedDays > 0 && (
        <>
          <Section title="한 해 총 공부 시간" className="headline">
            <CountUp minutes={total.study} />
            <p>{recordedDays}일을 기록했어요</p>
          </Section>
          <Section title="열두 달의 공부 시간"><YearBars months={months} best={bestMonth} /></Section>
          <Section title="한 해의 색">
            <div className="year-strips">
              {months.map((m) => (
                <div key={m.month}>
                  <span>{Number(m.month.slice(5))}월</span>
                  <ColorStrip days={m.days} categories={categories} label={`${Number(m.month.slice(5))}월의 시간표 색`} />
                </div>
              ))}
            </div>
            <StripLegend used={total.byCategory} hasRed={total.distraction > 0} categories={categories} />
          </Section>
          <Section title="달마다 어떻게 달라졌을까요"><Trends months={months} start={bestMonth} categories={categories} /></Section>
          <Section title="한 해 딴짓 순위">
            <BarList
              empty="딴짓한 기록이 없어요"
              bars={ranking(total.byDistraction).map((r, i) => ({
                ...r, name: `${i + 1}. ${distractions.find((d) => d.id === r.id)?.name ?? '그냥'}`, color: 'var(--color-red)',
              }))}
            />
          </Section>
          <Section title="열두 달의 한마디">
            {letters.length ? (
              <ul className="year-letters">
                {letters.map((l) => (
                  <li key={l.month}>
                    <h3>{Number(l.month.slice(5))}월</h3>
                    {l.praise.trim() && <p><span>칭찬할 점</span>{l.praise}</p>}
                    {l.scold.trim() && <p><span>꾸짖을 점</span>{l.scold}</p>}
                  </li>
                ))}
              </ul>
            ) : <p className="story-empty">월간 정산에 적은 글이 없어요</p>}
          </Section>
          <Section title="올해의 나에게 한마디"><Letters id={id} saved={saved} period={`${year}년`} /></Section>
          <Closing id={id} />
        </>
      )}
    </Story>
  );
}
