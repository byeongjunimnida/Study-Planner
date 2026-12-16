import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { repo } from '../../db/repo';
import { formatDuration } from '../../domain/stats';
import type { Settlement } from '../../domain/types';
import { saveBackupFile } from '../../state/saveBackup';
import { AutoField } from '../common/AutoField';
import { PrevIcon } from '../common/Icons';

/** 정산 화면의 틀: 뒤로 버튼과 세로 스크롤 */
export function Story({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/archive', { replace: true }));
  return (
    <div className="screen">
      <div className="toolbar">
        <button type="button" className="icon-button" aria-label="뒤로" onClick={back}><PrevIcon /></button>
        <strong>{title}</strong>
      </div>
      <div className="story">{children}</div>
    </div>
  );
}

/** 화면에 들어온 적이 있는지 */
function useSeen<T extends Element>(onSeen?: () => void) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  const notify = useRef(onSeen);
  notify.current = onSeen;
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      watcher.disconnect();
      setSeen(true);
      notify.current?.();
    }, { rootMargin: '0px 0px -15% 0px' });
    watcher.observe(ref.current!);
    return () => watcher.disconnect();
  }, []);
  return [ref, seen] as const;
}

interface SectionProps {
  title?: string;
  className?: string;
  onSeen?: () => void;
  children: ReactNode;
}

/** 스크롤해서 들어오면 서서히 나타나는 한 장면 */
export function Section({ title, className, onSeen, children }: SectionProps) {
  const [ref, seen] = useSeen<HTMLElement>(onSeen);
  return (
    <section ref={ref} className={`scene ${seen ? 'seen' : ''} ${className ?? ''}`}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

const COUNT_MS = 1100;

/** 0부터 올라가는 시간 */
export function CountUp({ minutes }: { minutes: number }) {
  const [ref, seen] = useSeen<HTMLElement>();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(minutes);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - start) / COUNT_MS);
      setShown(Math.round(minutes * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [seen, minutes]);
  return <strong ref={ref} className="big-number" aria-label={formatDuration(minutes)}>{formatDuration(shown)}</strong>;
}

/** 지난달과의 차이. 늘고 줄어든 것이 좋은지 나쁜지는 색으로 말하지 않는다. */
export function Delta({ now, before }: { now: number; before: number }) {
  const diff = now - before;
  if (!diff) return <span className="delta">변화 없음</span>;
  return <span className="delta" aria-label={`지난달보다 ${formatDuration(Math.abs(diff))} ${diff > 0 ? '늘었어요' : '줄었어요'}`}>{diff > 0 ? '▲' : '▼'} {formatDuration(Math.abs(diff))}</span>;
}

/** 칭찬할 점 / 꾸짖을 점 */
export function Letters({ id, saved, period }: { id: string; saved: Settlement | null; period: string }) {
  return (
    <div className="letters">
      <label>
        칭찬할 점
        <AutoField multiline label={`${period} 칭찬할 점`} value={saved?.praise ?? ''} onSave={(praise) => void repo.saveSettlement(id, { praise })} />
      </label>
      <label>
        꾸짖을 점
        <AutoField multiline label={`${period} 꾸짖을 점`} value={saved?.scold ?? ''} onSave={(scold) => void repo.saveSettlement(id, { scold })} />
      </label>
    </div>
  );
}

/** 마무리. 여기까지 내려오면 정산한 것으로 남긴다. */
export function Closing({ id }: { id: string }) {
  const [state, setState] = useState('');
  const save = () => {
    saveBackupFile().then(
      () => setState('백업 파일을 저장했어요.'),
      () => setState('백업 파일을 만들지 못했어요. 다시 눌러 주세요.'),
    );
  };
  return (
    <Section className="closing" onSeen={() => void repo.completeSettlement(id)}>
      <strong>고생하셨어요!</strong>
      <button type="button" className="primary" onClick={save}>백업 파일 저장</button>
      <p role="status">{state}</p>
    </Section>
  );
}
